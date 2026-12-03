import { readRegistrationRequest as readJsonObject } from "../../learning-api/src/registration-request.js";

const path = "/api/field/assisted-attendance";
const bodyKeys = new Set(["activityId", "enrollmentId", "status", "expectedRevision", "operationId"]);
const localHost = /^(127\.0\.0\.1|localhost|\[::1\]):\d+$/;
const statusByReason = { permission_denied: 403, invalid_attendance: 400,
  attendance_unavailable: 409, revision_conflict: 409, operation_conflict: 409 };

export function createAssistedAttendanceHandler({ authenticate, saveAttendance }) {
  return async (request, env) => {
    const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
    const send = (status, data) => Response.json(data, { status, headers });
    const url = new URL(request.url);
    if (url.pathname !== path) return send(404, { reason: "not_found" });
    if (env?.WAT_ENV !== "staging" || env.FIREBASE_PROJECT_ID !== "wat-connect-staging" ||
        !localHost.test(process.env.FIRESTORE_EMULATOR_HOST ?? "")) return send(503, { reason: "attendance_unavailable" });
    if (request.method !== "POST") {
      return new Response(null, { status: 405, headers: { ...headers, Allow: "POST" } });
    }
    if (url.search) return send(400, { reason: "invalid_attendance" });
    try {
      const principal = await authenticate(request);
      if (typeof principal?.uid !== "string" || !principal.uid) return send(401, { reason: "authentication_required" });
      const body = await readJsonObject(request, 2048);
      if (!body.ok) return send(body.status, { reason: "invalid_attendance" });
      if (Object.keys(body.data).some(key => !bodyKeys.has(key))) return send(400, { reason: "invalid_attendance" });
      const result = await saveAttendance({ ...body.data, actorUid: principal.uid });
      if (!result.ok) {
        const reason = Object.hasOwn(statusByReason, result.reason) ? result.reason : "attendance_unavailable";
        return send(statusByReason[reason], { reason });
      }
      const { reference, status, revision, replayed } = result;
      return send(200, { reference, status, revision, replayed });
    } catch {
      return send(503, { reason: "attendance_unavailable" });
    }
  };
}
