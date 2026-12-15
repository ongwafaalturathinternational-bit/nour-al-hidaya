import test from "node:test";
import assert from "node:assert/strict";
import { createLearningWorker } from "../workers/learning-api/src/index.js";
import {
  resolveLearningBeneficiary, resolveLearningBeneficiaryPrivate, resolveLearningProfile,
} from "../workers/learning-api/src/learning-resource-resolver.js";
import {
  authorizeLearningBeneficiary, authorizeLearningBeneficiaryPrivate, authorizeLearningProfile, authorizeLearningEnrollmentReview,
} from "../workers/learning-api/src/learning-authorization.js";

const encode = (value) => {
  if (value === null) return { nullValue: null };
  if (typeof value === "string") return { stringValue: value };
  if (typeof value === "boolean") return { booleanValue: value };
  if (Array.isArray(value)) return { arrayValue: { values: value.map(encode) } };
  return { mapValue: { fields: Object.fromEntries(Object.entries(value).map(([k, v]) => [k, encode(v)])) } };
};
const doc = (value) => ({ fields: Object.fromEntries(Object.entries(value).map(([k, v]) => [k, encode(v)])) });
const records = {
  "learningBeneficiaries/beneficiary-a": { status: "active" },
  "learningBeneficiaryPrivate/beneficiary-a": { beneficiaryId: "beneficiary-a", status: "active", phone: "private" },
  "learningProfiles/beneficiary-a": { beneficiaryId: "beneficiary-a", status: "active" },
  "learningEnrollments/enrollment-a": {
    beneficiaryId: "beneficiary-a", programId: "program-a", structureId: "structure-a",
    siteId: "site-a", groupId: "group-a", periodId: "period-a", status: "active",
  },
  "learningGroups/group-a": {
    name: "Groupe A", status: "active", programId: "program-a",
    structureId: "structure-a", siteId: "site-a",
  },
  "learningStructures/structure-a": { name: "Mosquée A", type: "mosque", status: "active" },
  "learningSites/site-a": { name: "Site A", status: "active", structureIds: ["structure-a"] },
  "programs/program-a": { name: "Nour Al-Hidaya", status: "active" },
};
function firestore(overrides = {}) {
  const calls = [];
  return {
    calls,
    getDocument: async (collection, id) => {
      calls.push(collection + "/" + id);
      const value = overrides[collection + "/" + id] ?? records[collection + "/" + id];
      return value ? doc(value) : null;
    },
  };
}
const request = new Request("https://example.test", { headers: { authorization: "Bearer token-token-token-123456" } });
const baseAssignment = {
  assignmentId: "assignment-a", active: true,
  scopeGrants: ["learning.beneficiaries.read", "learning.beneficiaries.private.read"],
  structureIds: ["structure-a"], siteIds: ["site-a"], groupIds: ["group-a"], programIds: ["program-a"],
  validFrom: "2026-01-01T00:00:00Z", validUntil: null,
};
function authDeps(scope, overrides = {}) {
  const db = firestore(overrides.records);
  return {
    ...overrides,
    firestore: db,
    authorizeStaff: async () => ({ ok: true, principal: { uid: "staff-a", role: "formateur", scopes: [scope] } }),
    resolveBeneficiary: overrides.resolveBeneficiary,
    resolveBeneficiaryPrivate: overrides.resolveBeneficiaryPrivate,
    now: new Date("2026-11-22T12:00:00Z"),
  };
}

test("resolves beneficiary only when active enrollment links the same beneficiary", async () => {
  const db = firestore();
  const result = await resolveLearningBeneficiary(db, "beneficiary-a", "enrollment-a");
  assert.equal(result.beneficiaryId, "beneficiary-a");
  assert.equal(result.structureId, "structure-a");
  assert.equal("phone" in result, false);
  await assert.rejects(
    () => resolveLearningBeneficiary(firestore({
      "learningEnrollments/enrollment-a": { ...records["learningEnrollments/enrollment-a"], beneficiaryId: "beneficiary-b" },
    }), "beneficiary-a", "enrollment-a"),
    /beneficiary_enrollment_mismatch/,
  );
});

test("rejects missing, inactive and malformed beneficiary records", async () => {
  await assert.rejects(() => resolveLearningBeneficiary(firestore({
    "learningBeneficiaries/beneficiary-a": { status: "inactive" },
  }), "beneficiary-a", "enrollment-a"));
  await assert.rejects(() => resolveLearningBeneficiary(firestore({
    "learningBeneficiaries/beneficiary-a": { status: "invalid" },
  }), "beneficiary-a", "enrollment-a"));
  await assert.rejects(() => resolveLearningBeneficiary(firestore(), "../bad", "enrollment-a"));
});

test("private resolver requires a matching active private record", async () => {
  const result = await resolveLearningBeneficiaryPrivate(firestore(), "beneficiary-a", "enrollment-a");
  assert.equal(result.privateRecordId, "beneficiary-a");
  assert.equal("phone" in result, false);
  await assert.rejects(() => resolveLearningBeneficiaryPrivate(firestore({
    "learningBeneficiaryPrivate/beneficiary-a": { beneficiaryId: "beneficiary-b", status: "active" },
  }), "beneficiary-a", "enrollment-a"));
  await assert.rejects(() => resolveLearningBeneficiaryPrivate(firestore({
    "learningBeneficiaryPrivate/beneficiary-a": { beneficiaryId: "beneficiary-a", status: "inactive" },
  }), "beneficiary-a", "enrollment-a"));
});

test("authorizes dossier access only with matching enrollment perimeter and explicit scope", async () => {
  const deps = authDeps("learning.beneficiaries.read", {
    resolveBeneficiary: async () => ({
      beneficiaryId: "beneficiary-a", enrollmentId: "enrollment-a",
      structureId: "structure-a", siteId: "site-a", groupId: "group-a", programId: "program-a",
    }),
  });
  deps.firestore.getDocument = async (collection, id) => {
    if (collection === "learningStaffAssignments") return doc({ active: true, assignments: [baseAssignment] });
    return null;
  };
  const allowed = await authorizeLearningBeneficiary(request, {}, "learning.beneficiaries.read",
    "beneficiary-a", "enrollment-a", deps);
  assert.equal(allowed.ok, true);
  assert.equal(allowed.resourceKind, "beneficiary");
  const mismatch = await authorizeLearningBeneficiary(request, {}, "learning.beneficiaries.read",
    "beneficiary-b", "enrollment-a", {
      ...deps, resolveBeneficiary: async () => ({ beneficiaryId: "beneficiary-a", enrollmentId: "enrollment-a" }),
    });
  assert.equal(mismatch.ok, false);
});

test("private dossier requires the distinct private scope and assignment grant", async () => {
  const deps = authDeps("learning.beneficiaries.private.read", {
    resolveBeneficiary: async () => ({
      beneficiaryId: "beneficiary-a", enrollmentId: "enrollment-a",
      structureId: "structure-a", siteId: "site-a", groupId: "group-a", programId: "program-a",
    }),
    resolveBeneficiaryPrivate: async () => ({
      beneficiaryId: "beneficiary-a", privateRecordId: "beneficiary-a", enrollmentId: "enrollment-a",
      structureId: "structure-a", siteId: "site-a", groupId: "group-a", programId: "program-a",
    }),
  });
  deps.firestore.getDocument = async (collection) => collection === "learningStaffAssignments"
    ? doc({ active: true, assignments: [baseAssignment] }) : null;
  const allowed = await authorizeLearningBeneficiaryPrivate(request, {}, "beneficiary-a", "enrollment-a", deps);
  assert.equal(allowed.ok, true);
  assert.equal(allowed.resourceKind, "beneficiary-private");
  const denied = await authorizeLearningBeneficiaryPrivate(request, {}, "beneficiary-a", "enrollment-a", {
    ...deps,
    firestore: { getDocument: async () => doc({ active: true, assignments: [{
      ...baseAssignment, scopeGrants: ["learning.beneficiaries.read"],
    }] }) },
  });
  assert.equal(denied.ok, false);
  assert.equal(denied.error, "learning_assignment_scope_denied");
});


test("does not load private beneficiary document before assignment authorization", async () => {
  let privateReads = 0;
  const deps = authDeps("learning.beneficiaries.private.read", {
    resolveBeneficiary: async () => ({
      beneficiaryId: "beneficiary-a", enrollmentId: "enrollment-a",
      structureId: "structure-a", siteId: "site-a", groupId: "group-a", programId: "program-a",
    }),
    resolveBeneficiaryPrivate: async () => {
      privateReads += 1;
      throw new Error("private_read_should_not_happen");
    },
  });
  deps.firestore.getDocument = async (collection) => collection === "learningStaffAssignments"
    ? doc({ active: true, assignments: [{
      ...baseAssignment, scopeGrants: ["learning.beneficiaries.read"],
    }] }) : null;
  const denied = await authorizeLearningBeneficiaryPrivate(request, {}, "beneficiary-a", "enrollment-a", deps);
  assert.equal(denied.ok, false);
  assert.equal(privateReads, 0);
});


test("resolves pedagogical profile only for its beneficiary and active enrollment", async () => {
  const result = await resolveLearningProfile(firestore(), "beneficiary-a", "enrollment-a");
  assert.equal(result.profileId, "beneficiary-a");
  assert.equal(result.enrollmentId, "enrollment-a");
  assert.equal("phone" in result, false);
  await assert.rejects(() => resolveLearningProfile(firestore({
    "learningProfiles/beneficiary-a": { beneficiaryId: "beneficiary-b", status: "active" },
  }), "beneficiary-a", "enrollment-a"));
  await assert.rejects(() => resolveLearningProfile(firestore({
    "learningProfiles/beneficiary-a": {
      beneficiaryId: "beneficiary-a", enrollmentId: "enrollment-b", status: "active",
    },
  }), "beneficiary-a", "enrollment-a"));
  await assert.rejects(() => resolveLearningProfile(firestore({
    "learningProfiles/beneficiary-a": { beneficiaryId: "beneficiary-a", status: "inactive" },
  }), "beneficiary-a", "enrollment-a"));
});

test("pedagogical profile access requires a dedicated scope and matching assignment", async () => {
  const deps = authDeps("learning.profiles.read", {
    resolveProfile: async () => ({
      profileId: "beneficiary-a", profileStatus: "active", beneficiaryId: "beneficiary-a",
      enrollmentId: "enrollment-a", structureId: "structure-a", siteId: "site-a",
      groupId: "group-a", programId: "program-a",
    }),
  });
  deps.firestore.getDocument = async (collection) => collection === "learningStaffAssignments"
    ? doc({ active: true, assignments: [{
      ...baseAssignment, scopeGrants: ["learning.profiles.read"],
    }] }) : null;
  const allowed = await authorizeLearningProfile(request, {}, "beneficiary-a", "enrollment-a", deps);
  assert.equal(allowed.ok, true);
  assert.equal(allowed.resourceKind, "learning-profile");
  const denied = await authorizeLearningProfile(request, {}, "beneficiary-a", "enrollment-a", {
    ...deps,
    firestore: { getDocument: async () => doc({ active: true, assignments: [{
      ...baseAssignment, scopeGrants: ["learning.beneficiaries.read"],
    }] }) },
  });
  assert.equal(denied.ok, false);
});


test("pending enrollment review requires its dedicated scope and matching trusted perimeter", async () => {
  const pendingResource = {
    enrollmentId: "enrollment-pending", beneficiaryId: "beneficiary-a", programId: "program-a",
    structureId: "structure-a", siteId: "site-a", groupId: "group-a", periodId: "period-a", status: "pending",
  };
  const deps = authDeps("learning.enrollments.review", { resolvePendingEnrollment: async () => pendingResource });
  deps.firestore.getDocument = async (collection) => collection === "learningStaffAssignments"
    ? doc({ active: true, assignments: [{ ...baseAssignment, scopeGrants: ["learning.enrollments.review"] }] }) : null;
  const allowed = await authorizeLearningEnrollmentReview(request, {}, "enrollment-pending", deps);
  assert.equal(allowed.ok, true);
  assert.equal(allowed.resourceKind, "enrollment-review");
  assert.equal(allowed.resource.status, "pending");
  const denied = await authorizeLearningEnrollmentReview(request, {}, "enrollment-pending", {
    ...deps,
    firestore: { getDocument: async () => doc({ active: true, assignments: [{
      ...baseAssignment, scopeGrants: ["learning.enrollments.review"], structureIds: ["structure-other"],
    }] }) },
  });
  assert.equal(denied.ok, false);
  assert.equal(denied.error, "learning_assignment_scope_denied");
});

function admissionRecipe({ status = "pending", structureId = "structure-a", environment = "staging",
  firebaseProjectId = "wat-connect-staging", decisionsEnabled = false, duplicatesEnabled = false, submitter = "staff-b" } = {}) {
  const scope = duplicatesEnabled ? "learning.enrollments.duplicate.review"
    : decisionsEnabled ? "learning.enrollments.decide" : "learning.enrollments.review";
  const documents = {
    "learningEnrollments/enrollment-a": { ...records["learningEnrollments/enrollment-a"], status },
    "learningEnrollments/enrollment-kept": { ...records["learningEnrollments/enrollment-a"], status: "active" },
    "staffAccess/staff-a": { active: true, role: "formateur", scopes: [scope] },
    "learningStaffAssignments/staff-a": { active: true, assignments: [
      { ...baseAssignment, structureIds: [structureId], scopeGrants: [scope] },
    ] },
  };
  if (submitter) documents["learningAuditLogs/submission-enrollment-a"] = {
    action: "registration.submit", targetId: "enrollment-a", actorUid: submitter,
  };
  const db = firestore(documents);
  const read = db.getDocument;
  db.getDocument = async (collection, id) => {
    const result = await read(collection, id);
    return result && { ...result, updateTime: "2026-12-01T00:00:00Z" };
  };
  let writes = 0;
  db.runRegistrationTransaction = execute => execute({
    getDocument: db.getDocument,
    async commitDocuments(events) {
      for (const event of events) {
        const key = event.collection + "/" + event.id;
        documents[key] = { ...documents[key], ...event.fields };
      }
      writes++;
    },
  });
  const worker = createLearningWorker({ admissionReviewRecipe: {
    enabled: true,
    decisionsEnabled,
    duplicatesEnabled,
    config: { environment, firebaseProjectId },
    options: {
      firestore: db,
      verifyToken: async () => ({ uid: "staff-a", emailVerified: true, claims: { auth_time: 1_800_000_000 } }),
      lookupAuthUser: async (uid) => ({ uid, disabled: false, emailVerified: true, validSince: 1_700_000_000 }),
      now: new Date("2026-11-22T12:00:00Z"),
    },
  } });
  return { worker, db, get writes() { return writes; } };
}

const reviewUrl = "http://127.0.0.1:8787/api/learning/registrations/review?enrollmentId=enrollment-a";
const reviewRequest = (url = reviewUrl, extraHeaders = {}) => new Request(url, {
  headers: { authorization: request.headers.get("authorization"), ...extraHeaders },
});

test("local admission review returns the pending enrollment without personal fields", async () => {
  const { worker, db } = admissionRecipe();
  const response = await worker.fetch(reviewRequest());
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.deepEqual(await response.json(), {
    enrollmentId: "enrollment-a", programId: "program-a", structureId: "structure-a",
    siteId: "site-a", groupId: "group-a", periodId: "period-a", status: "pending",
  });
  assert.ok(db.calls.includes("staffAccess/staff-a"));
  assert.ok(db.calls.includes("learningStaffAssignments/staff-a"));
  assert.ok(db.calls.every(path => !path.startsWith("learningBeneficiar")));
});

test("local admission review denies unsigned requests, mismatched assignments and active enrollments", async () => {
  const unauthenticated = admissionRecipe();
  assert.equal((await unauthenticated.worker.fetch(new Request(reviewUrl))).status, 401);
  assert.deepEqual(unauthenticated.db.calls, []);
  const outside = admissionRecipe({ structureId: "structure-other" });
  assert.equal((await outside.worker.fetch(reviewRequest())).status, 403);
  const active = admissionRecipe({ status: "active" });
  assert.equal((await active.worker.fetch(reviewRequest())).status, 404);
});

test("admission review remains closed remotely and outside staging with no Firestore reads", async () => {
  const local = admissionRecipe();
  assert.equal((await local.worker.fetch(reviewRequest(reviewUrl.replace("http://127.0.0.1:8787", "https://example.test")))).status, 503);
  assert.equal((await local.worker.fetch(reviewRequest(reviewUrl, { origin: "https://example.test" }))).status, 403);
  assert.equal((await local.worker.fetch(reviewRequest(reviewUrl + "&enrollmentId=another"))).status, 400);
  assert.deepEqual(local.db.calls, []);
  const production = admissionRecipe({ environment: "production", firebaseProjectId: "wat-connect" });
  assert.equal((await production.worker.fetch(reviewRequest())).status, 503);
  assert.deepEqual(production.db.calls, []);
});

function decisionRequest(decision, origin = "http://127.0.0.1:8787") {
  return new Request(origin + "/api/learning/registrations/enrollment-a/decision", {
    method: "POST",
    headers: { authorization: request.headers.get("authorization"), "content-type": "application/json" },
    body: JSON.stringify({ decision }),
  });
}

test("a local independent reviewer commits one decision and gets the same result on retry", async () => {
  const fixture = admissionRecipe({ decisionsEnabled: true });
  const first = await fixture.worker.fetch(decisionRequest("admit"));
  const retry = await fixture.worker.fetch(decisionRequest("admit"));
  assert.deepEqual(await first.json(), { enrollmentId: "enrollment-a", status: "active", replayed: false });
  assert.deepEqual(await retry.json(), { enrollmentId: "enrollment-a", status: "active", replayed: true });
  assert.equal((await fixture.worker.fetch(decisionRequest("reject"))).status, 409);
  assert.equal(fixture.writes, 1);
});

test("local decisions refuse the applicant's agent, unverified submissions and remote requests", async () => {
  const own = admissionRecipe({ decisionsEnabled: true, submitter: "staff-a" });
  const unknown = admissionRecipe({ decisionsEnabled: true, submitter: null });
  const remote = admissionRecipe({ decisionsEnabled: true });
  assert.equal((await own.worker.fetch(decisionRequest("reject"))).status, 403);
  assert.equal((await unknown.worker.fetch(decisionRequest("admit"))).status, 409);
  assert.equal((await remote.worker.fetch(decisionRequest("admit", "https://example.test"))).status, 503);
  assert.equal(own.writes + unknown.writes + remote.writes, 0);
  assert.deepEqual(remote.db.calls, []);
});

test("a confirmed duplicate closes only the pending enrollment, with an idempotent reference to the active one", async () => {
  const fixture = admissionRecipe({ duplicatesEnabled: true });
  const request = () => new Request("http://127.0.0.1:8787/api/learning/registrations/enrollment-a/duplicate-review", {
    method: "POST", headers: { authorization: "Bearer token-token-token-123456", "content-type": "application/json" },
    body: JSON.stringify({ canonicalEnrollmentId: "enrollment-kept" }),
  });
  assert.deepEqual(await (await fixture.worker.fetch(request())).json(), {
    enrollmentId: "enrollment-a", status: "rejected", replayed: false,
  });
  assert.equal((await (await fixture.worker.fetch(request())).json()).replayed, true);
  assert.equal(fixture.writes, 1);
  assert.equal((await fixture.db.getDocument("learningEnrollments", "enrollment-kept")).fields.status.stringValue, "active");
});
