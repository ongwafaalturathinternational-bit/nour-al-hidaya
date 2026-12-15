import assert from "node:assert/strict";
import test from "node:test";
import { createIntakeConsentReader } from "../workers/learning-api/src/intake-consent.js";
import { registrationOperation } from "../workers/learning-api/src/registration-idempotency.js";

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
