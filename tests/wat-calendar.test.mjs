import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createAgendaSessionVerifier } from "../workers/agenda-api/src/firebase-session.mjs";
import { createCalendarReaders } from "../workers/agenda-api/src/calendar-readers.mjs";
import agendaWorker, { createAgendaFirebaseWorker, createAgendaFirestoreWorker, createAgendaWorker } from "../workers/agenda-api/src/index.mjs";
import { exportCalendarEvent, exportCalendarEventForRecipient, loadCalendarExport, respondWithCalendarExport, routeCalendarExport } from "../lib/wat-calendar.mjs";

test("l’Agenda vérifie le compte Firebase et la révocation de sa session", async () => {
  const config = { environment: "staging", firebaseProjectId: "wat-connect-staging" };
  const token = "jeton-fictif-non-utilisable";
  const request = new Request("https://staging.example/agenda", {
    headers: { Authorization: "Bearer " + token }
  });
  let validSince = 10;
  let lookups = 0;
  const dependencies = {
    config,
    async verifyFirebaseIdToken(received, project) {
      assert.equal(received, token);
      assert.equal(project, config.firebaseProjectId);
      return { uid: "invite", emailVerified: true, claims: { auth_time: 10 } };
    },
    async lookupFirebaseAuthUser(uid, settings) {
      lookups++;
      assert.equal(settings, config);
      return { uid, disabled: false, emailVerified: true, validSince };
    }
  };
  const authenticate = createAgendaSessionVerifier(dependencies);
  assert.equal(await authenticate(new Request(request.url)), null);
  assert.equal(lookups, 0);
  assert.deepEqual(await authenticate(request), { uid: "invite", emailVerified: true });
  validSince = 11;
  assert.equal(await authenticate(request), null);
  assert.throws(() => createAgendaSessionVerifier({ ...dependencies, config: { ...config, environment: "prod" } }));
});
const event = {
  id:"conseil-01", revision:0, status:"published",
  startsAt:"2026-11-26T09:00:00Z", endsAt:"2026-11-26T10:00:00Z",
  updatedAt:"2026-11-24T12:01:02Z"
};

test("le point d’entrée Agenda accepte uniquement la configuration Google de staging", async () => {
  const request = new Request("https://staging.example/api/agenda/conseil-01/calendar.ics");
  const env = {
    WAT_ENV: "staging",
    FIREBASE_PROJECT_ID: "wat-connect-staging",
    WAT_ENABLE_AGENDA_EXPORT: "true",
    FIREBASE_CLIENT_EMAIL: "agenda-test@wat-connect-staging.iam.gserviceaccount.com",
    FIREBASE_PRIVATE_KEY: "-----BEGIN PRIVATE KEY-----\\nfictif\\n-----END PRIVATE KEY-----"
  };
  assert.equal((await agendaWorker.fetch(request, env)).status, 401);
  assert.equal((await agendaWorker.fetch(request, { ...env, FIREBASE_CLIENT_EMAIL: "agenda@prod.iam.gserviceaccount.com" })).status, 404);
  assert.equal((await agendaWorker.fetch(request, { ...env, FIREBASE_PRIVATE_KEY: undefined })).status, 404);
});

test("un report et une annulation préservent l’identifiant et expriment la révision", () => {
  const first = exportCalendarEvent(event);
  const update = exportCalendarEvent({...event, revision:1, startsAt:"2026-11-26T09:30:00Z"});
  const cancelled = exportCalendarEvent({...event, revision:2, status:"cancelled"});
  for (const calendar of [first,update,cancelled]) {
    assert.match(calendar, /UID:conseil-01@wat-connect\r\n/);
    assert.match(calendar, /END:VCALENDAR\r\n$/);
  }
  assert.match(update, /DTSTART:20261126T093000Z/);
  assert.match(update, /SEQUENCE:1/);
  assert.match(cancelled, /SEQUENCE:2/);
  assert.match(cancelled, /STATUS:CANCELLED/);
});

test("le parcours Agenda contrôle la session et remet un calendrier Firestore complet", async () => {
  const fixtures = JSON.parse(readFileSync(new URL("./fixtures/agenda-staging.json", import.meta.url), "utf8"));
  const eventId = "recette-agenda-conseil";
  const config = { environment: "staging", firebaseProjectId: "wat-connect-staging" };
  const env = { WAT_ENV: "staging", FIREBASE_PROJECT_ID: config.firebaseProjectId, WAT_ENABLE_AGENDA_EXPORT: "true" };
  const request = new Request("https://staging.example/api/agenda/" + eventId + "/calendar.ics", {
    headers: { Authorization: "Bearer compte-de-recette-fictif" }
  });
  const root = "projects/wat-connect-staging/databases/(default)/documents/";
  let uid = "recette-agenda-invite";
  let validSince = 10;
  let firestoreRequests = 0;
  const worker = createAgendaFirebaseWorker({
    config,
    verifyFirebaseIdToken: async () => ({ uid, emailVerified: true, claims: { auth_time: 10 } }),
    lookupFirebaseAuthUser: async () => ({ uid, disabled: false, emailVerified: true, validSince }),
    createGoogleAccessToken: async () => "oauth-fictif",
    async fetchDocument(url, options) {
      firestoreRequests++;
      assert.match(url, /wat-connect-staging\/databases\/\(default\)\/documents:batchGet$/);
      const body = JSON.parse(options.body);
      return Response.json(body.documents.map(name => {
        assert.ok(name.startsWith(root));
        const [collection, id] = name.slice(root.length).split("/");
        const fields = fixtures[collection]?.[id];
        assert.ok(fields, name);
        return { found: { name, fields } };
      }).reverse());
    }
  });
  const allowed = await worker.fetch(request, env);
  assert.equal(allowed.status, 200);
  assert.equal(await allowed.text(), exportCalendarEvent({ ...event, id: eventId }));
  uid = "recette-agenda-exterieur";
  assert.equal((await worker.fetch(request, env)).status, 404);
  uid = "recette-agenda-invite";
  validSince = 11;
  assert.equal((await worker.fetch(request, env)).status, 401);
  assert.equal(firestoreRequests, 2);
});

test("l’export local plie les longues lignes et omet les données privées", () => {
  const id = "a".repeat(100);
  const calendar = exportCalendarEvent({...event,id,title:"dossier confidentiel",email:"exemple@example.invalid"});
  assert.ok(calendar.split("\r\n").every(line => Buffer.byteLength(line) <= 75));
  assert.ok(calendar.replace(/\r\n /g,"").includes("UID:" + id + "@wat-connect"));
  assert.doesNotMatch(calendar, /confidentiel|exemple@example|VALARM|ATTENDEE/);
});

test("l’export refuse les brouillons, les dates invalides et les identifiants injectés", () => {
  for (const invalid of [
    {status:"draft"}, {revision:-1}, {id:"a\r\nATTENDEE:foo"},
    {startsAt:"2026-02-31T09:00:00Z"}, {endsAt:event.startsAt},
    {startsAt:"2026-11-26T10:00:00+01:00"}
  ]) assert.throws(() => exportCalendarEvent({...event,...invalid}));
});

test("le calendrier conserve le libellé générique UTF-8 et omet les données privées", () => {
  const calendar = exportCalendarEvent({
    ...event, title: "Réunion privée", location: "Lieu confidentiel", audience: ["profil-fictif"],
  });
  const bytes = new TextEncoder().encode(calendar);
  const decoded = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  assert.ok(decoded.split("\r\n").includes("SUMMARY:Événement WAT Connect"));
  assert.doesNotMatch(decoded, /Réunion privée|Lieu confidentiel|profil-fictif/);
});

test("l’export Agenda exige un destinataire actif et invité", () => {
  const meeting = { ...event, audience: ["invite-fictif"], location: "lieu privé" };
  const invited = { uid: "invite-fictif", active: true };
  assert.equal(exportCalendarEventForRecipient(meeting, invited), exportCalendarEvent(meeting));
  assert.match(exportCalendarEventForRecipient({ ...meeting, status: "cancelled" }, invited), /STATUS:CANCELLED/);
  assert.equal(exportCalendarEventForRecipient(meeting, { ...invited, active: false }), null);
  assert.equal(exportCalendarEventForRecipient(meeting, { ...invited, uid: "autre" }), null);
  assert.equal(exportCalendarEventForRecipient(meeting), null);
  assert.equal(exportCalendarEventForRecipient(event, invited), null);
});

test("le service Agenda relit l’invitation et le profil du compte vérifié", async () => {
  const calls = [];
  const stored = { ...event, audience: ["invite-fictif"] };
  const input = {
    eventId: event.id,
    authenticatedUser: { uid: "invite-fictif", emailVerified: true },
    readRecipient: async uid => { calls.push(uid); return { uid, active: true }; },
    readEvent: async id => { calls.push(id); return stored; }
  };
  assert.equal(await loadCalendarExport(input), exportCalendarEvent(event));
  assert.deepEqual(calls, ["invite-fictif", event.id]);
  calls.length = 0;
  assert.equal(await loadCalendarExport({ ...input, authenticatedUser: { uid: "invite-fictif" } }), null);
  assert.equal(await loadCalendarExport({ ...input, eventId: "../conseil" }), null);
  assert.deepEqual(calls, []);
  assert.equal(await loadCalendarExport({ ...input, readRecipient: async () => ({
    uid: "autre", active: true
  }) }), null);
  assert.deepEqual(calls, []);
  assert.equal(await loadCalendarExport({ ...input, readEvent: async () => ({
    ...stored, status: "draft"
  }) }), null);
});

test("la réponse HTTP Agenda protège le téléchargement et masque les événements non accessibles", async () => {
  const request = new Request("https://staging.example/agenda");
  const inputs = {
    authenticate: async () => ({ uid: "invite-fictif", emailVerified: true }),
    readRecipient: async uid => ({ uid, active: true }),
    readEvent: async () => ({ ...event, audience: ["invite-fictif"] })
  };
  const allowed = await respondWithCalendarExport(request, event.id, inputs);
  assert.equal(allowed.status, 200);
  assert.equal(allowed.headers.get("Content-Type"), "text/calendar; charset=utf-8");
  assert.equal(allowed.headers.get("Content-Disposition"), 'attachment; filename="wat-agenda.ics"');
  assert.equal(allowed.headers.get("Cache-Control"), "private, no-store");
  assert.equal(await allowed.text(), exportCalendarEvent(event));
  const denied = await respondWithCalendarExport(request, event.id, {
    ...inputs, readEvent: async () => ({ ...event, audience: ["autre"] })
  });
  const missing = await respondWithCalendarExport(request, event.id, { ...inputs, readEvent: async () => null });
  for (const response of [denied, missing]) {
    assert.equal(response.status, 404);
    assert.equal(response.headers.get("Cache-Control"), "private, no-store");
    assert.equal(await response.text(), "");
  }
  assert.equal((await respondWithCalendarExport(request, event.id, {
    ...inputs, authenticate: async () => null
  })).status, 401);
  const post = new Request(request.url, { method: "POST" });
  const invalid = await respondWithCalendarExport(post, event.id, { authenticate: assert.fail });
  assert.equal(invalid.status, 405);
  assert.equal(invalid.headers.get("Allow"), "GET");
});

test("la route Agenda renvoie une erreur sans exposer les données internes", async () => {
  const request = new Request("https://staging.example/api/agenda/" + event.id + "/calendar.ics");
  const inputs = {
    authenticate: async () => ({ uid: "invite", emailVerified: true }),
    readRecipient: async uid => ({ uid, active: true }),
    readEvent: async () => ({ ...event, audience: ["invite"] })
  };
  for (const dependency of Object.keys(inputs)) {
    const response = await routeCalendarExport(request, {
      ...inputs,
      [dependency]: async () => { throw new Error("Détail interne"); }
    });
    assert.equal(response.status, 500, dependency);
    assert.equal(response.headers.get("Cache-Control"), "private, no-store");
    assert.equal(await response.text(), "");
  }
});

test("le serveur Agenda ouvre l’export uniquement dans le staging autorisé", async () => {
  const request = new Request("https://staging.example/api/agenda/" + event.id + "/calendar.ics");
  const env = {
    WAT_ENV: "staging",
    FIREBASE_PROJECT_ID: "wat-connect-staging",
    WAT_ENABLE_AGENDA_EXPORT: "true"
  };
  let calls = 0;
  const worker = createAgendaWorker({
    calendar: {
      authenticate: async () => { calls++; return { uid: "invite", emailVerified: true }; },
      readRecipient: async uid => ({ uid, active: true }),
      readEvent: async () => ({ ...event, audience: ["invite"] })
    }
  });
  for (const settings of [undefined, { ...env, WAT_ENV: "production" },
    { ...env, FIREBASE_PROJECT_ID: "prod" }, { ...env, WAT_ENABLE_AGENDA_EXPORT: "false" }]) {
    assert.equal((await worker.fetch(request, settings)).status, 404);
  }
  assert.equal((await agendaWorker.fetch(request, env)).status, 404);
  assert.equal((await worker.fetch(new Request("https://staging.example/other"), env)).status, 404);
  assert.equal(calls, 0);
  const response = await worker.fetch(request, env);
  assert.equal(response.status, 200);
  assert.equal(await response.text(), exportCalendarEvent(event));
  assert.equal(calls, 1);
});

test("les lecteurs Agenda limitent l’export aux documents attendus du staging", async () => {
  const root = "projects/wat-connect-staging/databases/(default)/documents/";
  const fields = {
    audience: { arrayValue: { values: [{ stringValue: "invite" }] } },
    status: { stringValue: event.status },
    revision: { integerValue: String(event.revision) },
    startsAt: { timestampValue: event.startsAt },
    endsAt: { timestampValue: event.endsAt },
    updatedAt: { timestampValue: event.updatedAt },
    title: { stringValue: "Réunion interne" }
  };
  const readers = createCalendarReaders({
    async getCalendarDocuments(uid, eventId) {
      assert.match(uid, /^[A-Za-z0-9_-]+$/);
      const prefix = uid === "externe" ? root.replace("wat-connect-staging", "prod") : root;
      return [
        { name: prefix + "agendaRecipients/" + uid, fields: { active: { booleanValue: true } } },
        { name: root + "agendaEvents/" + eventId, fields }
      ];
    }
  });
  const result = await loadCalendarExport({
    ...readers, eventId: event.id, authenticatedUser: { uid: "invite", emailVerified: true }
  });
  assert.equal(result, exportCalendarEvent(event));
  assert.equal(await readers.readCalendarSnapshot("externe", event.id), null);
  assert.equal(await readers.readCalendarSnapshot("autre/profil", event.id), null);
  assert.equal("title" in (await readers.readCalendarSnapshot("invite", event.id)).event, false);
});

test("le routeur Agenda délègue uniquement le chemin du calendrier", async () => {
  const origin = "https://staging.example";
  const prefix = origin + "/api/agenda/";
  const paths = ["/", "/api/agenda", "/api/agenda/" + event.id,
    "/api/agenda/%2F/calendar.ics", "/api/agenda/" + event.id + "/calendar.ics/extra"];
  for (const path of paths) assert.equal(routeCalendarExport(new Request(origin + path)), null, path);
  const reads = [];
  const response = await routeCalendarExport(new Request(prefix + event.id + "/calendar.ics"), {
    authenticate: async () => ({ uid: "invite", emailVerified: true }),
    readRecipient: async uid => ({ uid, active: true }),
    readEvent: async id => { reads.push(id); return { ...event, audience: ["invite"] }; }
  });
  assert.equal(response.status, 200);
  assert.deepEqual(reads, [event.id]);
  assert.equal(await response.text(), exportCalendarEvent(event));
});

test("le serveur Agenda lit Firestore uniquement depuis le projet de staging", async () => {
  const recipientPath = "projects/wat-connect-staging/databases/(default)/documents/agendaRecipients/invite";
  const request = new Request("https://staging.example/api/agenda/" + event.id + "/calendar.ics");
  const env = { WAT_ENV: "staging", FIREBASE_PROJECT_ID: "wat-connect-staging", WAT_ENABLE_AGENDA_EXPORT: "true" };
  const calls = [];
  let upstreamStatus = 200;
  let responseKind = "absent";
  const worker = createAgendaFirestoreWorker({
    authenticate: async () => ({ uid: "invite", emailVerified: true }),
    getAccessToken: async () => "jeton-fictif",
    async fetchDocument(url, options) {
      assert.equal(options.method, "POST");
      assert.equal(options.redirect, "error");
      assert.equal(options.headers.Authorization, "Bearer jeton-fictif");
      calls.push(url);
      const body = JSON.parse(options.body);
      const eventPath = recipientPath.replace("agendaRecipients/invite", "agendaEvents/" + event.id);
      assert.deepEqual(body.documents, [recipientPath, eventPath]);
      assert.ok(body.mask.fieldPaths.includes("audience"));
      assert.equal(body.mask.fieldPaths.includes("title"), false);
      if (upstreamStatus !== 200) return new Response(null, { status: upstreamStatus });
      const recipient = { found: {
        name: recipientPath, fields: { active: { booleanValue: responseKind !== "désactivé" } }
      } };
      if (responseKind === "absent") return Response.json([recipient, { missing: eventPath }]);
      if (responseKind === "dupliqué") return Response.json([recipient, recipient]);
      return Response.json([recipient, { found: { name: eventPath, fields: {
        audience: { arrayValue: { values: [{ stringValue: "invite" }] } }, status: { stringValue: event.status },
        revision: { integerValue: String(event.revision) }, startsAt: { timestampValue: event.startsAt },
        endsAt: { timestampValue: event.endsAt }, updatedAt: { timestampValue: event.updatedAt }
      } } }]);
    }
  });
  assert.equal((await worker.fetch(request, { ...env, FIREBASE_PROJECT_ID: "prod" })).status, 404);
  assert.deepEqual(calls, []);
  assert.equal((await worker.fetch(request, env)).status, 404);
  assert.deepEqual(calls, ["https://firestore.googleapis.com/v1/projects/wat-connect-staging/databases/(default)/documents:batchGet"]);
  for (const kind of ["dupliqué", "désactivé"]) {
    responseKind = kind;
    assert.equal((await worker.fetch(request, env)).status, 404);
  }
  responseKind = "actif";
  assert.equal((await worker.fetch(request, env)).status, 200);
  upstreamStatus = 503;
  assert.equal((await worker.fetch(request, env)).status, 500);
});
