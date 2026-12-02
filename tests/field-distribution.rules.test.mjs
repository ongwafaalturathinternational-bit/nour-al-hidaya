import assert from "node:assert/strict";
import test from "node:test";
import { initializeApp, deleteApp } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { createStagingDistributionRegister } from "../workers/field-api/src/distribution-register.mjs";

test("la distribution terrain de deux unités garde huit en stock et conserve un reçu unique", async () => {
  const app = initializeApp({ projectId: "wat-connect-staging" }, "terrain-distribution-fictive");
  try {
    const db = getFirestore(app);
    const actorUid = "agent-terrain-fictif";
    const projectId = "projet-de-distribution-fictif";
    const trackingRef = "dossier-assiste-confidentiel-fictif";
    const lotId = "lot-de-dix-fictif";
    const lot = db.doc("fieldStockLots/" + lotId);
    const access = db.doc("fieldTestAccess/" + actorUid);
    await db.batch()
      .set(lot, { projectId, status: "open", received: 10, remaining: 10, revision: 1 })
      .set(access, { active: true, projectId })
      .set(db.doc("fieldTestEligibility/" + trackingRef), { active: true, projectId })
      .commit();
    const receiptKey = await crypto.subtle.generateKey({ name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const distribute = createStagingDistributionRegister({
      app, getFirestore, receiptKey, serverTimestamp: FieldValue.serverTimestamp,
      async authorize({ actorUid: actor, projectId: project, trackingRef: reference, read }) {
        const grant = await read("fieldTestAccess/" + actor);
        if (grant?.active !== true || grant.projectId !== project) return false;
        const eligibility = await read("fieldTestEligibility/" + reference);
        return eligibility?.active === true && eligibility.projectId === project;
      }
    });
    const input = { actorUid, lotId, units: 2, trackingRef, expectedRevision: 1,
      operationId: "a87160d1-1f0a-4d4c-92b0-63e79f5322bc" };
    assert.deepEqual(await distribute({ ...input, actorUid: "hors-perimetre" }), { ok: false, reason: "permission_denied" });
    assert.deepEqual(await distribute({ ...input, trackingRef: "inconnu" }), { ok: false, reason: "permission_denied" });
    const first = await distribute(input);
    assert.equal(first.ok, true);
    assert.equal(first.remaining, 8);
    assert.equal(first.revision, 2);
    assert.deepEqual(await distribute(input), { ...first, replayed: true });
    assert.deepEqual(await distribute({ ...input, units: 3 }), { ok: false, reason: "operation_conflict" });
    const next = { ...input, operationId: "b87160d1-1f0a-4d4c-92b0-63e79f5322bc" };
    assert.deepEqual(await distribute(next), { ok: false, reason: "revision_conflict" });
    assert.deepEqual(await distribute({ ...next, expectedRevision: 2, units: 9 }), { ok: false, reason: "stock_insufficient" });
    const history = await db.doc("fieldStockMovements/" + first.receiptReference).get();
    assert.equal(history.get("remaining"), 8);
    assert.doesNotMatch(JSON.stringify(history.data()), /dossier-assiste-confidentiel/);
    assert.doesNotMatch(JSON.stringify(first), /dossier-assiste-confidentiel|agent-terrain/);
    assert.equal((await lot.get()).get("remaining"), 8);
    const [left, right] = await Promise.all([
      distribute({ ...next, expectedRevision: 2, units: 7 }),
      distribute({ ...next, operationId: "c87160d1-1f0a-4d4c-92b0-63e79f5322bc", expectedRevision: 2, units: 7 })
    ]);
    const attempts = [left, right];
    assert.equal(attempts.filter(result => result.ok).length, 1);
    assert.equal(attempts.find(result => !result.ok)?.reason, "revision_conflict");
    assert.equal((await lot.get()).get("remaining"), 1);
    await access.update({ active: false });
    assert.deepEqual(await distribute(input), { ok: false, reason: "permission_denied" });
    assert.equal((await db.collection("fieldStockMovements").where("lotId", "==", lotId).get()).size, 2);
  } finally {
    await deleteApp(app);
  }
});
