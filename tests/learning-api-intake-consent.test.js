import assert from "node:assert/strict";
import test from "node:test";
import { createIntakeConsentReader } from "../workers/learning-api/src/intake-consent.js";
import { registrationOperation } from "../workers/learning-api/src/registration-idempotency.js";
import { captureLearningConsent, verifyLearningConsent } from "../workers/learning-api/src/consent-workflow.js";

test("the protected consent proof binds the person, optional contact, group and operation", async () => {
  const key = await crypto.subtle.importKey("raw", new Uint8Array(32), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const actorUid = "agent-fictitious";
  const reference = "proof-fictitious";
  const operationId = "4fb456fd-1fb0-4fce-95ac-15ded24a9d7e";
  const displayName = "Apprenant fictif";
  const email = "fictitious@example.invalid";
  const groupId = "group-a";
  for (const contact of [email, null]) {
    const { fingerprint } = await registrationOperation({
      key, namespace: "assisted-consent:" + actorUid, operationId,
      payload: { reference, revision: 1, displayName, email: contact, groupId },
    });
    const fields = {
      fingerprint: { stringValue: fingerprint }, status: { stringValue: "verified" },
      verifiedBy: { stringValue: "officer-fictitious" }, revision: { integerValue: "1" },
      expiresAt: { timestampValue: "2026-12-16T00:00:00Z" },
    };
    const firestore = { async getDocument(collection, id) {
      assert.equal(collection, "learningConsentProofs");
      assert.equal(id, reference);
      return { fields };
    } };
    const read = createIntakeConsentReader(key, () => Date.parse("2026-12-15T12:00:00Z"));
    const input = { firestore, reference, operationId, displayName, groupId, actorUid, email: contact };
    assert.deepEqual(await read(input), { verified: true, reference, revision: 1 });
    assert.equal(await read({ ...input, groupId: "group-b" }), null);
    assert.equal(await read({ ...input, email: "other@example.invalid" }), null);
    fields.status.stringValue = "revoked";
    assert.equal(await read(input), null);
  }
});

test("capture and independent verification produce one proof that the intake reader accepts", async () => {
  const key = await crypto.subtle.importKey("raw", new Uint8Array(32), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const now = new Date("2026-12-15T12:00:00Z");
  const config = { environment: "staging", firebaseProjectId: "wat-connect-staging" };
  const actor = "fictitious-agent", verifier = "fictitious-verifier";
  const groupId = "group-a", displayName = "Apprenant fictif", email = "fictitious@example.invalid";
  const operationId = "4fb456fd-1fb0-4fce-95ac-15ded24a9d7e";
  const scopes = ["learning.beneficiaries.consent.capture", "learning.beneficiaries.consent.verify"];
  const group = { groupId, programId: "program-a", structureId: "structure-a" };
  const records = new Map();
  for (const uid of [actor, verifier]) {
    records.set("learningStaffAssignments/" + uid, { active: true, assignments: [{
      assignmentId: "assignment", active: true, scopeGrants: scopes, validFrom: null, validUntil: null,
      groupIds: [groupId], programIds: ["program-a"], structureIds: ["structure-a"],
    }] });
  }
  const batches = [];
  const encode = value => typeof value === "string" ? { stringValue: value } : typeof value === "boolean"
    ? { booleanValue: value } : typeof value === "number" ? { integerValue: String(value) }
    : value === null ? { nullValue: null } : value instanceof Date ? { timestampValue: value.toISOString() }
    : Array.isArray(value) ? { arrayValue: { values: value.map(encode) } }
    : { mapValue: { fields: Object.fromEntries(Object.entries(value).map(([key, item]) => [key, encode(item)])) } };
  const firestore = {
    runRegistrationTransaction: async execute => execute(firestore),
    async getDocument(collection, docId) {
      const value = records.get(collection + "/" + docId);
      if (!value) throw Error("firestore_document_not_found");
      return { fields: encode(value).mapValue.fields };
    },
    async commitDocuments(writes) {
      batches.push(writes);
      for (const w of writes) records.set(w.collection + "/" + w.id, w.fields);
    },
  };
  const options = uid => ({
    firestore, registrationKey: key, now, authorizeStaff: async () => ({ ok: true, principal: { uid } }),
    resolveGroup: async () => group,
  });
  const request = new Request("https://example.invalid");
  const input = { groupId, displayName, email, operationId, evidenceId: "record-fictitious" };
  const captured = await captureLearningConsent(request, config, input, options(actor));
  assert.equal(captured.ok, true);
  assert.equal((await captureLearningConsent(request, config, input, options(actor))).replayed, true);
  const decision = { groupId, displayName, email, reference: captured.reference, expiresAt: "2026-12-16T12:00:00.000Z" };
  assert.equal((await verifyLearningConsent(request, config, decision, options(actor))).status, 403);
  assert.equal((await verifyLearningConsent(request, config, { ...decision, email: null }, options(verifier))).status, 409);
  assert.equal((await verifyLearningConsent(request, config, decision, options(verifier))).ok, true);
  assert.equal((await verifyLearningConsent(request, config, decision, options(verifier))).replayed, true);
  assert.equal(batches.length, 2);
  assert.doesNotMatch(JSON.stringify(batches), /Apprenant fictif|fictitious@example\.invalid/);
  const proof = await createIntakeConsentReader(key, () => now.getTime())({
    firestore, reference: captured.reference, displayName, email, actorUid: actor, groupId, operationId,
  });
  assert.deepEqual(proof, { verified: true, reference: captured.reference, revision: 1 });
});
