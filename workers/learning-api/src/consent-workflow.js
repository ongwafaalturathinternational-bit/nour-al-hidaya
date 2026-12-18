import { authorizeLearningGroup, recipeSubjectAllowed, recipeAgent, recipePrefix } from "./learning-authorization.js";
import { isRegistrationOperationId, registrationOperation } from "./registration-idempotency.js";

const id = /^[A-Za-z0-9_-]{1,128}$/;
const hash = /^[a-f0-9]{64}$/;
const fail = (status, error) => ({ ok: false, status, error });
const create = (collection, id, fields) => ({ operation: "create", collection, id, fields, precondition: { exists: false } });

function validId(value) {
  return typeof value === "string" && id.test(value);
}

function subject(input, verify) {
  const keys = verify ? ["groupId", "displayName", "email", "reference", "expiresAt"]
    : ["groupId", "displayName", "email", "evidenceId", "operationId"];
  if (!input || Object.keys(input).some(key => !keys.includes(key)) || !validId(input.groupId) ||
      typeof input.displayName !== "string" || !input.displayName.trim() || input.displayName.length > 120 ||
      (input.email != null && typeof input.email !== "string")) return null;
  const email = input.email?.trim() || null;
  if (email && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) return null;
  return { displayName: input.displayName.trim(), email };
}

async function read(firestore, collection, reference) {
  try {
    return (await firestore.getDocument(collection, reference))?.fields;
  } catch (error) {
    if (error?.message === "firestore_document_not_found") return null;
    throw error;
  }
}

async function inScope(request, config, groupId, scope, options, apply) {
  if (config?.environment !== "staging" || config.firebaseProjectId !== "wat-connect-staging" ||
      !options?.registrationKey || typeof options.firestore?.runRegistrationTransaction !== "function") {
    return fail(503, "consent_unavailable");
  }
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return await options.firestore.runRegistrationTransaction(async firestore => {
        const authorization = await authorizeLearningGroup(request, config, scope, groupId, { ...options, firestore });
        if (!authorization.ok) return authorization;
        return apply(firestore, authorization.principal.uid);
      });
    } catch (error) {
      if (error?.message !== "firestore_document_conflict") return fail(503, "consent_unavailable");
    }
  }
  return fail(409, "consent_transaction_conflict");
}

function captureFingerprint(key, actorUid, operationId, payload) {
  return registrationOperation({ namespace: "consent-capture:" + actorUid, operationId, payload, key });
}

export function captureLearningConsent(request, config, input, options) {
  const data = subject(input, false);
  if (!data || !validId(input.evidenceId) || !isRegistrationOperationId(input.operationId)) {
    return fail(400, "consent_input_invalid");
  }
  if (options.recipeWrite && (!recipeSubjectAllowed(input) || !input.evidenceId?.startsWith(recipePrefix+"-PREUVE-"))) return fail(400,"recipe_subject_invalid");
  const { groupId, evidenceId } = input;
  const operationId = input.operationId.toLowerCase();
  return inScope(request, config, groupId, "learning.beneficiaries.consent.capture", options, async (firestore, actorUid) => {
    const { receiptId: reference, fingerprint } = await captureFingerprint(
      options.registrationKey, actorUid, operationId, { ...data, groupId, evidenceId },
    );
    const stored = await read(firestore, "learningConsentRequests", reference);
    if (stored) return stored.fingerprint?.stringValue === fingerprint
      ? { ok: true, reference, replayed: true } : fail(409, "consent_operation_conflict");

    const occurredAt = options.now ?? new Date();
    await firestore.commitDocuments([
      create("learningConsentRequests", reference, { groupId, evidenceId, operationId, actorUid, fingerprint, occurredAt }),
      create("learningAuditLogs", "consent-capture-" + reference,
        { actorUid, action: "consent.capture", targetId: reference, occurredAt }),
    ]);
    return { ok: true, reference, replayed: false };
  });
}

export function verifyLearningConsent(request, config, input, options) {
  const data = subject(input, true);
  const expiresAt = new Date(typeof input?.expiresAt === "string" ? input.expiresAt : "");
  const now = options?.now ?? new Date();
  if (!data || typeof input.reference !== "string" || !hash.test(input.reference) ||
      typeof input.expiresAt !== "string" || !Number.isFinite(expiresAt.getTime()) ||
      expiresAt.toISOString() !== input.expiresAt || expiresAt <= now) {
    return fail(400, "consent_input_invalid");
  }
  if (options.recipeWrite && !recipeSubjectAllowed(input)) return fail(400,"recipe_subject_invalid");
  const { groupId, reference } = input;
  return inScope(request, config, groupId, "learning.beneficiaries.consent.verify", options, async (firestore, verifiedBy) => {
    const record = await read(firestore, "learningConsentRequests", reference);
    if (!record || record.groupId?.stringValue !== groupId) return fail(404, "consent_request_unavailable");
    const actorUid = record.actorUid?.stringValue;
    const evidenceId = record.evidenceId?.stringValue;
    const operationId = record.operationId?.stringValue;
    if (!validId(actorUid) || !validId(evidenceId) || !isRegistrationOperationId(operationId)) {
      return fail(409, "consent_evidence_invalid");
    }
    if (options.recipeWrite && (actorUid !== recipeAgent || !evidenceId.startsWith(recipePrefix+"-PREUVE-"))) return fail(403,"recipe_actor_denied");
    if (verifiedBy === actorUid) return fail(403, "consent_independent_verifier_required");
    const original = await captureFingerprint(
      options.registrationKey, actorUid, operationId, { ...data, groupId, evidenceId },
    );
    if (original.receiptId !== reference || original.fingerprint !== record.fingerprint?.stringValue) {
      return fail(409, "consent_evidence_mismatch");
    }

    const revision = 1;
    const { fingerprint } = await registrationOperation({
      namespace: "assisted-consent:" + actorUid, operationId, key: options.registrationKey,
      payload: { ...data, reference, revision, groupId },
    });
    const proof = await read(firestore, "learningConsentProofs", reference);
    if (proof) return proof.fingerprint?.stringValue === fingerprint && proof.status?.stringValue === "verified" &&
        proof.verifiedBy?.stringValue === verifiedBy && Date.parse(proof.expiresAt?.timestampValue) === expiresAt.getTime()
      ? { ok: true, reference, revision, replayed: true } : fail(409, "consent_already_verified");

    await firestore.commitDocuments([
      create("learningConsentProofs", reference,
        { status: "verified", revision, expiresAt, verifiedBy, evidenceId, fingerprint }),
      create("learningAuditLogs", "consent-verify-" + reference,
        { actorUid: verifiedBy, action: "consent.verify", targetId: reference, occurredAt: now }),
    ]);
    return { ok: true, reference, revision, replayed: false };
  });
}
