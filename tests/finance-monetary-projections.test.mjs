import assert from "node:assert/strict";
import test from "node:test";
import { inspectMonetaryProjection, prepareMonetaryProjection } from "../workers/finance-api/src/monetary-projections.mjs";
import { calculateFinanceAccount } from "../workers/finance-api/src/register-balances.mjs";
import { compareRegisterCounters } from "../workers/finance-api/src/register-counters.mjs";

test("les recettes espèces, en nature et les dépenses évoluent par différences de révision", () => {
  const kind = "period";
  const id = "2026";
  const baseline = { format: 1, kind, id, revision: 7, asOfDate: null,
    values: { receiptsCash: 100, receiptsInKind: 0, expenses: 10 } };
  const posted = { amount: 100, status: "validee", fiscalYear: id, type: "recette", paymentMethod: "especes" };
  const writes = [
    { collection: "financeTransactions", previous: posted, next: { ...posted, paymentMethod: "nature" } },
    { collection: "financeTransactions", previous: { ...posted, amount: 20, type: "depense", status: "soumise" },
      next: { ...posted, type: "depense", amount: 20 } },
    { collection: "financeTransactions", next: { ...posted, fiscalYear: "2027" } }
  ];
  const projection = { totals: { receiptsCash: 0, receiptsInKind: 100, expenses: 30 } };
  const input = { kind, id, previousRevision: 7, revision: 8, baseline, writes, projection };
  assert.deepEqual(prepareMonetaryProjection(input), {
    format: 1, kind, id, revision: 8, asOfDate: null, mode: "incremental", values: projection.totals
  });
  assert.equal(prepareMonetaryProjection({ ...input, baseline: { ...baseline, values: { ...baseline.values, expenses: 11 } } }), null);
});

test("un compte traite les transferts et reconstruit sa base lors du changement de date", () => {
  const kind = "account";
  const id = "caisse";
  const asOfDate = "2026-12-01";
  const baseline = { format: 1, kind, id, revision: 7, asOfDate, values: { balance: 500 } };
  const outgoing = { sourceAccountId: id, destinationAccountId: "banque", status: "validee", amount: 30, date: asOfDate };
  const writes = [
    { collection: "financeTransfers", previous: { ...outgoing, status: "soumise" }, next: outgoing },
    { collection: "financeTransfers", next: { ...outgoing, date: "2026-12-02" } },
    { collection: "financeTransfers", next: { ...outgoing, sourceAccountId: "portefeuille", destinationAccountId: id, amount: 10 } }
  ];
  const input = { kind, id, asOfDate, previousRevision: 7, revision: 8, baseline, writes, projection: { balance: 480 } };
  assert.equal(prepareMonetaryProjection(input).mode, "incremental");
  assert.equal(prepareMonetaryProjection({ ...input, asOfDate: "2026-12-02", projection: { balance: 450 } }).mode, "reconstructed");
  assert.equal(prepareMonetaryProjection({ ...input, baseline: null }).mode, "initialized");
  assert.deepEqual(inspectMonetaryProjection({ ...input, revision: 7, projection: { balance: 501 } }), {
    state: "diverged", differences: ["balance"]
  });
});

test("un portefeuille et une banque conservent leur solde rapproché sur plusieurs révisions", async () => {
  const accounts = {
    wallet: { openingDate: "2026-01-01", openingBalance: 1000 },
    bank: { openingDate: "2026-01-01", openingBalance: 2000 }
  };
  const asOfDate = "2026-12-01";
  const entries = Array.from({ length: 500 }, (_, i) => ({
    accountId: i % 2 ? "wallet" : "bank", status: "validee",
    date: i > 490 ? "2026-12-02" : asOfDate,
    amount: 100, type: i % 3 ? "recette" : "depense", paymentMethod: i % 2 ? "mobile_money" : "virement"
  }));
  const transfers = [{
    sourceAccountId: "wallet", destinationAccountId: "bank", status: "soumise", date: asOfDate, amount: 350
  }];
  const reconciliations = [{ accountId: "wallet", status: "soumise" }];
  const ledger = { financeTransactions: entries, financeTransfers: transfers, financeReconciliations: reconciliations };
  let queries = 0;
  const recalculate = (id, date = asOfDate) => calculateFinanceAccount({
    id, account: accounts[id], asOfDate: date,
    readLedger(collection, field, operator, value) {
      assert.equal(operator, "==");
      queries += 1;
      return ledger[collection].filter(row => row[field] === value);
    }
  });
  const balances = new Map();
  for (const id of Object.keys(accounts)) {
    balances.set(id, prepareMonetaryProjection({
      kind: "account", id, asOfDate, revision: 1, projection: await recalculate(id), writes: []
    }));
  }
  const initialWallet = balances.get("wallet").values.balance;
  const initialBank = balances.get("bank").values.balance;
  for (const [revision, status] of [[2, "validee"], [3, "rejetee"]]) {
    const previous = transfers[0];
    const next = { ...previous, status };
    transfers[0] = next;
    for (const id of Object.keys(accounts)) {
      const projection = await recalculate(id);
      const baseline = balances.get(id);
      const change = {
        kind: "account", id, asOfDate, previousRevision: revision - 1, revision, baseline, projection,
        writes: [{ collection: "financeTransfers", id: "transfer", previous, next }]
      };
      const updated = prepareMonetaryProjection(change);
      assert.equal(updated.mode, "incremental");
      assert.equal(updated.values.balance, projection.balance);
      assert.equal(prepareMonetaryProjection({
        ...change, baseline: { ...baseline, values: { balance: baseline.values.balance + 1 } }
      }), null);
      balances.set(id, updated);
    }
    assert.equal(balances.get("wallet").values.balance, initialWallet - (status === "validee" ? 350 : 0));
    assert.equal(balances.get("bank").values.balance, initialBank + (status === "validee" ? 350 : 0));
  }
  const tomorrow = "2026-12-02";
  const projection = await recalculate("wallet", tomorrow);
  assert.equal(projection.futureCount, 0);
  assert.equal(projection.pendingCount, 1);
  assert.equal(inspectMonetaryProjection({
    baseline: balances.get("wallet"), kind: "account", id: "wallet", asOfDate: tomorrow, revision: 3, projection
  }).state, "stale");
  assert.equal(prepareMonetaryProjection({
    baseline: balances.get("wallet"), kind: "account", id: "wallet", asOfDate: tomorrow,
    previousRevision: 3, revision: 4, projection, writes: []
  }).mode, "reconstructed");
  assert.equal(queries, 28);
});

test("un transfert futur et un rapprochement rejouent leurs décomptes par support", () => {
  const pending = { sourceAccountId: "banque", destinationAccountId: "portefeuille", date: "2026-12-03", status: "soumise" };
  const writes = [
    { collection: "financeTransfers", previous: pending, next: { ...pending, status: "validee" } },
    { collection: "financeReconciliations", next: { accountId: "banque", date: "2026-12-04", status: "soumise" } },
    { collection: "financeTransactions", next: { accountId: "autre-compte", date: "2026-12-08", status: "validee" } }
  ];
  const baseline = { counts: { format: 1, values: { pendingCount: 1, futureCount: 0 } } };
  const input = { kind: "account", asOfDate: "2026-12-02", monetaryMode: "incremental", baseline, writes };
  assert.deepEqual(compareRegisterCounters({ ...input, id: "banque", projection: { pendingCount: 1, futureCount: 1 } }),
    { format: 1, mode: "incremental", values: { pendingCount: 1, futureCount: 1 } });
  assert.deepEqual(compareRegisterCounters({ ...input, id: "portefeuille", projection: { pendingCount: 0, futureCount: 1 } }),
    { format: 1, mode: "incremental", values: { pendingCount: 0, futureCount: 1 } });
  assert.equal(compareRegisterCounters({ ...input, id: "portefeuille", projection: { pendingCount: 0, futureCount: 0 } }), null);
  assert.equal(compareRegisterCounters({ ...input, id: "portefeuille", projection: { pendingCount: 0, futureCount: 0 },
    monetaryMode: "reconstructed" }).mode, "reconstructed");
  assert.equal(compareRegisterCounters({ ...input, id: "portefeuille", projection: { pendingCount: 0, futureCount: 0 },
    baseline: { format: 1 } }).mode, "reconstructed");
});
