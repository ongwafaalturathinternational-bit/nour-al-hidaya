import assert from "node:assert/strict";
import test from "node:test";
import { openNourOfficeEntry, sealNourOfficeEntry } from "../lib/wat-nour-office-queue.mjs";

const uid = "agent-fictitious";
const phrase = "phrase de reprise fictive";
const entry = {
  action: "schedule",
  input: { operationId: "4fb456fd-1fb0-4fce-95ac-15ded24a9d7e", lesson: "Titre fictif", groupId: "group-a" },
};

test("a saved survey round trip preserves the operation ID and binds the payload to the current account", async () => {
  const sealed = await sealNourOfficeEntry(uid, entry, phrase);
  assert.equal(sealed.encrypted instanceof ArrayBuffer, true);
  assert.deepEqual(Object.keys(sealed).sort(), ["encrypted", "iv", "recordId", "salt"]);
  assert.equal(Buffer.from(sealed.encrypted).includes(Buffer.from(entry.input.lesson)), false);
  assert.deepEqual(await openNourOfficeEntry(uid, sealed, phrase), entry);
  await assert.rejects(openNourOfficeEntry("other-agent", sealed, phrase));
  await assert.rejects(openNourOfficeEntry(uid, sealed, "autre phrase de reprise"));
});

test("the queue rejects unaudited actions and short recovery phrases", async () => {
  await assert.rejects(sealNourOfficeEntry(uid, { ...entry, action: "decision" }, phrase), /queue_unavailable/);
  await assert.rejects(sealNourOfficeEntry(uid, entry, "court"), /queue_phrase/);
});
