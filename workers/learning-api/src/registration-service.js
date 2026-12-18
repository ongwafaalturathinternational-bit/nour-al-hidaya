import { validateLearningEnrollment } from "./learning-schema.js";
import { isRegistrationOperationId, registrationOperation } from "./registration-idempotency.js";
import { authorizeLearningBeneficiary, authorizeLearningGroup, recipeSubjectAllowed } from "./learning-authorization.js";

const receipts = "learningRegistrationReceipts";
const unavailable = { ok: false, status: 503, error: "registration_unavailable" };
const isTransactionConflict = error => error?.message === "firestore_document_conflict";

async function findReceipt(firestore, identity, registration, intake) {
  let document;
  try {
    document = await firestore.getDocument(receipts, identity.receiptId);
  } catch (error) {
    if (error?.message === "firestore_document_not_found") return null;
    throw error;
  }
  const hash = document?.fields?.fingerprint?.stringValue;
  const enrollmentId = document?.fields?.enrollmentId?.stringValue;
  if (!/^[a-f0-9]{64}$/.test(hash ?? "") || !/^[A-Za-z0-9_-]{1,128}$/.test(enrollmentId ?? "")) return unavailable;
  if (hash !== identity.fingerprint) return { ok: false, status: 409, error: "registration_operation_conflict" };
  let enrollment;
  try {
    enrollment = await firestore.getDocument("learningEnrollments", enrollmentId);
  } catch (error) {
    if (error?.message === "firestore_document_not_found") return unavailable;
    throw error;
  }
  for (const field of ["beneficiaryId", "programId", "structureId", "periodId", "siteId", "groupId"]) {
    const stored = enrollment?.fields?.[field];
    if (registration[field] === null ? stored?.nullValue !== null : stored?.stringValue !== registration[field]) {
      return unavailable;
    }
  }
  if (intake) {
    try {
      const beneficiary = await firestore.getDocument("learningBeneficiaries", registration.beneficiaryId);
      const details = await firestore.getDocument("learningBeneficiaryPrivate", registration.beneficiaryId);
      if (!beneficiary?.fields?.status?.stringValue || details?.fields?.beneficiaryId?.stringValue !== registration.beneficiaryId) return unavailable;
    } catch (error) {
      if (error?.message === "firestore_document_not_found") return unavailable;
      throw error;
    }
  }
  return { ok: true, enrollmentId, status: "pending" };
}

// L'appelant serveur résout le bénéficiaire et les références, et contrôle le périmètre.
export async function persistVerifiedRegistration({
  firestore, namespace, operationId, key, enrollment, actorUid, retryTransaction = false, intake
}) {
  const { beneficiaryId, programId, structureId, periodId, siteId = null, groupId = null } = enrollment ?? {};
  const pending = { beneficiaryId, programId, structureId, periodId, siteId, groupId, status: "pending" };
  if (!validateLearningEnrollment(pending).ok) {
    return { ok: false, status: 400, error: "registration_enrollment_invalid" };
  }
  const payload = intake ? { enrollment: pending, intake } : pending;
  const identity = await registrationOperation({ namespace, operationId, key, payload });
  if (!identity.ok) return { ...identity, status: 400 };

  try {
    const existing = await findReceipt(firestore, identity, pending, intake);
    if (existing) return existing;
    const enrollmentId = crypto.randomUUID();
    const create = (collection,id,fields) => ({
      operation:"create",collection,id,fields,precondition:{exists:false}
    });
    await firestore.commitDocuments([
      ...(intake ? [
        create("learningBeneficiaries", beneficiaryId, { status: "active" }),
        create("learningBeneficiaryPrivate", beneficiaryId, { beneficiaryId, status: "active", ...intake })
      ] : []),
      create("learningEnrollments",enrollmentId,pending),
      create(receipts,identity.receiptId,{enrollmentId,fingerprint:identity.fingerprint}),
      create("learningAuditLogs","submission-"+enrollmentId,{
        action:"registration.submit",targetId:enrollmentId,occurredAt:new Date(),
        ...(actorUid ? { actorUid } : {})
      })
    ]);
    return { ok: true, enrollmentId, status: "pending" };
  } catch (error) {
    if (retryTransaction && isTransactionConflict(error)) throw error;
    try {
      return await findReceipt(firestore, identity, pending, intake) ?? unavailable;
    } catch {
      return unavailable;
    }
  }
}

const INPUT_KEYS = ["beneficiaryId", "sourceEnrollmentId", "groupId", "operationId"];
const ID = /^[A-Za-z0-9_-]{1,128}$/;

async function runRegistrationTransaction(options, submit) {
  if (!options.registrationKey || typeof options.firestore?.runRegistrationTransaction !== "function") return unavailable;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return await options.firestore.runRegistrationTransaction(submit);
    } catch (error) {
      if (!isTransactionConflict(error)) return unavailable;
    }
  }
  return { ok: false, status: 409, error: "registration_transaction_conflict" };
}

// Fonction interne. Le parcours HTTP reste fermé en attendant la recette staging.
export async function submitAgentRegistration(request, config, input, options = {}) {
  if (!input || typeof input !== "object" || Object.keys(input).some(key => !INPUT_KEYS.includes(key)) ||
      !INPUT_KEYS.every(key => typeof input[key] === "string" && ID.test(input[key]))) {
    return { ok:false,status:400,error:"registration_input_invalid" };
  }
  if (!isRegistrationOperationId(input.operationId)) {
    return { ok: false, status: 400, error: "registration_operation_id_invalid" };
  }
  return runRegistrationTransaction(options, firestore => submitInTransaction(request, config, input, { ...options, firestore }));
}

async function submitInTransaction(request, config, input, options) {
  const source = await authorizeLearningBeneficiary(
    request, config, "learning.beneficiaries.read", input.beneficiaryId,input.sourceEnrollmentId,options
  );
  if (!source.ok) return source;
  const destination = await authorizeLearningGroup(
    request, config, "learning.beneficiaries.create", input.groupId,options
  );
  if (!destination.ok) return destination;
  const actorUid = source.principal.uid;
  if (destination.principal.uid !== actorUid) return { ok:false,status:403,error:"registration_actor_changed" };
  const { groupId,programId,structureId,siteId,periodId } = destination.resource;
  if (!periodId) return { ok:false,status:409,error:"registration_group_period_required" };
  return persistVerifiedRegistration({
    firestore:options.firestore,key:options.registrationKey,namespace:"agent:"+actorUid,
    operationId:input.operationId,actorUid,retryTransaction:true,
    enrollment:{beneficiaryId:source.resource.beneficiaryId,groupId,programId,structureId,siteId,periodId}
  });
}

const intakeKeys = ["displayName", "groupId", "operationId", "consentRef", "email"];

// Recette interne. La politique de consentement et le raccordement HTTP restent conditionnels.
export async function submitAssistedIntake(request, config, input, options = {}) {
  if (config?.environment !== "staging" || config.firebaseProjectId !== "wat-connect-staging" ||
      options.assistedIntakeEnabled !== true || typeof options.resolveIntakeConsent !== "function") return unavailable;
  if (!input || typeof input !== "object" || Object.keys(input).some(key => !intakeKeys.includes(key)) ||
      typeof input.displayName !== "string" || !input.displayName.trim() || input.displayName.length > 120 ||
      !["groupId", "consentRef"].every(key => typeof input[key] === "string" && ID.test(input[key])) ||
      !isRegistrationOperationId(input.operationId)) return { ok: false, status: 400, error: "registration_input_invalid" };

  if (options.recipeWrite && !recipeSubjectAllowed(input)) return {ok:false,status:400,error:"recipe_subject_invalid"};
  const displayName = input.displayName.trim();
  if (input.email !== undefined && input.email !== null && typeof input.email !== "string") {
    return { ok: false, status: 400, error: "registration_email_invalid" };
  }
  const email = input.email?.trim() || null;
  if (email && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
    return { ok: false, status: 400, error: "registration_email_invalid" };
  }
  return runRegistrationTransaction(options, async firestore => {
    const destination = await authorizeLearningGroup(
      request, config, "learning.beneficiaries.create", input.groupId, { ...options, firestore }
    );
    if (!destination.ok) return destination;
    const actorUid = destination.principal.uid;
    const { groupId, programId, structureId, siteId, periodId } = destination.resource;
    if (!periodId) return { ok: false, status: 409, error: "registration_group_period_required" };
    const consent = await options.resolveIntakeConsent({
      firestore, reference: input.consentRef, displayName, ...(email ? { email } : {}),
      actorUid, groupId, operationId: input.operationId.toLowerCase()
    });
    if (consent?.verified !== true || consent.reference !== input.consentRef ||
        !Number.isSafeInteger(consent.revision) || consent.revision < 1) {
      return { ok: false, status: 409, error: "registration_consent_unverified" };
    }
    const key = options.registrationKey;
    const identity = await registrationOperation({
      namespace: "assisted-beneficiary:" + actorUid, operationId: input.operationId, key, payload: null
    });
    return persistVerifiedRegistration({
      firestore, namespace: "assisted-intake:" + actorUid, operationId: input.operationId, key, actorUid, retryTransaction: true,
      enrollment: { beneficiaryId: identity.receiptId, groupId, programId, structureId, siteId, periodId },
      intake: { displayName, ...(email ? { email } : {}), consentProofId: consent.reference, consentProofRevision: consent.revision }
    });
  });
}
