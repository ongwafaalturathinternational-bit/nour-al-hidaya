import assert from "node:assert/strict";
import test from "node:test";
import { recordLearningAttendance, scheduleLearningSession } from "../workers/learning-api/src/teaching-service.js";

const config = { environment: "staging", firebaseProjectId: "wat-connect-staging" };
const request = new Request("https://example.invalid");
const date = "2026-12-15";
const operationId = "6cfa838d-f1ed-411e-ac3e-88b3c10daa11";
const attendanceOperation = "55777408-1d95-44cf-8bdc-b2f0685764a6";
const group = { programId: "program-a", structureId: "structure-a", siteId: null, periodId: "period-a" };

function encode(value) {
  if (value === null) return { nullValue: null };
  if (typeof value === "string") return { stringValue: value };
  if (typeof value === "boolean") return { booleanValue: value };
  if (value instanceof Date) return { timestampValue: value.toISOString() };
  if (Array.isArray(value)) return { arrayValue: { values: value.map(encode) } };
  return { mapValue: { fields: Object.fromEntries(Object.entries(value).map(([k, v]) => [k, encode(v)])) } };
}

async function fixture() {
  const permissions = ["learning.sessions.manage", "learning.attendance.manage"];
  const records = new Map(Object.entries({
    "programs/program-a": { name: "Programme fictif", status: "active" },
    "learningStructures/structure-a": { name: "Site fictif", status: "active", type: "center" },
    "learningGroups/group-a": { ...group, name: "Groupe fictif", status: "active" },
    "learningEnrollments/enrollment-a": { ...group, beneficiaryId: "learner-fictitious", groupId: "group-a", status: "active" },
    "learningStaffAssignments/teacher-a": { active: true, assignments: [{
      assignmentId: "mission-a", active: true, programIds: ["program-a"], structureIds: ["structure-a"], groupIds: ["group-a"],
      validFrom: null, validUntil: null, scopeGrants: permissions,
    }] },
  }));
  const writes = [];
  const db = {
    runRegistrationTransaction(run) { return run(this); },
    async getDocument(collection, id) {
      const record = records.get(collection + "/" + id);
      if (!record) throw Error("firestore_document_not_found");
      return { fields: encode(record).mapValue.fields };
    },
    async commitDocuments(batch) {
      for (const item of batch) {
        if (records.has(item.collection + "/" + item.id)) throw Error("firestore_document_conflict");
      }
      writes.push(batch);
      for (const item of batch) records.set(item.collection + "/" + item.id, item.fields);
    },
  };
  return {
    records, writes,
    options: {
      firestore: db, now: new Date(date + "T10:00:00Z"),
      registrationKey: await crypto.subtle.importKey("raw", new Uint8Array(32), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]),
      authorizeStaff: async (_request, _config, scope) => permissions.includes(scope)
        ? { ok: true, principal: { uid: "teacher-a" } } : { ok: false, status: 403 },
    },
  };
}

test("an assigned teacher schedules a class and records an admitted learner's attendance once", async () => {
  const { options, writes } = await fixture();
  const schedule = { groupId: "group-a", operationId, sessionDate: date, lesson: "Lecture fictive" };
  const session = await scheduleLearningSession(request, config, schedule, options);
  assert.equal(session.ok, true);
  assert.equal((await scheduleLearningSession(request, config, schedule, options)).replayed, true);
  const input = { enrollmentId: "enrollment-a", operationId: attendanceOperation, status: "present" };
  assert.equal((await recordLearningAttendance(request, config, session.id, input, options)).ok, true);
  assert.equal((await recordLearningAttendance(request, config, session.id, input, options)).replayed, true);
  assert.equal((await recordLearningAttendance(request, config, session.id, { ...input, status: "absent" }, options)).status, 409);
  assert.equal(writes.length, 2);
  assert.deepEqual(writes[1].map(w => w.collection), ["learningAttendance", "syncReceipts", "learningAuditLogs"]);
  assert.doesNotMatch(JSON.stringify(writes[1]), /learner-fictitious|Lecture fictive/);
});

test("attendance refuses a future session, a different group and a pending enrolment", async () => {
  const { options, records, writes } = await fixture();
  records.set("learningSessions/session-a", { ...group, groupId: "group-a", sessionDate: "2026-12-16", status: "scheduled" });
  const mark = () => recordLearningAttendance(request, config, "session-a", {
    enrollmentId: "enrollment-a", operationId: attendanceOperation, status: "present",
  }, options);
  assert.equal((await mark()).status, 409);
  records.set("learningSessions/session-a", { ...group, groupId: "another-group", sessionDate: date, status: "scheduled" });
  assert.equal((await mark()).status, 403);
  records.get("learningEnrollments/enrollment-a").status = "pending";
  assert.equal((await mark()).status, 404);
  assert.equal(writes.length, 0);
});
