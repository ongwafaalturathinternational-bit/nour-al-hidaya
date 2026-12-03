import assert from "node:assert/strict";
import test from "node:test";
import { initializeApp, deleteApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { createAgendaFirestoreWorker } from "../workers/agenda-api/src/index.mjs";

test("l’export lit les droits et l’événement dans une réponse de l’émulateur Firestore", async () => {
  const host = process.env.FIRESTORE_EMULATOR_HOST ?? "";
  assert.match(host, /^(127\.0\.0\.1|localhost|\[::1\]):\d+$/);
  const projectId = "wat-connect-staging";
  const uid = "destinataire-lot-agenda-fictif";
  const id = "reunion-lot-agenda-fictive";
  const app = initializeApp({ projectId }, "agenda-batch-recette");
  try {
    const db = getFirestore(app);
    const recipient = db.doc("agendaRecipients/" + uid);
    await db.batch()
      .set(recipient, { active: true })
      .set(db.doc("agendaEvents/" + id), {
        audience: [uid], status: "published", revision: 1,
        startsAt: new Date("2026-12-01T09:00:00Z"), endsAt: new Date("2026-12-01T10:00:00Z"),
        updatedAt: new Date("2026-12-01T08:00:00Z"), title: "Note confidentielle fictive"
      }).commit();
    const env = { WAT_ENV: "staging", FIREBASE_PROJECT_ID: projectId, WAT_ENABLE_AGENDA_EXPORT: "true" };
    let reads = 0;
    const worker = createAgendaFirestoreWorker({
      authenticate: async () => ({ uid, emailVerified: true }),
      getAccessToken: async () => "owner",
      fetchDocument(url, options) {
        const target = new URL(url);
        assert.equal(target.hostname, "firestore.googleapis.com");
        assert.match(target.pathname, /\/documents:batchGet$/);
        reads++;
        return fetch("http://" + host + target.pathname, options);
      }
    });
    const request = new Request("https://staging.example/api/agenda/" + id + "/calendar.ics");
    const response = await worker.fetch(request, env);
    assert.equal(response.status, 200);
    const calendar = await response.text();
    assert.match(calendar, /SEQUENCE:1/);
    assert.doesNotMatch(calendar, /confidentielle|destinataire-lot/);
    assert.equal(reads, 1);
    const event = db.doc("agendaEvents/" + id);
    await event.update({
      revision: 2, startsAt: new Date("2026-12-01T11:00:00Z"), endsAt: new Date("2026-12-01T12:00:00Z"),
      updatedAt: new Date("2026-12-01T08:15:00Z")
    });
    const rescheduled = await worker.fetch(request, env);
    assert.equal(rescheduled.status, 200);
    const revision = await rescheduled.text();
    assert.match(revision, /SEQUENCE:2/);
    assert.match(revision, /DTSTART:20261201T110000Z/);
    assert.equal(revision.match(/^UID:.+$/m)?.[0], calendar.match(/^UID:.+$/m)?.[0]);
    await event.update({ revision: 3, status: "cancelled", updatedAt: new Date("2026-12-01T08:30:00Z") });
    const cancellation = await worker.fetch(request, env);
    assert.equal(cancellation.status, 200);
    assert.equal(cancellation.headers.get("Cache-Control"), "private, no-store");
    const cancelled = await cancellation.text();
    assert.match(cancelled, /SEQUENCE:3/);
    assert.match(cancelled, /STATUS:CANCELLED/);
    assert.equal(cancelled.match(/^UID:.+$/m)?.[0], calendar.match(/^UID:.+$/m)?.[0]);
    await recipient.update({ active: false });
    assert.equal((await worker.fetch(request, env)).status, 404);
    assert.equal(reads, 4);
  } finally {
    await deleteApp(app);
  }
});
