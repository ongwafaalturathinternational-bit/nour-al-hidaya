import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import test from "node:test";
import { createAppCheckProbeClient } from "../lib/wat-appcheck-probe.mjs";
import { createStagingWebAppCheckProbe } from "../lib/wat-appcheck-web.mjs";
import { appCheckProbePath, createStagingAppCheckProbe } from "../workers/staff-api/src/appcheck-probe.mjs";

const projectId = "wat-connect-staging";
const webId = "1:123:web:abcd";
const androidId = "1:123:android:1234";
const url = "https://recette.invalid" + appCheckProbePath;
const env = { WAT_ENV: "staging", FIREBASE_PROJECT_ID: projectId, WAT_ENABLE_APPCHECK_PROBE: "true" };
const stagingOrigin = "https://wat-connect-staging.ongwafaalturathinternational.workers.dev";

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

test("App Check Web reste inactif sans origine, application et configuration de recette explicites", async () => {
  const app = { options: { projectId } };
  const state = { ready: true, environment: "staging", projectId, app, auth: {} };
  const options = {
    firebase: { app: () => app }, state, origin: stagingOrigin, siteKey: "cle-publique-fictive-recette",
    isNative: () => false, debugEnabled: () => false,
    loadAppCheckSdk: assert.fail, fetchProbe: assert.fail
  };
  for (const guard of [
    { origin: "https://wat-connect-staging.ongwafaalturathinternational.workers.dev:8443" },
    { siteKey: undefined },
    { state: { ...state, environment: "production" } },
    { state: { ...state, app: { options: { projectId } } } },
    { debugEnabled: () => true },
    { isNative: () => true }
  ]) {
    assert.deepEqual(await createStagingWebAppCheckProbe({ ...options, ...guard })(), { status: "unavailable" });
  }
  assert.deepEqual(await createStagingWebAppCheckProbe(options)(), { status: "sign-in" });
});

test("la sonde Web initialise le fournisseur à la demande, puis ignore une réponse d’attestation après changement de session", async () => {
  const app = { options: { projectId } };
  const newSession = () => ({ emailVerified: true, getIdToken: async () => "auth-fictive" });
  const state = { ready: true, environment: "staging", projectId, app, auth: { currentUser: newSession() } };
  const firebase = { app: () => app };
  const siteKey = "cle-publique-fictive-recette";
  let loads = 0;
  let activations = 0;
  let calls = 0;
  let replaceSession = false;
  const probe = createStagingWebAppCheckProbe({
    firebase, state, origin: stagingOrigin, siteKey, isNative: () => false, debugEnabled: () => false,
    async loadAppCheckSdk() {
      loads += 1;
      const instance = {
        activate(provider, autoRefresh) {
          activations += 1;
          assert.equal(provider.key, siteKey);
          assert.equal(autoRefresh, false);
        },
        async getToken() {
          if (replaceSession) state.auth.currentUser = newSession();
          return { token: "app-check-fictive" };
        }
      };
      firebase.appCheck = () => instance;
      firebase.appCheck.ReCaptchaEnterpriseProvider = class {
        constructor(key) { this.key = key; }
      };
    },
    async fetchProbe(route, options) {
      calls += 1;
      assert.equal(route, appCheckProbePath);
      assert.deepEqual(options.headers, { Authorization: "Bearer auth-fictive", "X-Firebase-AppCheck": "app-check-fictive" });
      return Response.json({ platform: "web" });
    }
  });
  assert.equal(loads, 0);
  assert.deepEqual(await Promise.all([probe(), probe()]), Array(2).fill({ status: "verified", platform: "web" }));
  assert.equal(loads, 1);
  assert.equal(activations, 1);
  replaceSession = true;
  assert.deepEqual(await probe(), { status: "session-changed" });
  assert.equal(calls, 2);
});
test("le démarrage Web staging active App Check avant Firestore et Auth", () => {
  const source = readFileSync(new URL("../firebase-init.js", import.meta.url), "utf8");
  const expectedHost = new URL(stagingOrigin).hostname;
  for (const [host, extra, activates] of [
    [expectedHost, {}, true],
    [expectedHost, { FIREBASE_APPCHECK_DEBUG_TOKEN: true }, false],
    [expectedHost, { Capacitor: { isNativePlatform: () => true } }, false],
    ["preview.example.invalid", {}, false],
  ]) {
    const calls = [];
    const instance = { activate: (_provider, refresh) => calls.push(["app-check", refresh]) };
    const firebase = {
      apps: [],
      initializeApp: options => ({ options }),
      firestore: () => { calls.push(["firestore"]); return {}; },
      auth: () => { calls.push(["auth"]); return {}; },
      appCheck: () => instance,
    };
    firebase.appCheck.ReCaptchaEnterpriseProvider = class {};
    const window = {
      ...extra, firebase, WAT_FIREBASE_ENV: "staging", WAT_APPCHECK_WEB_SITE_KEY: "public-site-key-for-test-only",
      location: { origin: "https://" + host, hostname: host, pathname: "/nour-al-hidaya.html" },
      addEventListener() {},
    };
    runInNewContext(source, { window, document: { readyState: "loading", addEventListener() {} }, console });
    assert.equal(window.WATFirebase.ready, true);
    assert.deepEqual(calls, activates ? [["app-check", true], ["firestore"], ["auth"]] : [["firestore"], ["auth"]]);
    assert.equal(window.WATFirebase.webAppCheck, activates ? instance : undefined);
  }
});
