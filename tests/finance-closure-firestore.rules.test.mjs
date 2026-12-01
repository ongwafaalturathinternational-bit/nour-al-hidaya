import assert from "node:assert/strict";
import test, { after } from "node:test";
import { createStagingFinanceClosure } from "../workers/finance-api/src/closure-firestore.mjs";
import { createStagingFinanceRegister } from "../workers/finance-api/src/register-firestore.mjs";

assert.match(process.env.FIRESTORE_EMULATOR_HOST ?? "", /^(127\.0\.0\.1|localhost|\[::1\]):\d+$/,
  "Ce test exige un émulateur Firestore local.");
const { initializeApp, deleteApp } = await import("firebase-admin/app");
const { getFirestore, FieldValue } = await import("firebase-admin/firestore");
const app = initializeApp({ projectId: "wat-connect-staging" }, "finance-closure-emulator");
const firestore = getFirestore(app);
const writerApp = initializeApp({ projectId: "wat-connect-staging" }, "finance-register-writer-emulator");
const writer = getFirestore(writerApp);
after(async () => Promise.all([deleteApp(app), deleteApp(writerApp)]));

const activation = firestore.doc("financeClosureConfig/activation");
const authorization = firestore.doc("financeClosureTestRights/agent-fictif");
const close = createStagingFinanceClosure({
  app,
  getFirestore,
  serverTimestamp: FieldValue.serverTimestamp,
  async authorizeClosure({ actorUid, kind, id, readDocument }) {
    const grant = await readDocument("financeClosureTestRights/" + actorUid);
    return grant?.active === true && grant.targets.includes(kind + "_" + id);
  }
});

test("la clôture Firestore conserve le registre, le reçu et l’audit en une transaction", async () => {
  const id = "caisse-fictive";
  const operationId = "fermeture-fictive-001";
  const account = firestore.doc("financeAccounts/" + id);
  const control = firestore.doc("financeClosureControls/account_" + id);
  const receipt = firestore.doc("financeClosureReceipts/" + operationId);
  const audit = firestore.doc("financeClosureAudit/" + operationId);
  const request = {
    command: { kind: "account", id, operationId, expectedRevision: 6 },
    actorUid: "agent-fictif",
    businessDate: "2026-12-01"
  };
  const register = { status: "actif", name: "Caisse de recette" };
  const ready = {
    kind: "account", id, status: "open", revision: 6, reconciled: true,
    asOfDate: request.businessDate, balance: 0, pendingCount: 0, futureCount: 0
  };
  await firestore.batch()
    .set(activation, { enabled: true, registerMigrationComplete: false, registerMutationsEnabled: false })
    .set(authorization, { active: true, targets: ["account_" + id] })
    .set(account, register).set(control, ready)
    .delete(receipt).delete(audit).commit();

  assert.deepEqual(await close(request), { ok: false, reason: "permission_denied" });
  assert.deepEqual((await account.get()).data(), register);
  await activation.update({ registerMigrationComplete: true });
  assert.deepEqual(await close(request), { ok: false, reason: "permission_denied" });
  await activation.update({ registerMutationsEnabled: true });
  await audit.create({ kind: "test-conflict" });
  await assert.rejects(close(request));
  assert.deepEqual((await account.get()).data(), register);
  assert.deepEqual((await control.get()).data(), ready);
  assert.equal((await receipt.get()).exists, false);
  await audit.delete();

  const [first, second] = await Promise.all([close(request), close(request)]);
  assert.equal(first.ok, true);
  assert.deepEqual(second, first);
  assert.deepEqual((await receipt.get()).data(), first.receipt);
  assert.equal((await control.get()).get("revision"), 7);
  assert.equal((await account.get()).get("status"), "clos");
  assert.equal((await account.get()).get("name"), register.name);
  assert.equal((await audit.get()).get("actorUid"), request.actorUid);

  await authorization.update({ active: false });
  assert.deepEqual(await close(request), { ok: false, reason: "permission_denied" });
});

test("l’adaptateur écarte la production avant toute ouverture de Firestore", () => {
  assert.throws(() => createStagingFinanceClosure({
    app: { options: { projectId: "wat-connect" } },
    getFirestore: () => assert.fail("Firestore doit rester fermé")
  }), /wat-connect-staging/);
});

test("un exercice historique reste immuable et une nouvelle clôture dérive du contrôle serveur", async () => {
  const id = "2024";
  const period = firestore.doc("financePeriods/" + id);
  const control = firestore.doc("financeClosureControls/period_" + id);
  const operationId = "exercice-fictif-2024";
  const receipt = firestore.doc("financeClosureReceipts/" + operationId);
  const audit = firestore.doc("financeClosureAudit/" + operationId);
  const totals = {
    receiptsCash: 120, receiptsInKind: 10, expenses: 50, validatedTransactionCount: 2,
    transferCount: 1, reconciliationCount: 0, accountCount: 1, budgetCount: 1
  };
  const request = {
    command: { kind: "period", id, operationId, expectedRevision: 8 },
    actorUid: "agent-fictif",
    businessDate: "2026-12-01"
  };
  const historical = { year: id, status: "clos", snapshot: { receiptsCash: 1 } };
  await firestore.batch()
    .set(activation, { enabled: true, registerMigrationComplete: true, registerMutationsEnabled: true })
    .set(authorization, { active: true, targets: ["period_" + id] })
    .set(period, historical)
    .set(control, { kind: "period", id, status: "open", revision: 8, reconciled: true, pendingCount: 0, totals })
    .delete(receipt).delete(audit).commit();

  assert.deepEqual(await close(request), { ok: false, reason: "unverified_control" });
  assert.deepEqual((await period.get()).data(), historical);
  await period.delete(); // Donnée fictive de cet émulateur uniquement.
  const result = await close(request);
  assert.equal(result.ok, true);
  assert.deepEqual((await period.get()).get("snapshot"), { ...totals, netCash: 70 });
  assert.equal((await period.get()).get("closedBy"), request.actorUid);
  assert.equal((await audit.get()).exists, true);
});

test("une écriture concurrente invalide la révision et bloque la clôture de l’exercice", async () => {
  const id = "2023";
  const controlPath = "financeClosureControls/period_" + id;
  const control = firestore.doc(controlPath);
  const operationId = "exercice-fictif-2023";
  await firestore.batch()
    .set(activation, { enabled: true, registerMigrationComplete: true, registerMutationsEnabled: true })
    .set(authorization, { active: true, targets: ["period_" + id] })
    .set(control, { kind: "period", id, status: "open", revision: 11, pendingCount: 0, reconciled: true })
    .delete(firestore.doc("financePeriods/" + id))
    .delete(firestore.doc("financeClosureReceipts/" + operationId))
    .delete(firestore.doc("financeClosureAudit/" + operationId)).commit();
  const reviewedRevision = (await control.get()).get("revision");
  // Simulation d’une révision recalculée avant une autre tentative de clôture.
  await writer.batch()
    .set(writer.doc("financeTransactions/recette-concurrence-2023"), {
      fiscalYear: id, status: "soumise", amount: 100
    })
    .update(writer.doc(controlPath), { revision: reviewedRevision + 1, pendingCount: 1 }).commit();

  const command = { kind: "period", id, operationId, expectedRevision: reviewedRevision };
  const request = { command, actorUid: "agent-fictif", businessDate: "2026-12-01" };
  assert.deepEqual(await close(request), { ok: false, reason: "revision_changed" });
  assert.deepEqual(await close({ ...request, command: { ...command, expectedRevision: reviewedRevision + 1 } }),
    { ok: false, reason: "pending_entries" });
  assert.equal((await firestore.doc("financePeriods/" + id).get()).exists, false);
  assert.equal((await firestore.doc("financeClosureReceipts/" + operationId).get()).exists, false);
  assert.equal((await firestore.doc("financeClosureAudit/" + operationId).get()).exists, false);
  assert.equal((await control.get()).get("status"), "open");
});

test("les mutations du registre incrémentent ensemble les révisions touchées", async () => {
  const actorUid = "agent-fictif";
  const year = "2080";
  const nextYear = "2081";
  const firstAccount = "mutation-recette-caisse";
  const secondAccount = "mutation-recette-banque";
  const control = (kind, id) => firestore.doc("financeClosureControls/" + kind + "_" + id);
  const account = id => firestore.doc("financeAccounts/" + id);
  const entry = id => firestore.doc("financeTransactions/" + id);
  const seedControl = (kind, id) => ({ kind, id, status: "open", revision: 0, reconciled: true, pendingCount: 0 });
  const transact = createStagingFinanceRegister({
    app: writerApp,
    getFirestore,
    async authorizeMutation({ actorUid, readDocument }) {
      return (await readDocument("financeClosureTestRights/" + actorUid))?.active === true;
    },
    prepareMutation: ({ payload }) => payload
  });
  const mutate = (action, ...mutations) => transact({ actorUid, action, mutations });
  const item = (collection, id, payload, extra) => ({ collection, id, payload, ...extra });
  const ledger = (id, payload, extra) => item("financeTransactions", id, payload, extra);
  const opened = { status: "actif", openingFiscalYear: year, openingDate: year + "-01-01" };
  const firstPeriod = control("period", year);
  const secondPeriod = control("period", nextYear);
  const first = control("account", firstAccount);
  const second = control("account", secondAccount);
  const revisions = async () => (await firestore.getAll(first, second, firstPeriod, secondPeriod))
    .map(doc => doc.get("revision"));
  const ok = { ok: true };
  await firestore.batch()
    .set(activation, { enabled: true, registerMigrationComplete: true })
    .set(authorization, { active: true, targets: ["period_" + year] })
    .set(firstPeriod, seedControl("period", year)).set(secondPeriod, seedControl("period", nextYear))
    .set(account(secondAccount), opened).set(second, seedControl("account", secondAccount))
    .delete(account(firstAccount)).delete(first).commit();

  const opening = item("financeAccounts", firstAccount, opened);
  assert.deepEqual(await mutate("create", opening), { ok: false, reason: "register_disabled" });
  await activation.update({ registerMutationsEnabled: true });
  assert.deepEqual(await mutate("create", opening), ok);
  assert.deepEqual(await revisions(), [0, 0, 1, 1]);

  const date = { date: year + "-01-02", fiscalYear: year };
  const record = { ...date, status: "soumise", accountId: firstAccount };
  const id = "mutation-recette-operation";
  assert.deepEqual(await mutate("create", ledger(id, record)), ok);
  assert.deepEqual(await mutate("modify", ledger(id, {
    date: nextYear + "-02-02", fiscalYear: nextYear, accountId: secondAccount
  })), ok);
  assert.deepEqual(await revisions(), [2, 1, 3, 2]);
  assert.deepEqual(await mutate("validate", ledger(id, { status: "validee" })), ok);
  assert.deepEqual(await mutate("cancel", ledger(id, { status: "annulee" })), ok);
  assert.deepEqual(await revisions(), [2, 3, 3, 4]);

  const transfer = item("financeTransfers", "mutation-recette-transfert", {
    ...date, sourceAccountId: firstAccount, destinationAccountId: secondAccount
  });
  const reconciliation = item("financeReconciliations", "mutation-recette-rapprochement", record);
  const budget = item("financeBudgets", "mutation-recette-budget", { year: Number(year) });
  await firstPeriod.update({ revision: 3, reconciled: true });
  assert.deepEqual(await mutate("import", transfer, reconciliation, budget), ok);
  assert.deepEqual(await revisions(), [3, 4, 4, 4]);
  const request = {
    command: { kind: "period", id: year, operationId: "mutation-recette-cloture", expectedRevision: 3 },
    actorUid, businessDate: "2082-01-01"
  };
  assert.deepEqual(await close(request), { ok: false, reason: "unverified_control" });
  assert.equal((await firestore.doc("financeClosureReceipts/mutation-recette-cloture").get()).exists, false);
  assert.deepEqual(await mutate("import", transfer, ledger("non-partiel", record)),
    { ok: false, reason: "register_conflict" });
  assert.equal((await entry("non-partiel").get()).exists, false);

  const original = (await entry(id).get()).data();
  const rectification = ledger("mutation-recette-rectification", record, { rectifiesId: id });
  assert.deepEqual(await mutate("rectify", rectification), ok);
  assert.deepEqual((await entry(id).get()).data(), original);
  assert.equal((await entry(rectification.id).get()).get("rectifiesId"), id);
  assert.deepEqual(await revisions(), [4, 4, 5, 4]);

  const sealed = firestore.doc("financePeriods/" + year);
  await sealed.set({ year, status: "clos" });
  assert.deepEqual(await mutate("create", ledger("mutation-exercice-clos", record)),
    { ok: false, reason: "register_closed" });
  assert.deepEqual(await mutate("create", item("financeAccounts", "ouverture-exercice-clos", opened)),
    { ok: false, reason: "register_closed" });
  await authorization.update({ active: false });
  assert.deepEqual(await mutate("create", ledger("mutation-droit-revoque", record)),
    { ok: false, reason: "permission_denied" });
  assert.deepEqual(await revisions(), [4, 4, 5, 4]);
});
