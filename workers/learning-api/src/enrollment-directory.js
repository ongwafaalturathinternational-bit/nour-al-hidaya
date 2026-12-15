import { authorizeLearningGroup } from "./learning-authorization.js";

const statuses = new Set(["pending", "active", "paused", "completed", "withdrawn", "rejected"]);
const dimensions = ["groupId", "programId", "structureId", "siteId", "periodId"];
const pageSize = 40;

export async function listLearningGroupEnrollments(request, config, groupId, options) {
  const query = new URL(request.url).searchParams;
  const cursor = query.get("after");
  if (query.size > 1 || (query.size && !/^[A-Za-z0-9_-]{1,128}$/.test(cursor ?? ""))) {
    return { ok: false, status: 400, error: "directory_cursor_invalid" };
  }

  const auth = await authorizeLearningGroup(request, config, "learning.enrollments.read", groupId, options);
  if (!auth.ok) return auth;
  try {
    const records = await options.firestore.listGroupEnrollments(groupId, cursor, pageSize + 1);
    const page = records.slice(0, pageSize);
    const enrollments = page.flatMap(({ id, fields }) => {
      const status = fields?.status?.stringValue;
      const sameGroup = dimensions.every(key => {
        const expected = auth.resource[key];
        return expected === undefined || expected === null
          ? fields?.[key] === undefined || fields[key]?.nullValue === null
          : fields?.[key]?.stringValue === expected;
      });
      return sameGroup && statuses.has(status) ? [{ enrollmentId: id, status }] : [];
    });
    return { ok: true, enrollments, after: records.length > pageSize ? page.at(-1).id : null };
  } catch {
    return { ok: false, status: 503, error: "directory_unavailable" };
  }
}
