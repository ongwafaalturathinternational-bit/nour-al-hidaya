import assert from "node:assert/strict";
import test from "node:test";
import { evaluateFinanceClosure, executeFinanceClosure } from "../lib/finance-closure.mjs";
import { createStagingFinanceClosure } from "../workers/finance-api/src/closure-firestore.mjs";

test("même avec le bon projet, la clôture exige le même émulateur local avant toute transaction", async t => {
  const previous = process.env.FIRESTORE_EMULATOR_HOST;
  t.after(() => {
    if (previous === undefined) delete process.env.FIRESTORE_EMULATOR_HOST;
    else process.env.FIRESTORE_EMULATOR_HOST = previous;
  });
  let connections = 0;
  const options = {
    app: { options: { projectId: "wat-connect-staging" } },
    getFirestore() { connections++; return { runTransaction: () => assert.fail("Aucune transaction permise") }; },
    authorizeClosure: () => assert.fail("Aucun droit à relire"),
    serverTimestamp: () => assert.fail("Aucune écriture")
  };
  delete process.env.FIRESTORE_EMULATOR_HOST;
  assert.throws(() => createStagingFinanceClosure(options), /émulateur Firestore local/);
  process.env.FIRESTORE_EMULATOR_HOST = "firestore.googleapis.com:443";
  assert.throws(() => createStagingFinanceClosure(options), /émulateur Firestore local/);
  assert.equal(connections, 0);
  process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080";
  const close = createStagingFinanceClosure(options);
  process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8081";
  assert.deepEqual(await close({}), { ok: false, reason: "closure_environment_changed" });
  delete process.env.FIRESTORE_EMULATOR_HOST;
  assert.deepEqual(await close({}), { ok: false, reason: "closure_environment_changed" });
  assert.equal(connections, 1);
});

const businessDate = "2026-12-01";
const account = { kind: "account", id: "caisse-test", expectedRevision: 4 };
const accountControl = {
  kind: account.kind, id: account.id, revision: 4, status: "open", reconciled: true,
  asOfDate: businessDate, balance: 0, pendingCount: 0, futureCount: 0
};

test("la clôture du compte exige un état courant, complet et soldé", () => {
  for (const [patch, reason] of [
    [{ id: "autre-caisse" }, "unverified_control"],
    [{ reconciled: false }, "unverified_control"],
    [{ revision: 5 }, "revision_changed"],
    [{ status: "closed" }, "not_open"],
    [{ asOfDate: "2026-11-30" }, "unverified_control"],
    [{ balance: "0" }, "unverified_control"],
    [{ balance: -1 }, "nonzero_balance"],
    [{ balance: 1 }, "nonzero_balance"],
    [{ pendingCount: 1 }, "pending_entries"],
    [{ futureCount: 1 }, "future_entries"]
  ]) {
    const control = { ...accountControl, ...patch };
    assert.deepEqual(evaluateFinanceClosure({ command: account, control, businessDate }), { ok: false, reason });
  }
  assert.deepEqual(evaluateFinanceClosure({ command: account, control: accountControl, businessDate }), {
    ok: true, snapshot: { balance: 0, asOfDate: businessDate }
  });
});

test("l’instantané annuel utilise les totaux relus et recalcule le net", () => {
  const command = { kind: "period", id: "2025", expectedRevision: 7, snapshot: { netCash: 99 } };
  const totals = {
    receiptsCash: 20, receiptsInKind: 40, expenses: 25, netCash: 99,
    validatedTransactionCount: 2, transferCount: 1, reconciliationCount: 1, accountCount: 2, budgetCount: 1
  };
  const control = { kind: "period", id: "2025", revision: 7, status: "open", reconciled: true, pendingCount: 0, totals };
  assert.deepEqual(evaluateFinanceClosure({ command, control, businessDate }), {
    ok: true, snapshot: { ...totals, netCash: -5 }
  });
  assert.equal(evaluateFinanceClosure({ command, control: { ...control, pendingCount: 1 }, businessDate }).reason, "pending_entries");
  assert.equal(evaluateFinanceClosure({ command, control, businessDate: "2025-12-31" }).reason, "period_not_ended");
  assert.equal(evaluateFinanceClosure({ command, control, businessDate: "2026-02-30" }).reason, "invalid_business_date");
  assert.equal(evaluateFinanceClosure({
    command, control: { ...control, totals: { ...totals, expenses: Number.MAX_SAFE_INTEGER + 1 } }, businessDate
  }).reason, "unverified_control");
});

test("le reçu empêche le double enregistrement et exige toujours les droits courants", async () => {
  let authorized = true;
  let receipt = null;
  let writes = 0;
  let controlReads = 0;
  let receiptReads = 0;
  const input = {
    command: { ...account, operationId: "cloture-fictive-a" },
    actorUid: "comptable-fictif",
    businessDate,
    runTransaction: action => action({
      canClose: async () => authorized,
      readReceipt: async () => { receiptReads++; return receipt; },
      readControl: async () => { controlReads++; return accountControl; },
      verifyRegister: async () => ({ ok: true }),
      createClosure: async record => { writes++; receipt = record; }
    })
  };
  const first = await executeFinanceClosure(input);
  assert.equal(first.ok, true);
  assert.deepEqual(await executeFinanceClosure(input), first);
  assert.equal((await executeFinanceClosure({ ...input, command: { ...input.command, expectedRevision: 5 } })).reason, "operation_conflict");
  assert.equal((await executeFinanceClosure({ ...input, actorUid: "autre-comptable" })).reason, "operation_conflict");
  assert.equal(writes, 1);
  assert.equal(controlReads, 1);
  assert.equal(receiptReads, 4);
  authorized = false;
  assert.deepEqual(await executeFinanceClosure(input), { ok: false, reason: "permission_denied" });
  assert.equal(receiptReads, 4);
});

test("une reprise de transaction relit la révision après une écriture concurrente", async () => {
  let proposed = 0;
  const result = await executeFinanceClosure({
    command: { ...account, operationId: "cloture-fictive-b" },
    actorUid: "comptable-fictif",
    businessDate,
    async runTransaction(action) {
      const transaction = {
        canClose: async () => true,
        readReceipt: async () => null,
        readControl: async () => accountControl,
        verifyRegister: async () => ({ ok: true }),
        createClosure: async () => { proposed++; }
      };
      // La première tentative est abandonnée par l'adaptateur après conflit.
      await action(transaction);
      return action({
        ...transaction,
        readControl: async () => ({ ...accountControl, revision: 5 }),
        createClosure: async () => assert.fail("Une révision périmée ne peut pas être clôturée")
      });
    }
  });
  assert.equal(proposed, 1);
  assert.deepEqual(result, { ok: false, reason: "revision_changed" });
});
