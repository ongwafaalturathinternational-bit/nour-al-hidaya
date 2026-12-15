import test from "node:test";
import assert from "node:assert/strict";
import { createNourOfficeClient } from "../lib/wat-nour-office.mjs";

const origin = "https://wat-connect-staging.ongwafaalturathinternational.workers.dev";
const makeState = () => ({
  environment: "staging", projectId: "wat-connect-staging",
  auth: { currentUser: { emailVerified: true, getIdToken: async () => "fictitious-auth" } },
  webAppCheck: { getToken: async () => ({ token: "fictitious-app-check" }) },
});
test("Nour uses allowlisted same-origin routes and both attestations without cookies or redirects", async () => {
  const called = [];
  const request = createNourOfficeClient({ origin, state: makeState(), fetcher: async (url, init) => {
    called.push({ url, ...init });
    return Response.json({ enrollmentId: "admission-1", status: "pending" });
  } });
  await request("intake", { displayName: "Personne fictive", groupId: "groupe-fictif" });
  await request("review", { enrollmentId: "admission-1" });
  await request("decision", { enrollmentId: "admission-1", decision: "admit" });
  assert.deepEqual(called.map(r => r.url), [
    "/api/learning/registrations/assisted-intake",
    "/api/learning/registrations/review?enrollmentId=admission-1",
    "/api/learning/registrations/admission-1/decision",
  ]);
  for (const r of called) {
    assert.equal(r.headers.Authorization, "Bearer fictitious-auth");
    assert.equal(r.headers["X-Firebase-AppCheck"], "fictitious-app-check");
    assert.equal(r.credentials, "omit");
    assert.equal(r.redirect, "error");
  }
  await assert.rejects(request("decision", { enrollmentId: "../other", decision: "admit" }), /invalid/);
  assert.equal(called.length, 3);
});

test("Nour fails closed if the origin differs or the session changes while getting the token", async () => {
  const state = makeState();
  const fetcher = () => assert.fail("An unauthorized request reached fetch");
  await assert.rejects(createNourOfficeClient({ origin: "https://other.invalid", state, fetcher })("review", {
    enrollmentId: "admission-1",
  }), /session/);
  state.webAppCheck.getToken = async () => {
    state.auth.currentUser = null;
    return { token: "fictitious-app-check" };
  };
  await assert.rejects(createNourOfficeClient({ origin, state, fetcher })("review", { enrollmentId: "admission-1" }), /session/);
});

test("group directory requests only the selected group's bounded page", async () => {
  const request = createNourOfficeClient({ origin, state: makeState(), async fetcher(url, init) {
    assert.equal(url, "/api/learning/groups/group-a/enrollments?after=enrollment-1");
    assert.equal(init.method, "GET");
    return Response.json({ enrollments: [{ enrollmentId: "enrollment-2", status: "pending" }], after: null });
  } });
  assert.deepEqual(await request("directory", { groupId: "group-a", after: "enrollment-1" }), {
    enrollments: [{ enrollmentId: "enrollment-2", status: "pending" }], after: null,
  });
});
