import { authorizeLearningEnrollmentDecision } from "./learning-authorization.js";

const outcomes = new Map([["admit", "active"], ["reject", "rejected"]]);
const error = (status, code) => ({ ok: false, status, error: code });

async function readOptional(firestore, collection, id) {
  try {
    return await firestore.getDocument(collection, id);
  } catch (err) {
    if (err?.message === "firestore_document_not_found") return null;
    throw err;
  }
}

export async function decideLearningAdmission(request, config, enrollmentId, input, options) {
  if (config?.environment !== "staging" || config.firebaseProjectId !== "wat-connect-staging" ||
      typeof options?.firestore?.runRegistrationTransaction !== "function") {
    return error(503, "admission_unavailable");
  }
  if (typeof enrollmentId !== "string" || !/^[A-Za-z0-9_-]{1,112}$/.test(enrollmentId) ||
      !input || Object.keys(input).length !== 1 || !outcomes.has(input.decision)) {
    return error(400, "admission_input_invalid");
  }

  const outcome = outcomes.get(input.decision);
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return await options.firestore.runRegistrationTransaction(async firestore => {
        const auth = await authorizeLearningEnrollmentDecision(request, config, enrollmentId, { ...options, firestore });
        if (!auth.ok) return auth;
        const current = auth.resource.status;
        const reviewer = auth.principal.uid;
        const eventId = "decision-" + enrollmentId;

        if (current !== "pending") {
          const event = (await readOptional(firestore, "learningAuditLogs", eventId))?.fields;
          if (current === outcome && event?.actorUid?.stringValue === reviewer &&
              event.action?.stringValue === "registration.decision" && event.targetId?.stringValue === enrollmentId &&
              event.outcome?.stringValue === outcome) {
            return { ok: true, enrollmentId, status: outcome, replayed: true };
          }
          return error(409, "admission_already_decided");
        }

        const enrollment = await readOptional(firestore, "learningEnrollments", enrollmentId);
        const source = (await readOptional(firestore, "learningAuditLogs", "submission-" + enrollmentId))?.fields;
        const submitter = source?.actorUid?.stringValue;
        if (!/^[A-Za-z0-9_-]{1,128}$/.test(submitter ?? "") || source.action?.stringValue !== "registration.submit" ||
            source.targetId?.stringValue !== enrollmentId || !enrollment?.updateTime) {
          return error(409, "admission_submission_unverified");
        }
        if (reviewer === submitter) return error(403, "admission_independent_reviewer_required");
        await firestore.commitDocuments([
          { operation: "update", collection: "learningEnrollments", id: enrollmentId,
            fields: { status: outcome }, precondition: { updateTime: enrollment.updateTime } },
          { operation: "create", collection: "learningAuditLogs", id: eventId,
            fields: {
              action: "registration.decision", targetId: enrollmentId, actorUid: reviewer,
              assignmentId: auth.assignmentId, outcome, occurredAt: options.now ?? new Date(),
            },
            precondition: { exists: false } },
        ]);
        return { ok: true, enrollmentId, status: outcome, replayed: false };
      });
    } catch (err) {
      if (err?.message !== "firestore_document_conflict") return error(503, "admission_unavailable");
    }
  }
  return error(409, "admission_transaction_conflict");
}
