import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

test("la reprise d’un mandat retrouve sa référence après rechargement sans enregistrer le brouillon", async () => {
  const source = readFileSync(new URL("../scripts/governance-mandates-client.mjs", import.meta.url), "utf8");
  const start = source.indexOf("const pendingDrafts");
  const end = source.indexOf("function render()", start);
  assert.ok(start >= 0 && end > start);
  const program = source.slice(start, end) + "\n({reserveDraftAttempt, acknowledgeDraftAttempt})";
  const values = new Map();
  const sessionStorage = {
    getItem: key => values.get(key),
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key)
  };
  const page = () => vm.runInNewContext(program, { sessionStorage, crypto, TextEncoder, Uint8Array });
  const first = page();
  const draft = { holder: "president", endsOn: "2026-12-20" };
  const attempt = await first.reserveDraftAttempt(draft);
  const resumed = page();
  assert.equal((await resumed.reserveDraftAttempt({ endsOn: draft.endsOn, holder: draft.holder })).operationId, attempt.operationId);
  assert.notEqual((await resumed.reserveDraftAttempt({ ...draft, endsOn: "2026-12-21" })).operationId, attempt.operationId);
  assert.doesNotMatch(JSON.stringify([...values]), /president|2026-12-/);
  resumed.acknowledgeDraftAttempt(attempt);
  assert.notEqual((await page().reserveDraftAttempt(draft)).operationId, attempt.operationId);
});
