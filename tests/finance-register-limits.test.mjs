import assert from "node:assert/strict";
import test from "node:test";
import { createFinanceLedgerReader } from "../workers/finance-api/src/register-ledger.mjs";
import { createStagingFinanceRegister } from "../workers/finance-api/src/register-firestore.mjs";

test("les lectures identiques ne consomment le budget de lignes qu’une fois", async () => {
  const calls = [];
  const db = {
    collection: () => ({
      where: (_, __, count) => ({ limit: limit => {
        assert.equal(limit, 501);
        return count;
      } })
    })
  };
  const transaction = {
    async get(count) {
      calls.push(count);
      const size = count > 500 ? 501 : count === 1 ? 1 : 500;
      return { size, docs: Array.from({ length: size }, (_, i) => ({ id: String(i), data: () => ({}) })) };
    }
  };
  const ledger = createFinanceLedgerReader(db, transaction);
  const read = count => ledger.readLedger("financeTransactions", "fiscalYear", "==", count);
  for (const query of [10, 11, 12, 13, 14]) assert.equal((await read(query)).size, 500);
  assert.equal((await read(10)).size, 500);
  assert.equal(ledger.capacityExceeded, false);
  assert.equal(await read(1), null);
  assert.equal(ledger.capacityExceeded, true);
  assert.deepEqual(calls, [10, 11, 12, 13, 14, 1]);

  const another = createFinanceLedgerReader(db, transaction);
  assert.equal(await another.readLedger("financeTransactions", "fiscalYear", "==", 501), null);
  assert.equal(another.capacityExceeded, true);
});

test("le registre borne séparément les mutations et les périmètres de contrôle à 32", async () => {
  let transactions = 0;
  const controlReads = [];
  const db = {
    doc: path => path,
    runTransaction(callback) {
      transactions++;
      return callback({
        async get(path) {
          if (path === "financeClosureConfig/activation") return {
            exists: true, data: () => ({ registerMutationsEnabled: true })
          };
          if (path.startsWith("financeClosureControls/")) controlReads.push(path);
          return { exists: false };
        },
        create: assert.fail, update: assert.fail
      });
    }
  };
  const mutate = createStagingFinanceRegister({
    app: { options: { projectId: "wat-connect-staging" } }, getFirestore: () => db,
    authorizeMutation: () => true, prepareMutation: ({ payload }) => payload
  });
  const submit = mutations => mutate({ actorUid: "agent-fictif", action: "import", mutations });
  const capacity = { ok: false, reason: "register_capacity" };
  const noControls = { ok: false, reason: "unverified_control" };
  const budget = (i, year = 2026) => ({ collection: "financeBudgets", id: "budget-" + i, payload: { year } });
  const transfer = i => ({
    collection: "financeTransfers", id: "transfert-" + i,
    payload: {
      fiscalYear: String(2020 + i), date: String(2020 + i) + "-01-01",
      sourceAccountId: "source-" + i, destinationAccountId: "destination-" + i
    }
  });
  assert.deepEqual(await submit(Array.from({ length: 33 }, (_, i) => budget(i))), capacity);
  assert.equal(transactions, 0);
  assert.deepEqual(await submit(Array.from({ length: 32 }, (_, i) => budget(i))), noControls);
  assert.equal(controlReads.length, 1);

  assert.deepEqual(await submit(Array.from({ length: 11 }, (_, i) => transfer(i))), capacity);
  assert.equal(controlReads.length, 1);
  assert.deepEqual(await submit([
    ...Array.from({ length: 10 }, (_, i) => transfer(i)), budget(1, 2030), budget(2, 2031)
  ]), noControls);
  assert.equal(controlReads.length, 2);
});

test("un comptage d’exercice ne télécharge pas les documents et garde les mêmes bornes", async () => {
  const calls = [];
  const db = {
    collection: name => ({
      where: (_, __, value) => ({
        limit: limit => ({ count: () => ({ name, value, limit }) })
      })
    })
  };
  const transaction = { async get(request) {
    calls.push(request);
    assert.equal(request.limit, 501);
    return { data: () => ({ count: request.value }) };
  } };
  const ledger = createFinanceLedgerReader(db, transaction);
  const count = (name, value) => ledger.countLedger(name, "year", "==", value);
  assert.equal(await count("financeBudgets", 500), 500);
  assert.equal(await count("financeBudgets", 500), 500);
  assert.equal(await count("financeAccounts", 0), 0);
  assert.equal(await count("financeBudgets", 501), null);
  assert.equal(ledger.capacityExceeded, true);
  assert.equal(calls.length, 3);
});
