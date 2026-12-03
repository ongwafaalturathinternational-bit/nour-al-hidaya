import assert from "node:assert/strict";
import test from "node:test";
import { createAppCheckProbeClient } from "../lib/wat-appcheck-probe.mjs";
import { appCheckProbePath, createStagingAppCheckProbe } from "../workers/staff-api/src/appcheck-probe.mjs";

const projectId = "wat-connect-staging";
const webId = "1:123:web:abcd";
const androidId = "1:123:android:1234";
const url = "https://recette.invalid" + appCheckProbePath;
const env = { WAT_ENV: "staging", FIREBASE_PROJECT_ID: projectId, WAT_ENABLE_APPCHECK_PROBE: "true" };

test("la sonde staging lie session vérifiée, application autorisée et plateforme attendue", async t => {
  for (const name of ["FIREBASE_AUTH_EMULATOR_HOST", "FIREBASE_APPCHECK_EMULATOR_HOST"]) {
    const previous = process.env[name];
    delete process.env[name];
    t.after(() => { if (previous !== undefined) process.env[name] = previous; });
  }
  let disabled = false;
  let verifiedApplications = 0;
  const probe = createStagingAppCheckProbe({
    app: { options: { projectId } }, allowedAppIds: [webId, androidId],
    getAppCheck: () => ({ async verifyToken(value) {
      verifiedApplications++;
      const id = { "app-web-fictive": webId, "app-android-fictive": androidId, "app-externe": "1:456:android:1234" }[value];
      if (!id) throw Error("Attestation indisponible");
      return { appId: id, token: { sub: id } };
    } }),
    getAuth: () => ({ async verifyIdToken(token, checkRevoked) {
      assert.equal(checkRevoked, true);
      if (disabled || token !== "session-fictive") throw Error("Session indisponible");
      return { uid: "profil-fictif", sub: "profil-fictif", aud: projectId,
        iss: "https://securetoken.google.com/" + projectId, email_verified: true, auth_time: 100 };
    } })
  });
  assert.equal((await probe(new Request(url), { ...env, WAT_ENABLE_APPCHECK_PROBE: "false" })).status, 404);
  assert.equal((await probe(new Request(url), { ...env, FIREBASE_PROJECT_ID: "wat-connect" })).status, 404);
  assert.equal((await probe(new Request(url + "?platform=android"), env)).status, 400);
  assert.equal((await probe(new Request(url, { method: "POST" }), env)).status, 405);
  assert.equal((await probe(new Request(url), env)).status, 401);
  assert.equal(verifiedApplications, 0);
  const session = { emailVerified: true, getIdToken: async () => "session-fictive" };
  let appToken;
  const client = createAppCheckProbeClient({
    environment: "staging", projectId, currentSession: () => session, readPlatformToken: async () => appToken,
    async fetchProbe(path, options) {
      assert.equal(path, appCheckProbePath);
      assert.equal(options.cache, "no-store");
      assert.equal(options.credentials, "omit");
      assert.equal(options.redirect, "error");
      const result = await probe(new Request("https://recette.invalid" + path, options), env);
      assert.equal(result.headers.get("Cache-Control"), "private, no-store");
      if (result.ok) assert.deepEqual(Object.keys(await result.clone().json()), ["platform"]);
      return result;
    }
  });
  appToken = "app-web-fictive";
  assert.deepEqual(await client("web"), { status: "verified", platform: "web" });
  assert.deepEqual(await client("android"), { status: "platform-mismatch" });
  appToken = "app-android-fictive";
  assert.deepEqual(await client("android"), { status: "verified", platform: "android" });
  appToken = "app-externe";
  assert.deepEqual(await client("android"), { status: "denied" });
  disabled = true;
  appToken = "app-web-fictive";
  assert.deepEqual(await client("web"), { status: "denied" });
});

test("aucune attestation ne part pour une session remplacée ou pour la production", async () => {
  const user = () => ({ emailVerified: true, getIdToken: async () => "session-fictive" });
  let session = user();
  const options = {
    projectId, currentSession: () => session,
    readPlatformToken: async () => { session = user(); return "attestation-fictive"; },
    fetchProbe: () => assert.fail("Requête interdite")
  };
  assert.deepEqual(await createAppCheckProbeClient({ ...options, environment: "production" })("web"), { status: "unavailable" });
  assert.deepEqual(await createAppCheckProbeClient({ ...options, environment: "staging" })("web"), { status: "session-changed" });
});
