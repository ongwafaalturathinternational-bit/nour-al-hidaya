import assert from "node:assert/strict";
import test from "node:test";
import { createStagingStaffContextVerifier } from "../workers/staff-api/src/verified-context.mjs";

const project = "wat-connect-staging";
const webId = "1:123:web:abcd";
const androidId = "1:123:android:1234";
const claims = { uid: "fictif", sub: "fictif", aud: project, iss: "https://securetoken.google.com/" + project,
  auth_time: 100, email_verified: true, watAdmin: false };
const request = new Request("https://staging.invalid/", {
  headers: { Authorization: "Bearer session-fictive", "X-Firebase-AppCheck": "attestation-fictive" }
});

test("le contexte staging exige une attestation autorisée et une session non révoquée", async t => {
  // Le workflow démarre aussi l’émulateur Auth. Exercer le contrat du
  // vérificateur distant sans le connecter au service ni à des identifiants.
  const run = ({ claimsOverride = {}, appId = webId, subject = appId, revoked = false, expired = false } = {}) => {
    const app = { options: { projectId: project } };
    const verify = createStagingStaffContextVerifier({
      app, allowedAppIds: [webId, androidId],
      getAuth: actual => ({ async verifyIdToken(token, checkRevoked) {
        assert.equal(actual, app);
        assert.equal(token, "session-fictive");
        assert.equal(checkRevoked, true);
        if (revoked) throw new Error("Révoqué");
        return { ...claims, ...claimsOverride };
      } }),
      getAppCheck: actual => ({ async verifyToken(token) {
        assert.equal(actual, app);
        assert.equal(token, "attestation-fictive");
        if (expired) throw new Error("Expiré");
        return { appId, token: { sub: subject } };
      } })
    });
    return verify;
  };
  for (const name of ["FIREBASE_AUTH_EMULATOR_HOST", "FIREBASE_APPCHECK_EMULATOR_HOST"]) {
    const previous = process.env[name];
    t.after(() => {
      if (previous === undefined) delete process.env[name];
      else process.env[name] = previous;
    });
  }
  process.env.FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099";
  assert.throws(() => run(), /hors émulation/);
  delete process.env.FIREBASE_AUTH_EMULATOR_HOST;
  delete process.env.FIREBASE_APPCHECK_EMULATOR_HOST;
  const expected = { uid: "fictif", authTime: 100, watAdmin: false };
  assert.deepEqual(await run()(request), { auth: expected, app: { appId: webId } });
  assert.deepEqual(await run({ appId: androidId })(request), { auth: expected, app: { appId: androidId } });
  assert.equal(await run()(new Request(request.url)), null);
  assert.equal(await run({ appId: "1:999:web:abcd" })(request), null);
  assert.equal(await run({ subject: androidId })(request), null);
  assert.equal(await run({ expired: true })(request), null);
  assert.equal(await run({ revoked: true })(request), null);
  assert.equal(await run({ claimsOverride: { aud: "production" } })(request), null);
  assert.equal(await run({ claimsOverride: { email_verified: false } })(request), null);
});
