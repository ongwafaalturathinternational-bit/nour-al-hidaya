import assert from "node:assert/strict";
import test, { after } from "node:test";
import { createStagingFinanceClosure } from "../workers/finance-api/src/closure-firestore.mjs";

assert.match(process.env.FIRESTORE_EMULATOR_HOST ?? "", /^(127\.0\.0\.1|localhost|\[::1\]):\d+$/,
  "Ce test exige un émulateur Firestore local.");
const { initializeApp, deleteApp } = await import("firebase-admin/app");
const { getFirestore, FieldValue } = await import("firebase-admin/firestore");
const app = initializeApp({ projectId: "wat-connect-staging" }, "finance-closure-emulator");
const firestore = getFirestore(app);
after(async () => deleteApp(app));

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
    .set(activation, { enabled: true, registerMigrationComplete: false })
    .set(authorization, { active: true, targets: ["account_" + id] })
    .set(account, register).set(control, ready)
    .delete(receipt).delete(audit).commit();

  assert.deepEqual(await close(request), { ok: false, reason: "permission_denied" });
  assert.deepEqual((await account.get()).data(), register);
  await activation.update({ registerMigrationComplete: true });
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
    .set(activation, { enabled: true, registerMigrationComplete: true })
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
