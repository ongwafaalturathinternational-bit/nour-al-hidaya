import { createGoogleAccessToken } from "./google-auth.js";
import { validateLearningEnrollment } from "./learning-schema.js";

const API_ROOT = "https://firestore.googleapis.com/v1";
const READ_ONLY_COLLECTIONS = new Set(["programs", "learningStructures", "learningSites"]);
const CONSENT_COLLECTIONS = new Set(["learningConsentRequests", "learningConsentProofs"]);
const COLLECTIONS = new Set([
  "staffAccess",
  "learningBeneficiaries",
  "learningBeneficiaryPrivate",
  "learningEnrollments",
  "learningRegistrationReceipts",
  "learningBeneficiaryAccess",
  "learningProfiles",
  "learningGroups",
  "learningStaffAssignments",
  "learningAssignmentReceipts",
  "learningSessions",
  "learningAttendance",
  "learningAssessments",
  "learningResults",
  "staffDevices",
  "syncReceipts",
  "learningAuditLogs",
  ...CONSENT_COLLECTIONS,
 ]);
const WRITABLE_COLLECTIONS = new Set([...COLLECTIONS].filter((name) => name !== "staffAccess"));
const APPEND_ONLY_COLLECTIONS = new Set(["learningAuditLogs", "learningRegistrationReceipts", "learningAssignmentReceipts", "syncReceipts"]);
const UPDATABLE_COLLECTIONS = new Set([...WRITABLE_COLLECTIONS].filter((name) => !APPEND_ONLY_COLLECTIONS.has(name)));
const TRANSACTION_ONLY = new Set(["learningEnrollments", "learningSessions", "learningAttendance", ...CONSENT_COLLECTIONS]);

function assertDocumentTarget(collection, documentId, allowedCollections = COLLECTIONS) {
  if (!(allowedCollections.has(collection) || (allowedCollections === COLLECTIONS && READ_ONLY_COLLECTIONS.has(collection)))) throw new Error("firestore_collection_not_allowed");
  if (typeof documentId !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(documentId)) {
    throw new Error("firestore_document_id_invalid");
  }
}

function toFirestoreValue(value, depth = 0) {
  if (depth > 10) throw new Error("firestore_value_too_deep");
  if (value === null) return { nullValue: null };
  if (typeof value === "string") return { stringValue: value };
  if (typeof value === "boolean") return { booleanValue: value };
  if (value instanceof Date) {
    if (!Number.isFinite(value.getTime())) throw new Error("firestore_timestamp_invalid");
    return { timestampValue: value.toISOString() };
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new Error("firestore_number_invalid");
    if (Number.isInteger(value) && !Number.isSafeInteger(value)) throw new Error("firestore_integer_unsafe");
    return Number.isInteger(value)
      ? { integerValue: String(value) }
      : { doubleValue: value };
  }
  if (Array.isArray(value)) {
    if (value.length > 500) throw new Error("firestore_array_too_large");
    return { arrayValue: { values: value.map((item) => toFirestoreValue(item, depth + 1)) } };
  }
  if (typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype) {
    return { mapValue: { fields: encodeFields(value, depth + 1) } };
  }
  throw new Error("firestore_value_type_invalid");
}

export function encodeFields(fields, depth = 0) {
  if (!fields || typeof fields !== "object" || Array.isArray(fields) || Object.getPrototypeOf(fields) !== Object.prototype) {
    throw new Error("firestore_fields_invalid");
  }
  const entries = Object.entries(fields);
  if (entries.length === 0 || entries.length > 80) throw new Error("firestore_fields_count_invalid");
  const encoded = {};
  for (const [key, value] of entries) {
    if (!/^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(key) || key.startsWith("__")) {
      throw new Error("firestore_field_name_invalid");
    }
    encoded[key] = toFirestoreValue(value, depth);
  }
  return encoded;
}

export async function parseResponse(response) {
  if (response.status === 404) throw new Error("firestore_document_not_found");
  if (response.status === 409 || response.status === 412) throw new Error("firestore_document_conflict");
  if (!response.ok) throw new Error("firestore_request_failed_" + response.status);
  return response.status === 204 ? null : response.json();
}

export function createStagingFirestoreRequest(config, options = {}) {
  if (config?.environment !== "staging" || config?.firebaseProjectId !== "wat-connect-staging") {
    throw new Error("firestore_staging_configuration_required");
  }
  const fetcher = options.fetch ?? fetch;
  const tokenProvider = options.getAccessToken ?? (() => createGoogleAccessToken(config, { fetch: fetcher }));
  let cachedToken = null;

  return async function authorizedRequest(url, init = {}) {
    const now = Math.floor(Date.now() / 1000);
    if (!cachedToken || cachedToken.expiresAt <= now + 60) {
      cachedToken = await tokenProvider();
      if (typeof cachedToken?.accessToken !== "string" || !cachedToken.accessToken ||
          !Number.isFinite(cachedToken.expiresAt) || cachedToken.expiresAt <= now) {
        throw new Error("firestore_access_token_invalid");
      }
    }
    return fetcher(url, {
      ...init,
      redirect: "manual",
      headers: {
        authorization: "Bearer " + cachedToken.accessToken,
        "content-type": "application/json",
        ...(init.headers ?? {}),
      },
    });
  };
}

export function createFirestoreRestClient(config, options = {}) {
  const authorizedRequest = createStagingFirestoreRequest(config, options);
  const documentUrl = (collection, id, readOnly = false) => {
    assertDocumentTarget(collection, id, readOnly ? COLLECTIONS : UPDATABLE_COLLECTIONS);
    return API_ROOT + "/projects/wat-connect-staging/databases/(default)/documents/" +
      encodeURIComponent(collection) + "/" + encodeURIComponent(id);
  };

  const operationsUrl = API_ROOT + "/projects/wat-connect-staging/databases/(default)/documents:";
  const client = Object.freeze({
    async listEnrollmentAttendance(enrollmentId, cursor, limit = 41) {
      assertDocumentTarget("learningEnrollments", enrollmentId);
      if (cursor !== null) assertDocumentTarget("learningAttendance", cursor);
      if (!Number.isSafeInteger(limit) || limit < 1 || limit > 41) throw new Error("firestore_attendance_page_invalid");
      const prefix = "projects/wat-connect-staging/databases/(default)/documents/learningAttendance/";
      const structuredQuery = {
        from: [{ collectionId: "learningAttendance", allDescendants: false }],
        select: { fields: ["enrollmentId","sessionId","sessionDate","status","groupId","programId","structureId","siteId","periodId","actorUid"].map(fieldPath => ({ fieldPath })) },
        where: { fieldFilter: { field: { fieldPath: "enrollmentId" }, op: "EQUAL", value: { stringValue: enrollmentId } } },
        orderBy: [{ field: { fieldPath: "__name__" }, direction: "ASCENDING" }],
        limit,
        ...(cursor ? { startAt: { values: [{ referenceValue: prefix + cursor }], before: false } } : {}),
      };
      const rows = await parseResponse(await authorizedRequest(operationsUrl + "runQuery", {
        method: "POST", body: JSON.stringify({ structuredQuery }),
      }));
      if (!Array.isArray(rows) || rows.length > limit + 1) throw new Error("firestore_attendance_page_invalid");
      return rows.flatMap(row => {
        if (!row.document) return [];
        const {name,fields} = row.document;
        if (typeof name !== "string" || !name.startsWith(prefix)) throw new Error("firestore_attendance_document_invalid");
        const id = name.slice(prefix.length);
        assertDocumentTarget("learningAttendance", id);
        return [{id,fields}];
      });
    },

    async listGroupSessions(groupId, cursor, limit = 41) {
      assertDocumentTarget("learningGroups", groupId);
      if (cursor !== null) assertDocumentTarget("learningSessions", cursor);
      if (!Number.isSafeInteger(limit) || limit < 1 || limit > 41) throw new Error("firestore_session_page_invalid");
      const prefix = "projects/wat-connect-staging/databases/(default)/documents/learningSessions/";
      const structuredQuery = {
        from: [{ collectionId: "learningSessions", allDescendants: false }],
        select: { fields: ["groupId","programId","structureId","siteId","periodId","lesson","sessionDate","status","actorUid"].map(fieldPath => ({ fieldPath })) },
        where: { fieldFilter: { field: { fieldPath: "groupId" }, op: "EQUAL", value: { stringValue: groupId } } },
        orderBy: [{ field: { fieldPath: "__name__" }, direction: "ASCENDING" }],
        limit,
        ...(cursor ? { startAt: { values: [{ referenceValue: prefix + cursor }], before: false } } : {}),
      };
      const rows = await parseResponse(await authorizedRequest(operationsUrl + "runQuery", {
        method: "POST", body: JSON.stringify({ structuredQuery }),
      }));
      if (!Array.isArray(rows) || rows.length > limit + 1) throw new Error("firestore_session_page_invalid");
      return rows.flatMap(row => {
        if (!row.document) return [];
        const { name, fields } = row.document;
        if (typeof name !== "string" || !name.startsWith(prefix)) throw new Error("firestore_session_document_invalid");
        const id = name.slice(prefix.length);
        assertDocumentTarget("learningSessions", id);
        return [{ id, fields }];
      });
    },

    async listGroupEnrollments(groupId, cursor, limit = 41) {
      assertDocumentTarget("learningGroups", groupId);
      if (cursor !== null) assertDocumentTarget("learningEnrollments", cursor);
      if (!Number.isSafeInteger(limit) || limit < 1 || limit > 41) throw new Error("firestore_enrollment_page_invalid");
      const documentRoot = "projects/wat-connect-staging/databases/(default)/documents";
      const structuredQuery = {
        from: [{ collectionId: "learningEnrollments", allDescendants: false }],
        select: { fields: ["groupId","programId","structureId","siteId","periodId","status"].map(fieldPath => ({ fieldPath })) },
        where: { fieldFilter: { field: { fieldPath: "groupId" }, op: "EQUAL", value: { stringValue: groupId } } },
        orderBy: [{ field: { fieldPath: "__name__" }, direction: "ASCENDING" }],
        limit,
        ...(cursor ? { startAt: { values: [{ referenceValue: documentRoot + "/learningEnrollments/" + cursor }], before: false } } : {}),
      };
      const rows = await parseResponse(await authorizedRequest(operationsUrl + "runQuery", {
        method: "POST", body: JSON.stringify({ structuredQuery }),
      }));
      if (!Array.isArray(rows) || rows.length > limit + 1) throw new Error("firestore_enrollment_page_invalid");
      const prefix = documentRoot + "/learningEnrollments/";
      return rows.flatMap(row => {
        if (!row.document) return [];
        const { name, fields } = row.document;
        if (typeof name !== "string" || !name.startsWith(prefix)) throw new Error("firestore_enrollment_document_invalid");
        const id = name.slice(prefix.length);
        assertDocumentTarget("learningEnrollments", id);
        return [{ id, fields }];
      });
    },

    async getDocument(collection, id, transaction) {
      const url = documentUrl(collection, id, true);
      const response = await authorizedRequest(transaction ? url + "?transaction=" + encodeURIComponent(transaction) : url);
      return parseResponse(response);
    },

    async createDocument(collection, id, fields) {
      if (TRANSACTION_ONLY.has(collection)) throw new Error("firestore_learning_transaction_required");
      assertDocumentTarget(collection, id, WRITABLE_COLLECTIONS);
      const encodedFields = encodeFields(fields);
      const url = API_ROOT + "/projects/wat-connect-staging/databases/(default)/documents/" +
        encodeURIComponent(collection) + "?documentId=" + encodeURIComponent(id);
      const response = await authorizedRequest(url, {
        method: "POST",
        body: JSON.stringify({ fields: encodedFields }),
      });
      return parseResponse(response);
    },

    async updateDocument(collection, id, fields) {
      if (TRANSACTION_ONLY.has(collection)) throw new Error("firestore_learning_transaction_required");
      assertDocumentTarget(collection, id, UPDATABLE_COLLECTIONS);
      const encodedFields = encodeFields(fields);
      const url = documentUrl(collection, id) + "?" +
        Object.keys(encodedFields).map((key) => "updateMask.fieldPaths=" + encodeURIComponent(key)).join("&") +
        "&currentDocument.exists=true";
      const response = await authorizedRequest(url, {
        method: "PATCH",
        body: JSON.stringify({ name: "projects/wat-connect-staging/databases/(default)/documents/" +
          collection + "/" + id, fields: encodedFields }),
      });
      return parseResponse(response);
    },

    async runRegistrationTransaction(run) {
      const { transaction } = await parseResponse(await authorizedRequest(operationsUrl + "beginTransaction", {
        method: "POST", body: JSON.stringify({ options: { readWrite: {} } })
      }));
      if (typeof transaction !== "string" || !transaction) throw new Error("firestore_transaction_invalid");
      let committed = false;
      try {
        return await run({
          getDocument: (collection,id) => client.getDocument(collection,id,transaction),
          async commitDocuments(writes) {
            const result = await client.commitDocuments(writes,transaction);
            committed = true;
            return result;
          }
        });
      } finally {
        if (!committed) {
          try {
            await authorizedRequest(operationsUrl + "rollback", {
              method: "POST", body: JSON.stringify({ transaction })
            });
          } catch { /* Preserve the application result, including on transport failure. */ }
        }
      }
    },

    async commitDocuments(writes, transaction) {
      if (!Array.isArray(writes) || writes.length < 2 || writes.length > 10) {
        throw new Error("firestore_commit_writes_invalid");
      }
      const registration = writes.some(write =>
        write?.collection === "learningEnrollments" || write?.collection === "learningRegistrationReceipts");
      const consent = writes.find(write => CONSENT_COLLECTIONS.has(write?.collection));
      if (consent) {
        const createsProof = consent.collection === "learningConsentProofs";
        const action = createsProof ? "consent.verify" : "consent.capture";
        const audit = writes.find(write => write?.collection === "learningAuditLogs");
        const fields = createsProof ? "evidenceId,expiresAt,fingerprint,revision,status,verifiedBy"
          : "actorUid,evidenceId,fingerprint,groupId,occurredAt,operationId";
        const actor = createsProof ? consent.fields?.verifiedBy : consent.fields?.actorUid;
        if (!transaction || writes.length !== 2 || writes.some(write => write?.operation !== "create") ||
            !/^[a-f0-9]{64}$/.test(consent.id ?? "") || !/^[a-f0-9]{64}$/.test(consent.fields?.fingerprint ?? "") ||
            !/^[A-Za-z0-9_-]{1,128}$/.test(actor ?? "") || !/^[A-Za-z0-9_-]{1,128}$/.test(consent.fields.evidenceId ?? "") ||
            Object.keys(consent.fields).sort().join() !== fields || audit?.id !== action.replace(".", "-") + "-" + consent.id ||
            audit.fields?.action !== action || audit.fields?.targetId !== consent.id || audit.fields?.actorUid !== actor ||
            !(audit.fields.occurredAt instanceof Date) ||
            Object.keys(audit.fields).sort().join() !== "action,actorUid,occurredAt,targetId" ||
            (createsProof && (consent.fields.status !== "verified" || consent.fields.revision !== 1 ||
              !(consent.fields.expiresAt instanceof Date)))) {
          throw new Error("firestore_consent_commit_invalid");
        }
      }
      const teachingRecord = writes.find(write =>
        write?.collection === "learningSessions" || write?.collection === "learningAttendance");
      if (teachingRecord) {
        const receipt = writes.find(write => write?.collection === "syncReceipts");
        const audit = writes.find(write => write?.collection === "learningAuditLogs");
        const schedule = teachingRecord.collection === "learningSessions";
        const expected = schedule ? "actorUid,groupId,lesson,occurredAt,periodId,programId,sessionDate,siteId,status,structureId"
          : "actorUid,enrollmentId,groupId,occurredAt,periodId,programId,sessionDate,sessionId,siteId,status,structureId";
        if (!transaction || writes.length !== 3 || writes.some(write => write?.operation !== "create") ||
            !receipt || !audit || audit.id !== "teaching-" + receipt.id ||
            !/^[a-f0-9]{64}$/.test(teachingRecord.id) || !/^[a-f0-9]{64}$/.test(receipt.id) ||
            !/^[a-f0-9]{64}$/.test(receipt.fields?.fingerprint ?? "") ||
            receipt.fields?.targetId !== teachingRecord.id || audit.fields?.targetId !== teachingRecord.id ||
            Object.keys(receipt.fields).sort().join() !== "fingerprint,targetId" ||
            audit.fields?.action !== (schedule ? "session.schedule" : "attendance.record") ||
            !/^[A-Za-z0-9_-]{1,128}$/.test(teachingRecord.fields?.actorUid ?? "") ||
            audit.fields.actorUid !== teachingRecord.fields.actorUid ||
            !(audit.fields.occurredAt instanceof Date) ||
            Object.keys(audit.fields).sort().join() !== "action,actorUid,occurredAt,targetId" ||
            Object.keys(teachingRecord.fields).sort().join() !== expected ||
            !(schedule ? teachingRecord.fields.status === "scheduled" : ["present", "absent", "excused"].includes(teachingRecord.fields.status))) {
          throw new Error("firestore_teaching_commit_invalid");
        }
      }
      const decision = writes.some(write => write?.collection === "learningAuditLogs" &&
        ["registration.decision", "registration.duplicate_review"].includes(write.fields?.action));
      if (decision) {
        const update = writes.find(write => write?.collection === "learningEnrollments");
        const audit = writes.find(write => write?.collection === "learningAuditLogs");
        const duplicate = audit?.fields?.action === "registration.duplicate_review";
        const auditFields = duplicate
          ? "action,actorUid,assignmentId,duplicateOf,occurredAt,outcome,targetId"
          : "action,actorUid,assignmentId,occurredAt,outcome,targetId";
        if (!transaction || writes.length !== 2 || update?.operation !== "update" || audit?.operation !== "create" ||
            audit.id !== "decision-" + update.id || audit.fields?.targetId !== update.id ||
            !["registration.decision", "registration.duplicate_review"].includes(audit.fields.action) ||
            !["active", "rejected"].includes(update.fields?.status) ||
            (duplicate && (update.fields.status !== "rejected" || audit.fields.duplicateOf === update.id ||
              !/^[A-Za-z0-9_-]{1,112}$/.test(audit.fields.duplicateOf ?? ""))) ||
            Object.keys(update.fields).join() !== "status" || update.fields.status !== audit.fields.outcome ||
            !/^[A-Za-z0-9_-]{1,128}$/.test(audit.fields.actorUid ?? "") ||
            !/^[A-Za-z0-9_-]{1,128}$/.test(audit.fields.assignmentId ?? "") ||
            !(audit.fields.occurredAt instanceof Date) ||
            Object.keys(audit.fields).sort().join() !== auditFields) {
          throw new Error("firestore_admission_commit_invalid");
        }
      }
      if (transaction && !registration && !teachingRecord && !consent) throw new Error("firestore_transaction_target_invalid");
      const intake = registration && writes.some(write => write?.collection === "learningBeneficiaries" ||
        write?.collection === "learningBeneficiaryPrivate");
      const allowed = consent ? [consent.collection, "learningAuditLogs"]
        : teachingRecord ? [teachingRecord.collection, "syncReceipts", "learningAuditLogs"]
        : decision ? ["learningEnrollments", "learningAuditLogs"] : registration
        ? ["learningEnrollments", "learningRegistrationReceipts", "learningAuditLogs",
          ...(intake ? ["learningBeneficiaries", "learningBeneficiaryPrivate"] : [])]
        : ["learningStaffAssignments", "learningAssignmentReceipts", "learningAuditLogs"];
      if (registration && !decision && (writes.length !== allowed.length ||
          allowed.some(collection => !writes.some(write => write?.collection === collection)) ||
          writes.some(write => write?.operation !== "create"))) {
        throw new Error("firestore_registration_commit_invalid");
      }
      if (intake) {
        const byCollection = Object.fromEntries(writes.map(item => [item.collection, item]));
        const publicRecord = byCollection.learningBeneficiaries;
        const privateRecord = byCollection.learningBeneficiaryPrivate;
        const enrollment = byCollection.learningEnrollments;
        const receipt = byCollection.learningRegistrationReceipts;
        const audit = byCollection.learningAuditLogs;
        const hasOnly = (entry, fields) => entry.fields && Object.keys(entry.fields).every(key => fields.includes(key));
        if (!transaction || publicRecord.id !== privateRecord.id || enrollment.fields?.beneficiaryId !== publicRecord.id ||
            privateRecord.fields?.beneficiaryId !== publicRecord.id || receipt.fields?.enrollmentId !== enrollment.id ||
            audit.fields?.targetId !== enrollment.id || audit.fields?.action !== "registration.submit" ||
            !/^[A-Za-z0-9_-]{1,128}$/.test(audit.fields.actorUid ?? "") ||
            !(audit.fields.occurredAt instanceof Date) ||
            !/^[a-f0-9]{64}$/.test(receipt.fields?.fingerprint ?? "") ||
            enrollment.fields?.status !== "pending" || !validateLearningEnrollment(enrollment.fields).ok ||
            publicRecord.fields?.status !== "active" || privateRecord.fields?.status !== "active" ||
            !hasOnly(publicRecord, ["status"]) ||
            !hasOnly(privateRecord, ["status", "beneficiaryId", "displayName", "email", "consentProofId", "consentProofRevision"]) ||
            !hasOnly(enrollment, ["beneficiaryId", "programId", "structureId", "periodId", "siteId", "groupId", "status"]) ||
            !hasOnly(receipt, ["enrollmentId", "fingerprint"]) ||
            !hasOnly(audit, ["action", "targetId", "occurredAt", "actorUid"]) ||
            typeof privateRecord.fields.displayName !== "string" || !privateRecord.fields.displayName.trim() ||
            privateRecord.fields.displayName.length > 120 ||
            (privateRecord.fields.email !== undefined && (typeof privateRecord.fields.email !== "string" ||
              privateRecord.fields.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(privateRecord.fields.email))) ||
            !/^[A-Za-z0-9_-]{1,128}$/.test(privateRecord.fields.consentProofId ?? "") ||
            !Number.isSafeInteger(privateRecord.fields.consentProofRevision) || privateRecord.fields.consentProofRevision < 1) {
          throw new Error("firestore_intake_commit_invalid");
        }
      }
      const targets = new Set();
      const normalized = writes.map((write) => {
        if (!write || !["create", "update"].includes(write.operation) ||
            !allowed.includes(write.collection)) {
          throw new Error("firestore_commit_target_invalid");
        }
        if (write.collection === "learningAuditLogs" && write.operation !== "create") {
          throw new Error("firestore_audit_append_only");
        }
        if (APPEND_ONLY_COLLECTIONS.has(write.collection) && write.operation !== "create") {
          throw new Error("firestore_receipt_append_only");
        }
        if (write.operation === "update" && write.collection !== "learningStaffAssignments" &&
            !(decision && write.collection === "learningEnrollments")) {
          throw new Error("firestore_commit_update_target_invalid");
        }
        assertDocumentTarget(write.collection, write.id,
          write.operation === "create" ? WRITABLE_COLLECTIONS : UPDATABLE_COLLECTIONS);
        const target = write.collection + "/" + write.id;
        if (targets.has(target)) throw new Error("firestore_commit_duplicate_target");
        targets.add(target);
        const precondition = write.precondition;
        if (!precondition || typeof precondition !== "object" || Array.isArray(precondition) ||
            Object.keys(precondition).length !== 1) {
          throw new Error("firestore_commit_precondition_invalid");
        }
        const currentDocument = write.operation === "create" && precondition.exists === false
          ? { exists: false }
          : write.operation === "update" && typeof precondition.updateTime === "string" &&
            precondition.updateTime.length > 0
            ? { updateTime: precondition.updateTime }
            : null;
        if (!currentDocument) throw new Error("firestore_commit_precondition_invalid");
        const fields = encodeFields(write.fields);
        const name = "projects/wat-connect-staging/databases/(default)/documents/" +
          write.collection + "/" + write.id;
        return {
          update: { name, fields },
          updateMask: { fieldPaths: Object.keys(fields) },
          currentDocument,
        };
      });
      const response = await authorizedRequest(
        operationsUrl + "commit",
        { method: "POST", body: JSON.stringify({ writes: normalized, ...(transaction ? { transaction } : {}) }) },
      );
      return parseResponse(response);
    },
  });
  return client;
}

