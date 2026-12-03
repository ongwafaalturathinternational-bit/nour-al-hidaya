import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createAgendaWorker } from "../workers/agenda-api/src/index.mjs";
import { createAssistedAttendanceEmulatorAuth } from "./assisted-attendance-recipe-auth.mjs";

export async function startAgendaCalendarRecipe() {
  const { initializeApp, deleteApp } = await import("firebase-admin/app");
  const { getAuth } = await import("firebase-admin/auth");
  const { getFirestore } = await import("firebase-admin/firestore");
  const suffix = crypto.randomUUID();
  const authApp = initializeApp({ projectId: "demo-wat-connect" }, "agenda-auth-" + suffix);
  const projectId = "wat-connect-staging";
  const dataApp = initializeApp({ projectId }, "agenda-data-" + suffix);
  const dispose = () => Promise.all([deleteApp(authApp), deleteApp(dataApp)]);
  try {
    const accounts = createAssistedAttendanceEmulatorAuth({ app: authApp, getAuth });
    const [guest, outside] = await Promise.all([accounts.createProfile("invite"), accounts.createProfile("externe")]);
    const eventId = "reunion-agenda-" + suffix;
    const db = getFirestore(dataApp);
    const event = db.doc("agendaEvents/" + eventId);
    await db.batch()
      .set(db.doc("agendaRecipients/" + guest), { active: true })
      .set(db.doc("agendaRecipients/" + outside), { active: true })
      .set(event, {
        audience: [guest], status: "published", revision: 1,
        startsAt: new Date("2026-12-10T09:00:00Z"), endsAt: new Date("2026-12-10T10:00:00Z"),
        updatedAt: new Date("2026-12-03T08:00:00Z"), title: "Objet fictif confidentiel"
      }).commit();
    const worker = createAgendaWorker({ calendar: {
      authenticate: accounts.authenticate,
      async readCalendarSnapshot(uid, id) {
        if (id !== eventId || (uid !== guest && uid !== outside)) return null;
        return db.runTransaction(async transaction => {
          const [profile, meeting] = await transaction.getAll(db.doc("agendaRecipients/" + uid), event);
          if (!profile.exists || !meeting.exists) return null;
          const { startsAt, endsAt, updatedAt, audience, revision, status } = meeting.data();
          const utc = timestamp => timestamp.toDate().toISOString().replace(/\.\d{3}Z$/, "Z");
          return {
            recipient: { uid, active: profile.get("active") },
            event: { id, audience, revision, status, startsAt: utc(startsAt), endsAt: utc(endsAt), updatedAt: utc(updatedAt) }
          };
        }, { readOnly: true });
      }
    } });
    const env = { WAT_ENV: "staging", FIREBASE_PROJECT_ID: projectId, WAT_ENABLE_AGENDA_EXPORT: "true" };
    const assets = new Map(await Promise.all([
      ["/", "./agenda-calendar-recipe.html", "text/html"],
      ["/agenda-calendar-recipe-ui.mjs", "./agenda-calendar-recipe-ui.mjs", "text/javascript"],
      ["/lib/wat-calendar-download.mjs", "../lib/wat-calendar-download.mjs", "text/javascript"]
    ].map(async ([path, source, type]) => [path, { type, content: (await readFile(new URL(source, import.meta.url), "utf8")).replace("RECETTE_REFERENCE_AGENDA", eventId) }])));
    let origin;
    const server = createServer(async (request, response) => {
      response.setHeader("Cache-Control", "private, no-store");
      response.setHeader("Content-Security-Policy", "default-src 'none'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; form-action 'none'");
      response.setHeader("X-Content-Type-Options", "nosniff");
      try {
        if (request.headers.host !== new URL(origin).host) return response.writeHead(403).end();
        const asset = request.method === "GET" && assets.get(request.url);
        if (asset) return response.writeHead(200, { "Content-Type": asset.type + "; charset=utf-8" }).end(asset.content);
        const profile = /^\/api\/session\/(invite|externe)$/.exec(request.url)?.[1];
        if (request.method === "POST" && profile) {
          if (request.headers.origin !== origin) return response.writeHead(403).end();
          const token = await accounts.tokenFor(profile);
          return token ? response.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify({ token }))
            : response.writeHead(401).end();
        }
        if (request.url !== "/api/agenda/" + eventId + "/calendar.ics") return response.writeHead(404).end();
        const headers = new Headers();
        if (request.headers.authorization) headers.set("Authorization", request.headers.authorization);
        const result = await worker.fetch(new Request(origin + request.url, { method: request.method, headers }), env);
        response.writeHead(result.status, Object.fromEntries(result.headers));
        response.end(await result.text());
      } catch {
        if (!response.headersSent) response.writeHead(503);
        response.end();
      }
    });
    await new Promise((done, reject) => {
      server.once("error", reject);
      server.listen(0, "127.0.0.1", done);
    });
    origin = "http://127.0.0.1:" + server.address().port;
    return {
      origin, eventId,
      async close() {
        await new Promise((done, reject) => server.close(error => error ? reject(error) : done()));
        await dispose();
      }
    };
  } catch (error) {
    await dispose();
    throw error;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { origin } = await startAgendaCalendarRecipe();
  console.log("Recette locale Agenda " + origin);
}
