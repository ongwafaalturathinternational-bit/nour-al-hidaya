import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { createAssistedAttendanceHandler } from "../workers/field-api/src/assisted-attendance-http.mjs";
import { createAssistedAttendanceRecipe } from "../workers/field-api/src/assisted-attendance.mjs";
import { createAssistedAttendanceEmulatorAuth } from "./assisted-attendance-recipe-auth.mjs";
import { authorizeAssistedAttendanceRecipe } from "./assisted-attendance-recipe-access.mjs";

if (!/^(127\.0\.0\.1|localhost|\[::1\]):\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST ?? "")) {
  throw new Error("Démarrez cette recette avec l’émulateur Firestore local.");
}
const { initializeApp } = await import("firebase-admin/app");
const { getAuth } = await import("firebase-admin/auth");
const { getFirestore, FieldValue } = await import("firebase-admin/firestore");
const auth = createAssistedAttendanceEmulatorAuth({ app: initializeApp({ projectId: "demo-wat-connect" }, "assisted-attendance-auth"), getAuth });
const [permittedUid] = await Promise.all([auth.createProfile("agent-a"), auth.createProfile("agent-b")]);
const environment = { WAT_ENV: "staging", FIREBASE_PROJECT_ID: "wat-connect-staging" };
const app = initializeApp({ projectId: environment.FIREBASE_PROJECT_ID });
const databaseId = "recipe-attendance-" + crypto.randomUUID().slice(0, 12);
const getRecipeDatabase = app => getFirestore(app, databaseId);
const db = getRecipeDatabase(app);
const fixture = db.batch()
  .set(db.doc("projects/projet-fictif"), { programId: "programme-fictif" })
  .set(db.doc("staffAccess/" + permittedUid), { active: true, scopes: ["attendance.manage"], projectIds: ["projet-fictif"] })
  .set(db.doc("activities/activite-fictive"), { projectId: "projet-fictif", status: "planifiee" });
for (const suffix of ["a", "b"]) {
  fixture.set(db.doc("learningBeneficiaries/personne-" + suffix), { status: "active" });
  fixture.set(db.doc("learningBeneficiaryPrivate/personne-" + suffix), { displayName: "Même nom fictif" });
  fixture.set(db.doc("learningEnrollments/admission-" + suffix), {
    beneficiaryId: "personne-" + suffix, programId: "programme-fictif", status: "active"
  });
}
await fixture.commit();

const route = createAssistedAttendanceHandler({
  authenticate: auth.authenticate,
  saveAttendance: createAssistedAttendanceRecipe({
    app, getFirestore: getRecipeDatabase, serverTimestamp: FieldValue.serverTimestamp,
    receiptKey: await crypto.subtle.generateKey({ name: "HMAC", hash: "SHA-256" }, false, ["sign"]),
    authorize: authorizeAssistedAttendanceRecipe
  })
});

const assets = new Map(await Promise.all([
  ["/", "assisted-attendance-recipe.html", "text/html"],
  ["/assisted-attendance-recipe-ui.mjs", "assisted-attendance-recipe-ui.mjs", "text/javascript"],
  ["/assisted-attendance-recipe-state.mjs", "assisted-attendance-recipe-state.mjs", "text/javascript"]
].map(async ([path, file, type]) => [path, { type, content: await readFile(new URL(file, import.meta.url)) }])));
let origin;
const server = createServer(async (request, response) => {
  response.setHeader("Cache-Control", "no-store");
  response.setHeader("X-Content-Type-Options", "nosniff");
  response.setHeader("Content-Security-Policy", "default-src 'none'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; form-action 'none'");
  try {
    if (request.headers.host !== new URL(origin).host) return response.writeHead(403).end();
    const asset = request.method === "GET" && assets.get(request.url);
    if (asset) return response.writeHead(200, { "Content-Type": asset.type + "; charset=utf-8" }).end(asset.content);
    if (request.method !== "POST") return response.writeHead(404).end();
    if (request.headers.origin !== origin) return response.writeHead(403).end();
    const profile = /^\/api\/session\/(agent-[ab])$/.exec(request.url)?.[1];
    if (profile) {
      const token = await auth.tokenFor(profile);
      if (!token) return response.writeHead(401).end();
      return response.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify({ token }));
    }
    if (request.url !== "/api/field/assisted-attendance") return response.writeHead(404).end();
    const headers = new Headers();
    for (const name of ["authorization", "content-type"]) {
      if (request.headers[name]) headers.set(name, request.headers[name]);
    }
    let size = 0;
    const chunks = [];
    for await (const chunk of request) {
      size += chunk.length;
      if (size > 2048) return response.writeHead(413).end();
      chunks.push(chunk);
    }
    const result = await route(new Request(origin + request.url, {
      method: request.method, headers, body: Buffer.concat(chunks)
    }), environment);
    response.writeHead(result.status, Object.fromEntries(result.headers));
    response.end(await result.text());
  } catch {
    if (!response.headersSent) response.writeHead(503);
    response.end();
  }
});
server.listen(0, "127.0.0.1", () => {
  origin = "http://127.0.0.1:" + server.address().port;
  console.log("Recette locale de présence assistée " + origin);
});
