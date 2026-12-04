import assert from "node:assert/strict";
import test from "node:test";
import { initializeApp, deleteApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { createAssistedAttendanceRecipe } from "../workers/field-api/src/assisted-attendance.mjs";
import { createAssistedAttendanceHandler } from "../workers/field-api/src/assisted-attendance-http.mjs";
import { createAttendanceAttempt } from "../scripts/assisted-attendance-recipe-state.mjs";
import { createAssistedAttendanceEmulatorAuth } from "../scripts/assisted-attendance-recipe-auth.mjs";
import { authorizeAssistedAttendanceRecipe } from "../scripts/assisted-attendance-recipe-access.mjs";

test("la présence reprend le dossier assisté sans recréer la personne ni confondre deux homonymes", async () => {
  const app = initializeApp({ projectId: "wat-connect-staging" }, "terrain-presence-assistee");
  const authApp = initializeApp({ projectId: "demo-wat-connect" }, "terrain-presence-auth");
  try {
    const auth = createAssistedAttendanceEmulatorAuth({ app: authApp, getAuth });
    const [actorUid, otherUid] = await Promise.all([
      auth.createProfile("agent-a"), auth.createProfile("agent-b"), auth.createProfile("agent-non-verifie", false)
    ]);
    const [token, otherToken, unverifiedToken] = await Promise.all([
      auth.tokenFor("agent-a"), auth.tokenFor("agent-b"), auth.tokenFor("agent-non-verifie")
    ]);
    for (const value of [token, otherToken, unverifiedToken]) assert.equal(typeof value, "string");
    const scenarioFirestore = app => getFirestore(app, "assisted-attendance-recipe");
    const db = scenarioFirestore(app);
    const activityId = "activite-fictive";
    const permissions = db.doc("staffAccess/" + actorUid);
    const seed = db.batch()
      .set(db.doc("projects/projet-fictif"), { programId: "programme-fictif" })
      .set(db.doc("activities/" + activityId), { projectId: "projet-fictif", status: "planifiee" })
      .set(permissions, { active: true, scopes: ["attendance.manage"], projectIds: ["projet-fictif"] })
      .set(db.doc("staffAccess/" + otherUid), { active: true, scopes: ["attendance.manage"], projectIds: ["autre-projet"] });
    for (const suffix of ["a", "b"]) {
      seed.set(db.doc("learningBeneficiaries/personne-" + suffix), { status: "active" });
      seed.set(db.doc("learningBeneficiaryPrivate/personne-" + suffix), { displayName: "Même nom fictif" });
      seed.set(db.doc("learningEnrollments/admission-" + suffix), {
        beneficiaryId: "personne-" + suffix, programId: "programme-fictif", status: "active"
      });
    }
    await seed.commit();
    const save = createAssistedAttendanceRecipe({
      app, getFirestore: scenarioFirestore, serverTimestamp: FieldValue.serverTimestamp,
      receiptKey: await crypto.subtle.generateKey({ name: "HMAC", hash: "SHA-256" }, false, ["sign"]),
      authorize: authorizeAssistedAttendanceRecipe
    });
    const original = { actorUid, activityId, enrollmentId: "admission-a", status: "present", expectedRevision: 0,
      operationId: "a87160d1-1f0a-4d4c-92b0-63e79f5322bc" };
    const route = createAssistedAttendanceHandler({
      authenticate: auth.authenticate,
      saveAttendance: save
    });
    const call = (data, token, environment = "staging") => route(new Request("https://local.invalid/api/field/assisted-attendance", {
      method: "POST", headers: { "Content-Type": "application/json", ...(token && { Authorization: "Bearer " + token }) },
      body: JSON.stringify(data)
    }), { WAT_ENV: environment, FIREBASE_PROJECT_ID: "wat-connect-staging" });
    const { actorUid: _serverActor, ...body } = original;
    assert.equal((await call(body, token, "production")).status, 503);
    assert.equal((await call(body)).status, 401);
    assert.equal((await call(body, "agent-a")).status, 401);
    assert.equal((await call(body, unverifiedToken)).status, 401);
    assert.equal((await call(body, otherToken)).status, 403);
    assert.equal((await call(original, token)).status, 400);
    const response = await call(body, token);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("Cache-Control"), "private, no-store");
    const first = await response.json();
    assert.equal(first.revision, 1);
    assert.deepEqual(await save(original), { ...first, ok: true, replayed: true });
    assert.equal((await save({ ...original, status: "absent" })).reason, "operation_conflict");
    const other = await save({ ...original, enrollmentId: "admission-b", operationId: "b87160d1-1f0a-4d4c-92b0-63e79f5322bc" });
    assert.equal(other.ok, true);
    assert.notEqual(other.reference, first.reference);
    const correction = { ...original, status: "excuse", expectedRevision: 1,
      operationId: "c87160d1-1f0a-4d4c-92b0-63e79f5322bc" };
    const operations = await Promise.all([save(correction), save({ ...correction, status: "absent",
      operationId: "d87160d1-1f0a-4d4c-92b0-63e79f5322bc" })]);
    assert.equal(operations.filter(result => result.ok && result.revision === 2).length, 1);
    assert.equal(operations.filter(result => result.reason === "revision_conflict").length, 1);
    let stored;
    let online = false;
    let loseReceipt = true;
    let sessionProfile = actorUid;
    let sessionRevision = 0;
    let holdReceipt = false;
    const receiptReady = Promise.withResolvers();
    const releaseReceipt = Promise.withResolvers();
    const createAttempt = () => createAttendanceAttempt({
      storage: { getItem: () => stored, setItem: (_, value) => { stored = value; }, removeItem: () => { stored = null; } },
      session: () => ({ profile: sessionProfile, revision: sessionRevision }), online: () => online,
      async send(profile, pending) {
        assert.equal(profile, actorUid);
        const response = await call(pending, token);
        if (loseReceipt) throw new Error("Liaison coupée après l’écriture");
        if (holdReceipt) {
          receiptReady.resolve();
          await releaseReceipt.promise;
        }
        return response;
      }
    });
    assert.equal(createAttempt().prepare({ activityId, enrollmentId: "admission-a", status: "present", expectedRevision: 2 }), true);
    assert.deepEqual(await createAttempt().resume(), { state: "offline" });
    online = true;
    assert.deepEqual(await createAttempt().resume(), { state: "unconfirmed" });
    assert.equal((await db.doc("fieldAssistedAttendanceControls/" + first.reference).get()).data().revision, 3);
    loseReceipt = false;
    holdReceipt = true;
    const attempt = createAttempt();
    const pending = attempt.pending();
    const lateResponse = attempt.resume();
    await receiptReady.promise;
    sessionProfile = "autre-agent-fictif";
    sessionRevision += 1;
    sessionProfile = actorUid;
    sessionRevision += 1;
    releaseReceipt.resolve();
    assert.deepEqual(await lateResponse, { state: "session_changed" });
    assert.deepEqual(attempt.pending(), pending);
    holdReceipt = false;
    assert.deepEqual(await attempt.resume(), { state: "confirmed",
      receipt: { reference: first.reference, status: "present", revision: 3, replayed: true } });
    assert.equal(stored, null);
    assert.equal((await db.doc("fieldAssistedAttendanceControls/" + first.reference).get()).data().revision, 3);
    await permissions.update({ active: false });
    assert.equal((await save(original)).reason, "permission_denied");
    assert.equal((await call(body, token)).status, 403);
    await permissions.update({ active: true });
    await getAuth(authApp).updateUser(actorUid, { disabled: true });
    assert.equal((await call(body, token)).status, 401);
    const rows = await db.collection("attendance").get();
    assert.equal(rows.size, 2);
    assert.doesNotMatch(JSON.stringify(rows.docs.map(row => row.data())), /Même nom|personne-|admission-/);
    assert.equal((await db.collection("learningBeneficiaries").get()).size, 2);
  } finally {
    await Promise.all([deleteApp(app), deleteApp(authApp)]);
  }
});
