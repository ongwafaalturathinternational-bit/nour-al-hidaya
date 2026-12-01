import assert from "node:assert/strict";
import test from "node:test";
import { inspectMonetaryProjection, prepareMonetaryProjection } from "../workers/finance-api/src/monetary-projections.mjs";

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
