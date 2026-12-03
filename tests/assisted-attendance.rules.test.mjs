import assert from "node:assert/strict";
import test from "node:test";
import { initializeApp, deleteApp } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { createAssistedAttendanceRecipe } from "../workers/field-api/src/assisted-attendance.mjs";
import { createAssistedAttendanceHandler } from "../workers/field-api/src/assisted-attendance-http.mjs";
import { createAttendanceAttempt } from "../scripts/assisted-attendance-recipe-state.mjs";

test("la présence reprend le dossier assisté sans recréer la personne ni confondre deux homonymes", async () => {
  const app = initializeApp({ projectId: "wat-connect-staging" }, "terrain-presence-assistee");
  try {
    const scenarioFirestore = app => getFirestore(app, "assisted-attendance-recipe");
    const db = scenarioFirestore(app);
    const activityId = "activite-fictive";
    const actorUid = "agent-fictif";
    const permissions = db.doc("fieldAttendanceTestRights/" + actorUid);
    const seed = db.batch()
      .set(db.doc("projects/projet-fictif"), { programId: "programme-fictif" })
      .set(db.doc("activities/" + activityId), { projectId: "projet-fictif", status: "planifiee" })
      .set(permissions, { active: true, projectId: "projet-fictif" });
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
      async authorize({ actorUid: actor, projectId, read }) {
        const grant = await read("fieldAttendanceTestRights/" + actor);
        return grant?.active === true && grant.projectId === projectId;
      }
    });
    const original = { actorUid, activityId, enrollmentId: "admission-a", status: "present", expectedRevision: 0,
      operationId: "a87160d1-1f0a-4d4c-92b0-63e79f5322bc" };
    const route = createAssistedAttendanceHandler({
      authenticate: request => request.headers.get("Authorization") === "Bearer session-fictive" ? { uid: actorUid } : null,
      saveAttendance: save
    });
    const call = (data, token, environment = "staging") => route(new Request("https://local.invalid/api/field/assisted-attendance", {
      method: "POST", headers: { "Content-Type": "application/json", ...(token && { Authorization: "Bearer " + token }) },
      body: JSON.stringify(data)
    }), { WAT_ENV: environment, FIREBASE_PROJECT_ID: "wat-connect-staging" });
    const { actorUid: _serverActor, ...body } = original;
    assert.equal((await call(body, "session-fictive", "production")).status, 503);
    assert.equal((await call(body)).status, 401);
    assert.equal((await call(original, "session-fictive")).status, 400);
    const response = await call(body, "session-fictive");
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
    const createAttempt = () => createAttendanceAttempt({
      storage: { getItem: () => stored, setItem: (_, value) => { stored = value; }, removeItem: () => { stored = null; } },
      session: () => actorUid, online: () => online,
      async send(profile, pending) {
        assert.equal(profile, actorUid);
        const response = await call(pending, "session-fictive");
        if (loseReceipt) throw new Error("Liaison coupée après l’écriture");
        return response;
      }
    });
    assert.equal(createAttempt().prepare({ activityId, enrollmentId: "admission-a", status: "present", expectedRevision: 2 }), true);
    assert.deepEqual(await createAttempt().resume(), { state: "offline" });
    online = true;
    assert.deepEqual(await createAttempt().resume(), { state: "unconfirmed" });
    assert.equal((await db.doc("fieldAssistedAttendanceControls/" + first.reference).get()).data().revision, 3);
    loseReceipt = false;
    assert.deepEqual(await createAttempt().resume(), { state: "confirmed",
      receipt: { reference: first.reference, status: "present", revision: 3, replayed: true } });
    assert.equal(stored, null);
    assert.equal((await db.doc("fieldAssistedAttendanceControls/" + first.reference).get()).data().revision, 3);
    await permissions.update({ active: false });
    assert.equal((await save(original)).reason, "permission_denied");
    const rows = await db.collection("attendance").get();
    assert.equal(rows.size, 2);
    assert.doesNotMatch(JSON.stringify(rows.docs.map(row => row.data())), /Même nom|personne-|admission-/);
    assert.equal((await db.collection("learningBeneficiaries").get()).size, 2);
  } finally {
    await deleteApp(app);
  }
});
