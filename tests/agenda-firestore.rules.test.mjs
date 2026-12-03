import assert from "node:assert/strict";
import test from "node:test";
import { initializeApp, deleteApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { createAgendaFirestoreWorker } from "../workers/agenda-api/src/index.mjs";
import { distributeReminder, reconcileReminderReceipt } from "../lib/wat-reminders.mjs";
import { startAgendaCalendarRecipe } from "../scripts/agenda-calendar-recipe.mjs";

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

test("le rapprochement d’un accusé Agenda confirme une remise unique même après retrait du consentement", async () => {
  assert.match(process.env.FIRESTORE_EMULATOR_HOST ?? "", /^(127\.0\.0\.1|localhost|\[::1\]):\d+$/);
  const app = initializeApp({ projectId: "wat-connect-staging" }, "agenda-accuse-recette");
  try {
    const db = getFirestore(app, "agenda-accuse-recette");
    const eventRef = db.doc("agendaEvents/reunion-accuse");
    const recipientRef = db.doc("agendaRecipients/profil-accuse");
    const receipts = db.collection("agendaReminderReceipts");
    const scheduled = { eventId: eventRef.id, recipientUid: recipientRef.id, channel: "push", revision: 1 };
    const input = { db, eventRef, recipientRef, receipts, scheduled };
    await db.batch()
      .set(eventRef, { status: "published", revision: 1, audience: [recipientRef.id] })
      .set(recipientRef, { active: true, optInChannels: ["push"] }).commit();
    let sends = 0;
    let transportKey;
    const send = async ({ idempotencyKey }) => {
      sends += 1;
      transportKey = idempotencyKey;
      throw new Error("Réponse du transport fictivement perdue");
    };
    assert.deepEqual(await distributeReminder({ ...input, send }), { status: "uncertain" });
    const receipt = receipts.doc(encodeURIComponent(transportKey));
    assert.deepEqual((await receipt.get()).data(), { status: "uncertain" });
    assert.deepEqual(await reconcileReminderReceipt({
      ...input, readTransportReceipt: () => ({ idempotencyKey: "autre-rappel", accepted: true })
    }), { status: "unconfirmed" });
    await recipientRef.update({ optInChannels: [] });
    await eventRef.update({ status: "cancelled", revision: 2 });
    const readTransportReceipt = async ({ idempotencyKey }) => ({ idempotencyKey, accepted: idempotencyKey === transportKey });
    for (const result of await Promise.all([
      reconcileReminderReceipt({ ...input, readTransportReceipt }),
      reconcileReminderReceipt({ ...input, readTransportReceipt })
    ])) assert.deepEqual(result, { status: "accepted" });
    assert.deepEqual((await receipt.get()).data(), { status: "accepted" });
    assert.deepEqual(await distributeReminder({ ...input, send }), { status: "ineligible" });
    assert.equal(sends, 1);

    await recipientRef.update({ optInChannels: ["push"] });
    await eventRef.update({ status: "published", revision: 3 });
    const concurrent = { ...input, scheduled: { ...scheduled, revision: 3 } };
    const lostResponse = await distributeReminder({
      ...concurrent,
      async send({ idempotencyKey }) {
        assert.deepEqual(await reconcileReminderReceipt({
          ...concurrent, readTransportReceipt: () => ({ idempotencyKey, accepted: true })
        }), { status: "accepted" });
        throw new Error("Réponse perdue après rapprochement");
      }
    });
    assert.deepEqual(lostResponse, { status: "accepted" });
    assert.deepEqual(await distributeReminder({ ...concurrent, send }), { status: "already-reserved" });
    assert.equal(sends, 1);
  } finally {
    await deleteApp(app);
  }
});

test("la recette Agenda remet le fichier iCalendar au compte invité et refuse le compte extérieur", async () => {
  const { origin, eventId, close } = await startAgendaCalendarRecipe();
  try {
    const page = await fetch(origin);
    assert.equal(page.status, 200);
    assert.match(await page.text(), new RegExp(eventId));
    const session = async (profile, source = origin) => fetch(origin + "/api/session/" + profile, {
      method: "POST", headers: { Origin: source }
    });
    assert.equal((await session("invite", "http://127.0.0.1:1")).status, 403);
    const calendar = token => fetch(origin + "/api/agenda/" + eventId + "/calendar.ics", {
      headers: token ? { Authorization: "Bearer " + token } : {}
    });
    assert.equal((await calendar()).status, 401);
    const external = await (await session("externe")).json();
    assert.equal((await calendar(external.token)).status, 404);
    const guest = await (await session("invite")).json();
    const response = await calendar(guest.token);
    assert.equal(response.status, 200);
    assert.match(response.headers.get("Content-Type"), /^text\/calendar/);
    assert.equal(response.headers.get("Cache-Control"), "private, no-store");
    const file = await response.text();
    assert.match(file, /DTSTART:20261210T090000Z/);
    assert.match(file, /SEQUENCE:1/);
    assert.doesNotMatch(file, /confidentiel|externe|invite-/);
  } finally {
    await close();
  }
});
