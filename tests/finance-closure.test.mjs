import assert from "node:assert/strict";
import test from "node:test";
import { evaluateFinanceClosure } from "../lib/finance-closure.mjs";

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
