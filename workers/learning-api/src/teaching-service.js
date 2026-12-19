import { validFinanceDate } from "../../finance-api/src/register-validation.mjs";
import { authorizeLearningEnrollment, authorizeLearningGroup, recipeAgent, recipeEnrollmentId } from "./learning-authorization.js";
import { isRegistrationOperationId, registrationOperation } from "./registration-idempotency.js";

const id = value => typeof value === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(value);
const hash = /^[a-f0-9]{64}$/;
const outcomes = new Set(["present", "absent", "excused"]);
const fail = (status, error) => ({ ok: false, status, error });
const create = (collection, id, fields) => ({ operation: "create", collection, id, fields, precondition: { exists: false } });

async function read(firestore, collection, id) {
  try {
    return (await firestore.getDocument(collection, id))?.fields;
  } catch (error) {
    if (error?.message === "firestore_document_not_found") return null;
    throw error;
  }
}

async function mutate(config, options, run) {
  if (config?.environment !== "staging" || config.firebaseProjectId !== "wat-connect-staging" ||
      !options?.registrationKey || typeof options.firestore?.runRegistrationTransaction !== "function") {
    return fail(503, "teaching_unavailable");
  }
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return await options.firestore.runRegistrationTransaction(run);
    } catch (error) {
      if (error?.message !== "firestore_document_conflict") return fail(503, "teaching_unavailable");
    }
  }
  return fail(409, "teaching_conflict");
}

async function persist(firestore, { key, operationId, action, actor, collection, payload, targetId, now }) {
  const identity = await registrationOperation({ namespace: action + ":" + actor, operationId, key, payload });
  const receipt = await read(firestore, "syncReceipts", identity.receiptId);
  if (receipt) {
    const recordedId = receipt.targetId?.stringValue;
    if (receipt.fingerprint?.stringValue !== identity.fingerprint || !hash.test(recordedId ?? "") ||
        (targetId && recordedId !== targetId)) return fail(409, "teaching_operation_conflict");
    if (!await read(firestore, collection, recordedId)) return fail(503, "teaching_unavailable");
    return { ok: true, id: recordedId, replayed: true };
  }
  if (targetId && await read(firestore, collection, targetId)) return fail(409, "attendance_already_recorded");

  const entityId = targetId ?? identity.receiptId;
  await firestore.commitDocuments([
    create(collection, entityId, { ...payload, actorUid: actor, occurredAt: now }),
    create("syncReceipts", identity.receiptId, { targetId: entityId, fingerprint: identity.fingerprint }),
    create("learningAuditLogs", "teaching-" + identity.receiptId, {
      action, actorUid: actor, targetId: entityId, occurredAt: now,
    }),
  ]);
  return { ok: true, id: entityId, replayed: false };
}

export async function scheduleLearningSession(request, config, input, options) {
  if (!input || Object.keys(input).sort().join() !== "groupId,lesson,operationId,sessionDate" ||
      !id(input.groupId) || !isRegistrationOperationId(input.operationId) || !validFinanceDate(input.sessionDate) ||
      typeof input.lesson !== "string" || !input.lesson.trim() || input.lesson.length > 120) {
    return fail(400, "session_input_invalid");
  }
  if (options?.recipeWrite && !/^RECETTE NOUR [A-Za-z0-9 -]{1,60}$/.test(input.lesson.trim())) return fail(400,"recipe_lesson_invalid");
  return mutate(config, options, async firestore => {
    const authorized = await authorizeLearningGroup(request, config, "learning.sessions.manage", input.groupId, { ...options, firestore });
    if (!authorized.ok) return authorized;
    const { groupId, programId, structureId, siteId = null, periodId } = authorized.resource;
    if (!periodId) return fail(409, "session_group_period_required");
    return persist(firestore, {
      collection: "learningSessions", action: "session.schedule", actor: authorized.principal.uid,
      key: options.registrationKey, operationId: input.operationId, now: options.now ?? new Date(),
      payload: { groupId, programId, structureId, siteId, periodId, lesson: input.lesson.trim(),
        sessionDate: input.sessionDate, status: "scheduled" },
    });
  });
}

export async function recordLearningAttendance(request, config, sessionId, input, options) {
  if (!id(sessionId) || !input || Object.keys(input).sort().join() !== "enrollmentId,operationId,status" ||
      !id(input.enrollmentId) || !isRegistrationOperationId(input.operationId) || !outcomes.has(input.status)) {
    return fail(400, "attendance_input_invalid");
  }
  return mutate(config, options, async firestore => {
    const authorized = await authorizeLearningEnrollment(
      request, config, "learning.attendance.manage", input.enrollmentId, { ...options, firestore },
    );
    if (!authorized.ok) return authorized;
    const session = await read(firestore, "learningSessions", sessionId);
    if (!session) return fail(404, "session_unavailable");
    if (options.recipeWrite && (session.actorUid?.stringValue !== recipeAgent || !/^RECETTE NOUR [A-Za-z0-9 -]{1,60}$/.test(session.lesson?.stringValue ?? ""))) return fail(403,"recipe_session_denied");
    const status = session.status?.stringValue;
    const date = session.sessionDate?.stringValue;
    const now = options.now ?? new Date();
    const today = new Date(now.getTime() + 3600000).toISOString().slice(0, 10);
    if (status !== "scheduled" || !validFinanceDate(date) || date > today) return fail(409, "session_attendance_unavailable");

    const { groupId, programId, structureId, siteId = null, periodId } = authorized.resource;
    if (!groupId || ["groupId", "programId", "structureId", "periodId"].some(
      field => session[field]?.stringValue !== authorized.resource[field],
    ) || (siteId === null ? session.siteId?.nullValue !== null : session.siteId?.stringValue !== siteId)) {
      return fail(403, "attendance_session_perimeter_denied");
    }
    const identity = JSON.stringify([sessionId, input.enrollmentId]);
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(identity)));
    const targetId = Array.from(digest, byte => byte.toString(16).padStart(2, "0")).join("");
    return persist(firestore, {
      collection: "learningAttendance", action: "attendance.record", actor: authorized.principal.uid, targetId,
      key: options.registrationKey, operationId: input.operationId, now,
      payload: { sessionId, enrollmentId: input.enrollmentId, groupId, programId, structureId, siteId, periodId,
        status: input.status, sessionDate: date },
    });
  });
}

/** Read only the admitted synthetic learner's attendance, with the existing recipe grant. */
export async function listLearningAttendance(request, config, enrollmentId, options) {
  if (config?.environment !== "staging" || config.firebaseProjectId !== "wat-connect-staging" ||
      options?.recipeWrite !== true) return fail(503, "teaching_unavailable");
  const query = new URL(request.url).searchParams;
  const cursor = query.get("after");
  if (!id(enrollmentId) || query.size > 1 || (query.size && !hash.test(cursor ?? ""))) return fail(400, "attendance_cursor_invalid");
  const authorized = await authorizeLearningEnrollment(request, config, "learning.attendance.manage", enrollmentId, options);
  if (!authorized.ok) return authorized;
  try {
    const rows = await options.firestore.listEnrollmentAttendance(enrollmentId, cursor, 41);
    if (!Array.isArray(rows) || rows.length > 41) return fail(503,"teaching_unavailable");
    const page = rows.slice(0,40);
    const records = [];
    for (const {id:recordId,fields:f} of page) {
      if (!hash.test(recordId ?? "") || f?.enrollmentId?.stringValue !== enrollmentId ||
          f.actorUid?.stringValue !== recipeAgent ||
          !["groupId","programId","structureId","periodId"].every(k=>f[k]?.stringValue === authorized.resource[k]) ||
          f.siteId?.nullValue !== null || !hash.test(f.sessionId?.stringValue ?? "") ||
          !validFinanceDate(f.sessionDate?.stringValue) || !outcomes.has(f.status?.stringValue)) return fail(503,"teaching_unavailable");
      records.push({sessionId:f.sessionId.stringValue,sessionDate:f.sessionDate.stringValue,status:f.status.stringValue});
    }
    return {ok:true,records,after:rows.length>40?page.at(-1).id:null};
  } catch { return fail(503,"teaching_unavailable"); }
}


/** Bounded, staging-only group session register. No write identity or private beneficiary data. */
export async function listLearningSessions(request, config, groupId, options) {
  if (config?.environment !== "staging" || config.firebaseProjectId !== "wat-connect-staging" ||
      options?.recipeWrite !== true) return fail(503, "teaching_unavailable");
  const query = new URL(request.url).searchParams;
  const cursor = query.get("after");
  if (!id(groupId) || query.size > 1 || (query.size && !hash.test(cursor ?? ""))) return fail(400, "session_cursor_invalid");
  const authorized = await authorizeLearningGroup(request, config, "learning.sessions.manage", groupId, options);
  if (!authorized.ok) return authorized;
  try {
    const rows = await options.firestore.listGroupSessions(groupId, cursor, 41);
    if (!Array.isArray(rows) || rows.length > 41) return fail(503, "teaching_unavailable");
    const records = [];
    const seen = new Set();
    for (const { id: sessionId, fields: f } of rows) {
      const lesson = f?.lesson?.stringValue, date = f?.sessionDate?.stringValue;
      if (!hash.test(sessionId ?? "") || seen.has(sessionId) ||
          f?.actorUid?.stringValue !== recipeAgent || f?.status?.stringValue !== "scheduled" ||
          !["groupId","programId","structureId","periodId"].every(k => f?.[k]?.stringValue === authorized.resource[k]) ||
          f.siteId?.nullValue !== null || typeof lesson !== "string" ||
          !/^RECETTE NOUR [A-Za-z0-9 -]{1,60}$/.test(lesson) || !validFinanceDate(date)) return fail(503, "teaching_unavailable");
      seen.add(sessionId);
      records.push({ sessionId, lesson, sessionDate: date, status: "scheduled" });
    }
    // The recipe exposes only its already authorized active synthetic learner.
    // A separate attendance authorization is required to populate the selector.
    // No public/private beneficiary record, name, email or other identity is fetched.
    const learner = await authorizeLearningEnrollment(request, config, "learning.attendance.manage", recipeEnrollmentId, options);
    const attendanceLearners = learner.ok && learner.resource.enrollmentId === recipeEnrollmentId &&
      ["groupId","programId","structureId","periodId"].every(k => learner.resource[k] === authorized.resource[k]) &&
      (learner.resource.siteId ?? null) === (authorized.resource.siteId ?? null)
      ? [{ enrollmentId: recipeEnrollmentId, status: "active" }] : [];
    const page = records.slice(0,40);
    return { ok:true, records:page, after:records.length>40?page.at(-1).sessionId:null, attendanceLearners };
  } catch { return fail(503, "teaching_unavailable"); }
}
