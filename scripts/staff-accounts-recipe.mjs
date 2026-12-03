import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { createDemoStaffProvisioning } from "../workers/staff-api/src/provisioning.mjs";
import { createDemoStaffProvisioningHandler } from "../workers/staff-api/src/provisioning-http.mjs";
import { createAssistedAttendanceEmulatorAuth } from "./assisted-attendance-recipe-auth.mjs";

export async function startStaffAccountsRecipe() {
  const { initializeApp, deleteApp } = await import("firebase-admin/app");
  const { getAuth } = await import("firebase-admin/auth");
  const { getFirestore, FieldValue } = await import("firebase-admin/firestore");
  const suffix = crypto.randomUUID();
  const app = initializeApp({ projectId: "demo-wat-connect" }, "staff-recipe-" + suffix);
  try {
    const accounts = createAssistedAttendanceEmulatorAuth({ app, getAuth });
    const auth = getAuth(app);
    const manager = await accounts.createProfile("gestionnaire");
    await auth.setCustomUserClaims(manager, { watAdmin: true });
    await auth.revokeRefreshTokens(manager);
    const email = "titulaire-" + suffix + "@example.invalid";
    const db = getFirestore(app, "staff-recipe-" + suffix.slice(0, 12));
    await db.doc("staffAccess/" + manager).set({ active: true, scopes: ["staff.accounts.manage"] });
    const appId = "attestation-comptes-fictive";
    let inbox;
    let dispatch;
    const service = createDemoStaffProvisioning({
      app, getAuth, getFirestore: () => db, appCheckAppId: appId,
      serverTimestamp: FieldValue.serverTimestamp,
      receiptKey: await crypto.subtle.generateKey({ name: "HMAC", hash: "SHA-256" }, false, ["sign"]),
      canGrant: ({ actorUid, role, scopes }) => actorUid === manager && role === "agent" &&
        scopes.length === 1 && scopes[0] === "attendance.read",
      authorizeDelivery: ({ purpose, email: target }) => purpose === "invitation" && target === email,
      deliveryTtlMs: 15 * 60 * 1000,
      async dispatchActionOnce({ uid, deliveryId, expiresAt }) {
        if (inbox?.deliveryId === deliveryId) return true;
        if (dispatch) return dispatch;
        dispatch = (async () => {
          await accounts.prepareFixtureLogin("titulaire", uid);
          const link = await auth.generateEmailVerificationLink(email);
          const code = new URL(link).searchParams.get("oobCode");
          if (!code) return false;
          inbox = { uid, deliveryId, expiresAt, code };
          return true;
        })();
        try { return await dispatch; }
        finally { dispatch = null; }
      }
    });
    const handler = createDemoStaffProvisioningHandler({
      app,
      async verifyContext(request) {
        const claims = await accounts.verifySession(request);
        if (claims?.email_verified !== true) return null;
        return { auth: { uid: claims.uid, authTime: claims.auth_time, watAdmin: claims.watAdmin === true },
          app: { appId } };
      },
      service: {
        ...service,
        create: (context, input) => input.email === email
          ? service.create(context, input)
          : { ok: false, reason: "invalid_account" }
      }
    });

    const [page, script] = await Promise.all([
      readFile(new URL("./staff-accounts-recipe.html", import.meta.url)),
      readFile(new URL("./staff-accounts-recipe-ui.mjs", import.meta.url))
    ]);
    let origin;
    const server = createServer(async (request, response) => {
      response.setHeader("Cache-Control", "private, no-store");
      response.setHeader("X-Content-Type-Options", "nosniff");
      response.setHeader("Content-Security-Policy", "default-src 'none'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; form-action 'none'");
      const json = (status, payload) =>
        response.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify(payload));
      try {
        if (request.headers.host !== new URL(origin).host) return json(403, { reason: "invalid_host" });
        if (request.method === "GET" && ["/", "/gestion", "/titulaire"].includes(request.url)) {
          return response.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }).end(page);
        }
        if (request.method === "GET" && request.url === "/recette-comptes.mjs") {
          return response.writeHead(200, { "Content-Type": "text/javascript; charset=utf-8" }).end(script);
        }
        if (request.method !== "POST") return json(404, { reason: "not_found" });
        if (request.headers.origin !== origin) return json(403, { reason: "invalid_origin" });
        const profile = /^\/api\/session\/(gestionnaire|titulaire)$/.exec(request.url)?.[1];
        if (profile) {
          const token = await accounts.tokenFor(profile);
          return token ? json(200, { token, ...(profile === "gestionnaire" && { email }) })
            : json(401, { reason: "authentication_required" });
        }
        const incoming = new URL(request.url, origin);
        if (!incoming.pathname.startsWith("/api/staff/accounts/")) return json(404, { reason: "not_found" });
        const headers = new Headers();
        for (const name of ["authorization", "content-type"]) {
          if (request.headers[name]) headers.set(name, request.headers[name]);
        }
        let size = 0;
        const chunks = [];
        for await (const chunk of request) {
          size += chunk.length;
          if (size > 8192) return json(413, { reason: "invalid_request" });
          chunks.push(chunk);
        }
        const incomingRequest = new Request(origin + incoming.pathname + incoming.search, {
          method: "POST", headers, body: Buffer.concat(chunks)
        });
        if (request.url === "/api/staff/accounts/inbox") {
          const claims = await accounts.verifySession(incomingRequest);
          const current = inbox;
          if (!current || claims?.uid !== current.uid || current.expiresAt <= Date.now()) {
            return json(403, { reason: "invitation_unavailable" });
          }
          if (claims.email_verified !== true) {
            const verified = await accounts.verifyFixtureEmail(current.code);
            if (!verified && (await auth.getUser(current.uid)).emailVerified !== true) {
              return json(409, { reason: "verification_required" });
            }
          }
          return json(200, { status: "address_verified", deliveryId: current.deliveryId });
        }
        const result = await handler(incomingRequest);
        response.writeHead(result.status, Object.fromEntries(result.headers));
        response.end(await result.text());
      } catch {
        if (!response.headersSent) return json(503, { reason: "recipe_unavailable" });
        response.end();
      }
    });
    await new Promise((done, reject) => {
      server.once("error", reject);
      server.listen(0, "127.0.0.1", done);
    });
    origin = "http://127.0.0.1:" + server.address().port;
    return {
      origin,
      async close() {
        await new Promise((done, reject) => server.close(error => error ? reject(error) : done()));
        await deleteApp(app);
      }
    };
  } catch (error) {
    await deleteApp(app);
    throw error;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { origin } = await startStaffAccountsRecipe();
  console.log("Recette locale des comptes d’équipe " + origin);
}
