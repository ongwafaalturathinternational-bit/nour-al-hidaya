import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createAssistedAttendanceEmulatorAuth } from "./assisted-attendance-recipe-auth.mjs";
import { createStagingDistributionRegister } from "../workers/field-api/src/distribution-register.mjs";
import { createReconciliationRecipeHandler, reconciliationRecipePath } from "../workers/field-api/src/reconciliation-recipe-http.mjs";

export const reconciliationFixture = {
  projectId: "projet-fictif",
  references: { matched: "a".repeat(64), unlinked: "b".repeat(64), stale: "c".repeat(64) }
};

export async function startTerrainFinanceRecipe() {
  const { initializeApp, deleteApp } = await import("firebase-admin/app");
  const { getAuth } = await import("firebase-admin/auth");
  const { getFirestore, FieldValue } = await import("firebase-admin/firestore");
  const suffix = crypto.randomUUID().slice(0, 12);
  const authApp = initializeApp({ projectId: "demo-wat-connect" }, "terrain-auth-" + suffix);
  const app = initializeApp({ projectId: "wat-connect-staging" }, "terrain-finance-" + suffix);
  const dispose = () => Promise.all([deleteApp(authApp), deleteApp(app)]);
  try {
    const accounts = createAssistedAttendanceEmulatorAuth({ app: authApp, getAuth });
    const [combined, fieldOnly] = await Promise.all([accounts.createProfile("rapprochement"), accounts.createProfile("terrain")]);
    const db = getFirestore(app, "terrain-finance-" + suffix);
    const { projectId, references } = reconciliationFixture;
    const grant = db.doc("staffAccess/" + combined);
    const lotId = "lot-fictif";
    const fixture = db.batch()
      .set(grant, { active: true, scopes: ["activities.read", "finance.read"], projectIds: [projectId] })
      .set(db.doc("staffAccess/" + fieldOnly), { active: true, scopes: ["activities.read"], projectIds: [projectId] })
      .set(db.doc("projects/" + projectId), { programId: "programme-fictif" });
    for (const reference of Object.values(references)) {
      fixture.set(db.doc("fieldStockMovements/" + reference), { projectId, lotId, revision: 2, type: "distribution", units: 7 });
    }
    for (const [reference, fiscalYear, financeRevision] of [[references.matched, "2096", 8], [references.stale, "2097", 7]]) {
      const financeId = "ecriture-fictive-" + fiscalYear;
      const evidenceRef = "original-prive-fictif";
      fixture.set(db.doc("financeTransactions/" + financeId), {
        projectId, fiscalYear, status: "validee", amount: 31500, evidenceRef, counterparty: "tiers-prive-fictif"
      });
      fixture.set(db.doc("financeClosureControls/period_" + fiscalYear), { kind: "period", id: fiscalYear, revision: 8 });
      fixture.set(db.doc("fieldFinanceReconciliationLinks/" + reference), {
        projectId, stockRevision: 2, financeId, fiscalYear, evidenceRef, financeRevision
      });
    }
    await fixture.commit();
    function allow(scope) {
      return async ({ actorUid, projectId, read }) => {
        const access = await read("staffAccess/" + actorUid);
        return access?.active === true && Array.isArray(access.scopes) && access.scopes.includes(scope) &&
          Array.isArray(access.projectIds) && access.projectIds.includes(projectId);
      };
    }
    const service = createStagingDistributionRegister({
      app, getFirestore: () => db, authorize: () => false,
      authorizeReport: allow("activities.read"), authorizeFinanceReconciliation: allow("finance.read"),
      serverTimestamp: FieldValue.serverTimestamp,
      receiptKey: await crypto.subtle.generateKey({ name: "HMAC", hash: "SHA-256" }, false, ["sign"])
    });
    const handle = createReconciliationRecipeHandler({ app, authenticate: accounts.authenticate, reconcile: service.reconcileFinance });
    const [page, client] = await Promise.all([
      readFile(new URL("./terrain-finance-recipe.html", import.meta.url), "utf8"),
      readFile(new URL("./terrain-finance-recipe-ui.mjs", import.meta.url))
    ]);
    let origin;
    const server = createServer(async (request, response) => {
      response.setHeader("Cache-Control", "private, no-store");
      response.setHeader("Content-Security-Policy", "default-src 'none'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; form-action 'none'");
      response.setHeader("X-Content-Type-Options", "nosniff");
      try {
        if (request.headers.host !== new URL(origin).host) return response.writeHead(403).end();
        if (request.method === "GET" && request.url === "/") {
          const source = page.replace("FICTIVE_PROJECT", projectId)
            .replace("FICTIVE_MATCHED", references.matched).replace("FICTIVE_UNLINKED", references.unlinked)
            .replace("FICTIVE_STALE", references.stale);
          return response.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }).end(source);
        }
        if (request.method === "GET" && request.url === "/terrain-finance-recipe-ui.mjs") {
          return response.writeHead(200, { "Content-Type": "text/javascript; charset=utf-8" }).end(client);
        }
        if (request.method !== "POST") return response.writeHead(404).end();
        if (request.headers.origin !== origin) return response.writeHead(403).end();
        const profile = /^\/api\/session\/(rapprochement|terrain)$/.exec(request.url)?.[1];
        if (profile) {
          const token = await accounts.tokenFor(profile);
          return token ? response.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify({ token }))
            : response.writeHead(401).end();
        }
        if (request.url !== reconciliationRecipePath) return response.writeHead(404).end();
        const chunks = [];
        let size = 0;
        for await (const chunk of request) {
          size += chunk.length;
          if (size > 2048) return response.writeHead(413).end();
          chunks.push(chunk);
        }
        const headers = new Headers();
        for (const name of ["authorization", "content-type"]) {
          if (request.headers[name]) headers.set(name, request.headers[name]);
        }
        const result = await handle(new Request(origin + reconciliationRecipePath, {
          method: "POST", headers, body: Buffer.concat(chunks)
        }));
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
    return { origin, revoke: () => grant.update({ active: false }),
      async close() {
        await new Promise((done, reject) => server.close(error => error ? reject(error) : done()));
        await dispose();
      } };
  } catch (error) {
    await dispose();
    throw error;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { origin } = await startTerrainFinanceRecipe();
  console.log("Recette locale Terrain–Finance " + origin);
}
