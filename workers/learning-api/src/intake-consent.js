import { registrationOperation } from "./registration-idempotency.js";

// Consent evidence comes from a verified institutional source. The intake service
// can read the proof but cannot issue, change or revoke it.
export function createIntakeConsentReader(key, clock = () => Date.now()) {
  return async ({ firestore, reference, displayName, email = null, actorUid, groupId, operationId }) => {
    let proof;
    try {
      proof = (await firestore.getDocument("learningConsentProofs", reference))?.fields;
    } catch (error) {
      if (error?.message === "firestore_document_not_found") return null;
      throw error;
    }
    const revision = Number(proof?.revision?.integerValue);
    const expiry = Date.parse(proof?.expiresAt?.timestampValue);
    if (proof?.status?.stringValue !== "verified" ||
        !/^[A-Za-z0-9_-]{1,128}$/.test(proof.verifiedBy?.stringValue ?? "") ||
        !Number.isSafeInteger(revision) || revision < 1 ||
        !Number.isFinite(expiry) || expiry <= clock()) return null;
    const bound = await registrationOperation({
      namespace: "assisted-consent:" + actorUid, operationId, key,
      payload: { reference, revision, displayName, email, groupId },
    });
    if (!bound.ok || proof.fingerprint?.stringValue !== bound.fingerprint) return null;
    return { verified: true, reference, revision };
  };
}
