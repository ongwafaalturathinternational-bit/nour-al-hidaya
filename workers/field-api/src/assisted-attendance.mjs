import { isRegistrationOperationId, registrationOperation } from "../../learning-api/src/registration-idempotency.js";

const localHost = /^(127\.0\.0\.1|localhost|\[::1\]):\d+$/;
const identifier = value => typeof value === "string" && /^[A-Za-z0-9_-]{1,100}$/.test(value);
const attendanceStatuses = new Set(["present", "absent", "excuse"]);
const refuse = reason => ({ ok: false, reason });

async function participantReference(key, activityId, beneficiaryId) {
  const scope = new TextEncoder().encode(JSON.stringify(["field-assisted-attendance-v1", activityId, beneficiaryId]));
  const bytes = new Uint8Array(await crypto.subtle.sign("HMAC", key, scope));
  return "assisted-" + Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
}

export function createAssistedAttendanceRecipe({ app, getFirestore, authorize, serverTimestamp, receiptKey }) {
  if (app?.options?.projectId !== "wat-connect-staging" || !localHost.test(process.env.FIRESTORE_EMULATOR_HOST ?? "")) {
    throw new Error("Présence assistée réservée à l’émulateur local staging.");
  }
  if (typeof authorize !== "function" || typeof serverTimestamp !== "function" || !receiptKey) {
    throw new TypeError("Autorisation, horodatage et clé de recette requis.");
  }
  const db = getFirestore(app);
  return async ({ actorUid, activityId, enrollmentId, status, expectedRevision, operationId } = {}) => {
    if (![actorUid, activityId, enrollmentId].every(identifier) || !attendanceStatuses.has(status) ||
        !Number.isSafeInteger(expectedRevision) || expectedRevision < 0 || expectedRevision >= Number.MAX_SAFE_INTEGER ||
        !isRegistrationOperationId(operationId)) return refuse("invalid_attendance");
    const identity = await registrationOperation({ namespace: "field-assisted-attendance:" + actorUid,
      operationId, key: receiptKey, payload: { activityId, enrollmentId, status, expectedRevision } });
    return db.runTransaction(async transaction => {
      const read = path => transaction.get(db.doc(path)).then(snapshot => snapshot.exists ? snapshot.data() : null);
      const [activity, enrollment] = await Promise.all([read("activities/" + activityId), read("learningEnrollments/" + enrollmentId)]);
      if (!identifier(activity?.projectId) || !["planifiee", "realisee"].includes(activity.status) ||
          enrollment?.status !== "active" || !identifier(enrollment.beneficiaryId) || !identifier(enrollment.programId)) {
        return refuse("attendance_unavailable");
      }
      const [project, beneficiary] = await Promise.all([
        read("projects/" + activity.projectId), read("learningBeneficiaries/" + enrollment.beneficiaryId)
      ]);
      if (project?.programId !== enrollment.programId || beneficiary?.status !== "active" ||
          await authorize({ actorUid, activityId, enrollmentId, enrollment, projectId: activity.projectId, read }) !== true) {
        return refuse("permission_denied");
      }
      const reference = await participantReference(receiptKey, activityId, enrollment.beneficiaryId);
      const recordPath = "attendance/" + reference;
      const controlPath = "fieldAssistedAttendanceControls/" + reference;
      const receiptPath = "fieldAssistedAttendanceReceipts/" + identity.receiptId;
      const [record, control, receipt] = await Promise.all([read(recordPath), read(controlPath), read(receiptPath)]);
      if (receipt && receipt.fingerprint !== identity.fingerprint) return refuse("operation_conflict");
      if (Boolean(record) !== Boolean(control) || (record && (
        record.activityId !== activityId || record.participantRef !== reference ||
        record.participantType !== "beneficiaire" || !attendanceStatuses.has(record.status) ||
        control.status !== record.status || !Number.isSafeInteger(control.revision) || control.revision < 1
      ))) return refuse("attendance_unavailable");
      if (receipt) {
        if (!record || receipt.reference !== reference || !Number.isSafeInteger(receipt.revision) ||
            receipt.revision > control.revision || receipt.status !== status) return refuse("attendance_unavailable");
        return { ok: true, reference, status, revision: receipt.revision, replayed: true };
      }
      if ((control?.revision ?? 0) !== expectedRevision) return refuse("revision_conflict");
      const revision = expectedRevision + 1;
      const at = serverTimestamp();
      if (record) transaction.update(db.doc(recordPath), { status, updatedAt: at, updatedBy: actorUid });
      else transaction.create(db.doc(recordPath), { activityId, participantRef: reference, participantLabel: "Bénéficiaire",
        participantType: "beneficiaire", status, recordedAt: at, recordedBy: actorUid, updatedAt: at, updatedBy: actorUid });
      transaction.set(db.doc(controlPath), { status, revision });
      transaction.create(db.doc(receiptPath), { fingerprint: identity.fingerprint, reference, status, revision, at });
      return { ok: true, reference, status, revision, replayed: false };
    });
  };
}
