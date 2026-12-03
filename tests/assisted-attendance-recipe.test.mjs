import assert from "node:assert/strict";
import test from "node:test";
import { createAttendanceAttempt } from "../scripts/assisted-attendance-recipe-state.mjs";

test("la tentative survit au rechargement et au reçu perdu, sans être visible ni envoyée par une autre session", async () => {
  const records = new Map();
  const storage = { getItem: key => records.get(key), setItem: (key, value) => records.set(key, value),
    removeItem: key => records.delete(key) };
  let profile = "agent-a";
  let online = false;
  let finish;
  const sent = [];
  const create = () => createAttendanceAttempt({
    storage, session: () => profile, online: () => online,
    send: (actingProfile, attempt) => {
      sent.push({ actingProfile, attempt });
      return new Promise(resolve => { finish = resolve; });
    }
  });
  const entry = { activityId: "activite-fictive", enrollmentId: "admission-a", status: "excuse", expectedRevision: 1 };
  assert.ok(create().prepare(entry));
  assert.equal(create().prepare({ ...entry, status: "absent" }), false);
  assert.deepEqual(await create().resume(), { state: "offline" });
  const persisted = create().pending();
  assert.equal(sent.length, 0);
  assert.deepEqual(Object.keys(persisted).sort(), [...Object.keys(entry), "operationId"].sort());

  online = true;
  const current = create();
  const request = current.resume();
  assert.deepEqual(await current.resume(), { state: "busy" });
  profile = "agent-b";
  assert.equal(current.pending(), null);
  assert.deepEqual(await current.resume(), { state: "empty" });
  const receipt = { reference: "assisted-" + "a".repeat(64), revision: 2, status: "excuse", replayed: false };
  finish(Response.json(receipt));
  assert.deepEqual(await request, { state: "session_changed" });

  profile = "agent-a";
  assert.deepEqual(current.pending(), persisted);
  const invalid = current.resume();
  finish(Response.json({ ...receipt, revision: 9 }));
  assert.deepEqual(await invalid, { state: "unconfirmed" });
  assert.deepEqual(current.pending(), persisted);
  const retry = current.resume();
  finish(Response.json({ ...receipt, replayed: true }));
  assert.deepEqual(await retry, { state: "confirmed", receipt: { ...receipt, replayed: true } });
  assert.equal(current.pending(), null);
  assert.deepEqual(sent, Array(3).fill({ actingProfile: "agent-a", attempt: persisted }));
});
