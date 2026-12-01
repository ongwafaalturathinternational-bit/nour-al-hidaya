import assert from "node:assert/strict";
import test from "node:test";
import defaultWorker, { createInstitutionalPortalWorker } from "../workers/governance-api/src/portal-http.mjs";
import { bindInstitutionalSession } from "../lib/wat-institutional-client.mjs";

const path = "https://staging.test/api/institutional/workspace";
const env = { WAT_ENV: "staging", FIREBASE_PROJECT_ID: "wat-connect-staging", WAT_ENABLE_INSTITUTIONAL_READ: "true" };
const config = { environment: "staging", firebaseProjectId: env.FIREBASE_PROJECT_ID };
const token = "fictitious-token-for-institutional-test";
const request = (query = "", options = {}) => new Request(path + query,
  { ...options, headers: { authorization: "Bearer " + token, ...options.headers } });

test("la route institutionnelle exige un worker configuré, une session Firebase valide et un droit serveur", async () => {
  let validSince = 100;
  let access = null;
  const principals = [];
  const worker = createInstitutionalPortalWorker({
    config,
    async verifyFirebaseIdToken(value, project) {
      assert.equal(value, token);
      assert.equal(project, "wat-connect-staging");
      return { uid: "fictif-a", emailVerified: true, claims: { auth_time: 100 } };
    },
    async lookupFirebaseAuthUser(uid) {
      return { uid, disabled: false, emailVerified: true, validSince };
    },
    async readWorkspace(uid) {
      principals.push(uid);
      return access;
    }
  });
  assert.equal((await defaultWorker.fetch(request(), env)).status, 503);
  assert.equal((await worker.fetch(request(), { ...env, WAT_ENV: "production" })).status, 503);
  assert.equal((await worker.fetch(request(), { ...env, WAT_ENABLE_INSTITUTIONAL_READ: "false" })).status, 503);
  assert.equal((await worker.fetch(request("?profile=president"), env)).status, 400);
  assert.equal((await worker.fetch(request("", { method: "POST" }), env)).status, 405);
  assert.equal((await worker.fetch(new Request(path), env)).status, 401);
  assert.equal((await worker.fetch(request("", { headers: { "X-Role": "president" } }), env)).status, 403);
  access = { areas: ["decisions"], decisions: [] };
  const current = await worker.fetch(request(), env);
  assert.equal(current.status, 200);
  assert.equal(current.headers.get("Cache-Control"), "private, no-store");
  assert.deepEqual(await current.json(), access);
  validSince = 101;
  assert.equal((await worker.fetch(request(), env)).status, 401);
  assert.deepEqual(principals, ["fictif-a", "fictif-a"]);
});

test("le changement de session efface le dossier et ignore une réponse privée arrivant tardivement", async () => {
  let observe;
  const employee = uid => ({ uid, emailVerified: true, async getIdToken() { return uid; } });
  const a = employee("a");
  const b = employee("b");
  const auth = {
    currentUser: a,
    onAuthStateChanged(callback) { observe = callback; return () => {}; }
  };
  const shown = [];
  const statuses = [];
  let resolveA;
  let signalA;
  let started;
  const initiated = new Promise(resolve => { started = resolve; });
  const binding = bindInstitutionalSession({
    auth,
    showWorkspace: value => shown.push(value),
    showStatus: state => statuses.push(state),
    fetchWorkspace(endpoint, options) {
      assert.equal(endpoint, "/api/institutional/workspace");
      assert.equal(options.cache, "no-store");
      if (options.headers.Authorization === "Bearer a") {
        signalA = options.signal;
        started();
        return new Promise(resolve => { resolveA = resolve; });
      }
      return Promise.resolve(new Response(null, { status: 403 }));
    }
  });
  const first = observe(a);
  await initiated;
  auth.currentUser = b;
  await observe(b);
  assert.equal(signalA.aborted, true);
  assert.equal(statuses.at(-1), "denied");
  resolveA(Response.json({ areas: ["decisions"], decisions: [{ reference: "piece-privee-a" }] }));
  await first;
  assert.deepEqual(shown, [null, null]);
  auth.currentUser = null;
  await observe(null);
  assert.equal(statuses.at(-1), "signIn");
  binding.close();
});
