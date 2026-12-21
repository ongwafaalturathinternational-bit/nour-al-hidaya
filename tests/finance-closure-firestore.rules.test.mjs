import assert from "node:assert/strict";
import test, { after } from "node:test";
import { createStagingFinanceClosure } from "../workers/finance-api/src/closure-firestore.mjs";
import { createStagingFinanceRegister } from "../workers/finance-api/src/register-firestore.mjs";
import { createStagingFinanceHttp, hashInstitutionalCommand } from "../workers/finance-api/src/register-http.mjs";
import { recalculateFinanceControl } from "../workers/finance-api/src/register-balances.mjs";
import { createFinanceRebuild } from "../workers/finance-api/src/rebuild-firestore.mjs";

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
  const register = { status: "actif", name: "Caisse de recette", openingDate: "2026-01-01", openingBalance: 0 };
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
  await account.update({ openingBalance: 500 });
  assert.deepEqual(await close(request), { ok: false, reason: "register_mismatch" });
  assert.equal((await receipt.get()).exists, false);
  await account.update({ openingBalance: 0 });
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
    receiptsCash: 120, receiptsInKind: 10, expenses: 50, validatedTransactionCount: 3,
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
  assert.deepEqual(await close(request), { ok: false, reason: "register_mismatch" });
  assert.equal((await receipt.get()).exists, false);
  const source = firestore.batch();
  for (const [suffix, type, paymentMethod, amount] of [
    ["caisse", "recette", "especes", 120], ["nature", "recette", "nature", 10], ["charge", "depense", "especes", 50]
  ]) {
    source.create(firestore.doc("financeTransactions/cloture-2024-" + suffix), {
      date: "2024-04-01", fiscalYear: id, status: "validee", type, paymentMethod, amount
    });
  }
  await source
    .create(firestore.doc("financeAccounts/cloture-2024-compte"), { status: "actif", openingDate: "2024-01-01", openingBalance: 0 })
    .create(firestore.doc("financeTransfers/cloture-2024-transfert"), { fiscalYear: id, status: "validee" })
    .create(firestore.doc("financeBudgets/cloture-2024-budget"), { year: 2024, status: "actif" }).commit();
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

test("les mutations concurrentes et la clôture partagent la même révision Firestore", async () => {
  const actorUid = "agent-fictif";
  const year = "2090";
  const control = firestore.doc("financeClosureControls/period_" + year);
  const period = firestore.doc("financePeriods/" + year);
  const operationId = "concurrence-registre-cloture";
  const receipt = firestore.doc("financeClosureReceipts/" + operationId);
  const accountCount = (await firestore.collection("financeAccounts").where("openingDate", "<=", year + "-12-31").count().get()).data().count;
  const totals = {
    receiptsCash: 0, receiptsInKind: 0, expenses: 0, validatedTransactionCount: 0,
    transferCount: 0, reconciliationCount: 0, accountCount, budgetCount: 0
  };
  await firestore.batch()
    .set(activation, { enabled: true, registerMigrationComplete: true, registerMutationsEnabled: true })
    .set(authorization, { active: true, targets: ["period_" + year] })
    .set(control, { kind: "period", id: year, status: "open", revision: 0, reconciled: true, pendingCount: 0, totals })
    .delete(period).delete(receipt).delete(firestore.doc("financeClosureAudit/" + operationId)).commit();
  const mutate = createStagingFinanceRegister({
    app: writerApp, getFirestore, authorizeMutation: () => true, prepareMutation: ({ payload }) => payload
  });
  const submit = id => mutate({
    actorUid, action: "create", mutations: [{
      collection: "financeTransactions", id,
      payload: { fiscalYear: year, date: year + "-07-01", status: "soumise" }
    }]
  });
  const accepted = ["recette-course-01", "recette-course-02"];
  assert.deepEqual(await Promise.all(accepted.map(submit)), [{ ok: true }, { ok: true }]);
  assert.equal((await control.get()).get("revision"), 2);

  // Simule le rapprochement de ces deux pièces fictives avant de lancer la course.
  const reconciliation = firestore.batch();
  for (const id of accepted) reconciliation.update(firestore.doc("financeTransactions/" + id), { status: "rejetee" });
  await reconciliation.update(control, { reconciled: true, revision: 3 }).commit();
  const id = "recette-course-03";
  const [writeResult, closeResult] = await Promise.all([
    submit(id),
    close({ actorUid, command: { kind: "period", id: year, operationId, expectedRevision: 3 }, businessDate: "2091-01-02" })
  ]);
  assert.notEqual(writeResult.ok, closeResult.ok);
  const [written, sealed, savedReceipt, final] = await firestore.getAll(
    firestore.doc("financeTransactions/" + id), period, receipt, control
  );
  assert.equal(written.exists, writeResult.ok);
  assert.equal(sealed.exists, closeResult.ok);
  assert.equal(savedReceipt.exists, closeResult.ok);
  assert.equal(final.get("revision"), 4);
  assert.equal(final.get("status"), closeResult.ok ? "closed" : "open");
});

test("le registre relit les droits d’équipe et refuse l’autovalidation ou un visa révoqué", async () => {
  const actorUid = "finance-habilitation-recette";
  const actor = firestore.doc("staffAccess/" + actorUid);
  const year = "2095";
  const control = firestore.doc("financeClosureControls/period_" + year);
  const item = id => firestore.doc("financeTransactions/" + id);
  const ownId = "recette-auteur-operation";
  const otherId = "recette-operation-autrui";
  const record = { fiscalYear: year, date: year + "-07-01", status: "soumise" };
  await firestore.batch()
    .set(activation, { registerMutationsEnabled: true })
    .set(actor, { active: true, scopes: ["finance.validate"] })
    .set(control, { kind: "period", id: year, status: "open", revision: 0, reconciled: true })
    .set(item(ownId), { ...record, createdBy: actorUid })
    .set(item(otherId), { ...record, createdBy: "autre-auteur-fictif" }).commit();
  const mutate = createStagingFinanceRegister({
    app: writerApp, getFirestore, prepareMutation: ({ payload }) => payload
  });
  const apply = (action, id, payload, extra) => mutate({ actorUid, action, mutations: [
    { collection: "financeTransactions", id, payload, ...extra }
  ] });
  const validate = id => apply("validate", id, { status: "validee" });
  const refused = { ok: false, reason: "permission_denied" };
  assert.deepEqual(await validate(ownId), refused);
  assert.deepEqual(await apply("create", "recette-droits-insuffisants", record), refused);
  await actor.update({ scopes: ["finance.validate", "finance.control.observe"] });
  assert.deepEqual(await validate(otherId), refused);
  await actor.update({ active: false, scopes: ["finance.manage", "finance.validate"] });
  assert.deepEqual(await validate(otherId), refused);
  assert.equal((await control.get()).get("revision"), 0);
  await actor.update({ active: true });
  assert.deepEqual(await apply("import", "import-sans-mandat", record), refused);
  assert.deepEqual(await apply("rectify", "rectification-sans-mandat", record, { rectifiesId: otherId }), refused);
  assert.deepEqual(await validate(otherId), { ok: true });
  assert.deepEqual(await apply("cancel", otherId, { status: "rejetee" }), refused);
  assert.equal((await item(otherId).get()).get("status"), "validee");
  assert.equal((await control.get()).get("revision"), 1);
});

test("le point d’entrée staging qualifie les neuf voies, le rejeu et les soldes", async () => {
  const year = "2098";
  const author = "auteur-recette-http";
  const reviewer = "valideur-recette-http";
  const project = "wat-connect-staging";
  const url = "https://wat-connect-staging.ongwafaalturathinternational.workers.dev/api/finance/register";
  const handler = createStagingFinanceHttp({
    enabled: true, app: writerApp, getFirestore, serverTimestamp: FieldValue.serverTimestamp,
    now: () => new Date("2098-06-10T12:00:00Z"),
    getAuth: () => ({ async verifyIdToken(token, checkRevoked) {
      assert.equal(checkRevoked, true);
      if (token === "revoked") throw new Error("jeton révoqué");
      return {
        uid: token, email_verified: token !== "unverified",
        aud: token === "wrong-project" ? "wat-connect" : project,
        iss: "https://securetoken.google.com/" + project
      };
    } })
  });
  const period = firestore.doc("financeClosureControls/period_" + year);
  await firestore.batch().set(activation, { registerMutationsEnabled: true, enabled: false })
    .set(period, { kind: "period", id: year, status: "open", revision: 0, reconciled: false })
    .set(firestore.doc("staffAccess/" + author), {
      active: true, scopes: ["finance.manage", "finance.accounts.manage", "finance.budgets.manage", "finance.validate"]
    })
    .set(firestore.doc("staffAccess/" + reviewer), { active: true, scopes: ["finance.validate"] }).commit();

  const send = async (collection, action, id, payload, expectedVersion, actor = author) => {
    const input = { collection, action, id, payload, expectedVersion };
    const actionKey = collection + "." + action;
    const mutationDigest = await hashInstitutionalCommand(input);
    const evidenceDigest = "b".repeat(64);
    const dossierId = actor + "-" + mutationDigest;
    const policyId = "neuf-voies-" + collection + "-" + action;
    const adoptionActId = "adoption-" + policyId;
    const minutesId = "pv-" + policyId;
    const versioned = (kind, id, fields) => [firestore.doc("financeInstitutional" + kind + "/" + id),
      { ...fields, id, verificationStatus: "verified" }];
    // Politique fictive pour isoler la validation des champs des neuf voies.
    await firestore.batch()
      .set(...versioned("Policies", policyId, {
        status: "effective", action: actionKey, revision: 1, adoptionActId,
        effectiveFrom: year + "-01-01", signatures: [], budget: false,
        independentControl: false, technicalReview: false, approvalBody: null
      }))
      .set(...versioned("Decisions", adoptionActId, {
        kind: "adopt_policy", subjectId: policyId, subjectRevision: 1, minutesId, authority: "AGO"
      }))
      .set(...versioned("Minutes", minutesId, { authority: "AGO", decisionIds: [adoptionActId] }))
      .set(...versioned("Dossiers", dossierId, {
        action: actionKey, policyId, revision: 1, actDate: year + "-06-10", evidenceDigest,
        authorUid: "preparateur-recette", executorUid: actor, mutationDigest, proofIds: { signatures: [] }
      })).commit();
    const response = await handler(new Request(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + actor, Origin: "https://localhost" },
      body: JSON.stringify({ ...input, approval: { dossierId, revision: 1, evidenceDigest } })
    }));
    assert.equal(response.headers.get("Access-Control-Allow-Origin"), "https://localhost");
    return { status: response.status, body: await response.json() };
  };
  const get = async (collection, id) => (await firestore.doc(collection + "/" + id).get()).data();
  const version = async (collection, id) => {
    const { seconds, nanoseconds } = (await get(collection, id)).updatedAt;
    return { seconds, nanoseconds };
  };
  const accountData = { name: "Caisse de recette", type: "caisse", openingDate: "2098-01-01", openingBalance: 500, openingReference: "Ouverture fictive" };
  const ok = { status: 200, body: { ok: true } };
  const create = async (collection, id, payload, actor) => {
    const result = await send(collection, "create", id, payload, undefined, actor);
    if (!result.body.ok) return result;
    assert.deepEqual(result.body.receipt, { id, collection, replayed: false });
    return { ...result, body: { ok: true } };
  };
  const cash = "caisse-recette-http";
  const wallet = "portefeuille-recette-http";
  assert.equal((await create("financeAccounts", cash, accountData, "revoked")).status, 401);
  assert.equal((await create("financeAccounts", cash, accountData, "wrong-project")).status, 403);
  assert.equal((await create("financeAccounts", cash, accountData, "unverified")).status, 403);
  assert.equal((await create("financeAccounts", cash, { ...accountData, openingDate: "2098-02-29" })).status, 400);
  assert.deepEqual(await create("financeAccounts", cash, accountData), ok);
  const recovered = await send("financeAccounts", "create", cash, accountData);
  assert.deepEqual(recovered, {
    status: 200, body: { ok: true, receipt: { id: cash, collection: "financeAccounts", replayed: true } }
  });
  assert.equal((await send("financeAccounts", "create", cash, accountData, undefined, reviewer)).status, 403);
  assert.equal((await create("financeAccounts", cash, { ...accountData, openingBalance: 700 })).status, 409);
  assert.deepEqual(await create("financeAccounts", wallet, {
    ...accountData, name: "Portefeuille de recette", type: "mobile_money", openingBalance: 200
  }), ok);
  assert.equal((await period.get()).get("revision"), 2);

  const date = "2098-06-01";
  const transaction = {
    type: "recette", category: "don", amount: 100, date, counterparty: "", reference: "",
    paymentMethod: "especes", accountId: cash, description: "Recette fictive"
  };
  const operation = "operation-recette-http";
  assert.equal((await create("financeTransactions", operation, { ...transaction, createdBy: reviewer })).status, 400);
  assert.equal((await create("financeTransactions", operation, { ...transaction, accountId: wallet })).status, 400);
  assert.deepEqual(await create("financeTransactions", operation, transaction), ok);
  const observed = await version("financeTransactions", operation);
  assert.equal((await send("financeTransactions", "validate", operation, {}, observed)).status, 403);
  assert.equal((await send("financeTransactions", "validate", operation, {}, { ...observed, seconds: observed.seconds + 1 }, reviewer)).status, 409);
  assert.deepEqual(await send("financeTransactions", "validate", operation, {}, observed, reviewer), ok);
  const transfer = "transfert-recette-http";
  assert.deepEqual(await create("financeTransfers", transfer, {
    sourceAccountId: cash, destinationAccountId: wallet, amount: 40, date, reference: "", description: "Virement fictif"
  }), ok);
  assert.deepEqual(await send("financeTransfers", "validate", transfer, {}, await version("financeTransfers", transfer), reviewer), ok);
  assert.equal((await get("financeClosureControls", "account_" + cash)).balance, 560);
  assert.equal((await get("financeClosureControls", "account_" + wallet)).balance, 240);

  const reconciliation = "rapprochement-recette-http";
  assert.deepEqual(await create("financeReconciliations", reconciliation, {
    accountId: cash, date, statementBalance: 565, note: "Écart fictif documenté", reference: "Relevé fictif"
  }), ok);
  const comparison = await get("financeReconciliations", reconciliation);
  assert.deepEqual([comparison.systemBalanceSnapshot, comparison.difference], [560, 5]);
  assert.deepEqual(await send("financeReconciliations", "validate", reconciliation, {},
    await version("financeReconciliations", reconciliation), reviewer), ok);

  const budget = "budget-recette-http";
  assert.deepEqual(await create("financeBudgets", budget, { name: "Budget de travail", year: Number(year), amount: 1000, category: "autre" }), ok);
  assert.equal((await send("financeBudgets", "modify", budget, { amount: 1 }, await version("financeBudgets", budget))).status, 400);
  assert.deepEqual(await send("financeBudgets", "modify", budget, {}, await version("financeBudgets", budget)), ok);
  const projection = (await period.get()).data();
  assert.equal(projection.revision, 10);
  assert.equal(projection.reconciled, false);
  assert.equal(projection.totals.receiptsCash, 100);
  assert.equal(projection.totals.transferCount, 1);
  assert.equal(projection.totals.reconciliationCount, 1);
  assert.equal(projection.totals.budgetCount, 1);
  assert.equal((await firestore.collection("financeRegisterAudit").get()).size, 10);
  assert.equal((await firestore.doc("financePeriods/" + year).get()).exists, false);
  assert.equal((await get("financeMonetaryProjections", "account_" + cash)).values.balance, 560);
  const monetary = firestore.doc("financeMonetaryProjections/period_" + year);
  assert.equal((await monetary.get()).get("mode"), "incremental");
  assert.deepEqual((await monetary.get()).get("counts.values"), {
    pendingCount: projection.pendingCount, validatedTransactionCount: projection.totals.validatedTransactionCount,
    transferCount: projection.totals.transferCount, reconciliationCount: projection.totals.reconciliationCount,
    accountCount: projection.totals.accountCount, budgetCount: projection.totals.budgetCount
  });
  await monetary.update({ "values.expenses": 1 });
  const mismatch = await create("financeBudgets", "budget-ecart-fictif", {
    name: "Cas de dérive", year: Number(year), amount: 100, category: "autre"
  });
  assert.deepEqual(mismatch, { status: 409, body: { ok: false, reason: "aggregate_mismatch" } });
  assert.equal((await period.get()).get("revision"), 10);
  assert.equal((await firestore.doc("financeBudgets/budget-ecart-fictif").get()).exists, false);
  await monetary.update({ "values.expenses": 0, "counts.values.budgetCount": 99 });
  const wrongCount = await create("financeBudgets", "budget-decompte-ecart", {
    name: "Cas de décompte divergent", year: Number(year), amount: 100, category: "autre"
  });
  assert.deepEqual(wrongCount, { status: 409, body: { ok: false, reason: "aggregate_mismatch" } });
  assert.equal((await period.get()).get("revision"), 10);
  assert.equal((await firestore.doc("financeBudgets/budget-decompte-ecart").get()).exists, false);
});

test("le recalcul refuse le dépassement de volume sans écriture partielle", async t => {
  const year = "2099";
  const date = year + "-01-01";
  const id = "compte-caisse-volume-fictif";
  const period = firestore.doc("financeClosureControls/period_" + year);
  const account = firestore.doc("financeClosureControls/account_" + id);
  await firestore.batch()
    .set(activation, { registerMutationsEnabled: true, enabled: false })
    .set(period, { kind: "period", id: year, status: "open", revision: 0, reconciled: false })
    .set(account, { kind: "account", id, status: "open", revision: 0, reconciled: false })
    .set(firestore.doc("financeAccounts/" + id), { openingDate: date, status: "actif", openingBalance: 300 })
    .commit();

  const mutate = createStagingFinanceRegister({
    app: writerApp, getFirestore, authorizeMutation: () => true,
    prepareMutation: ({ payload }) => payload,
    recalculateControl: recalculateFinanceControl,
    serverTimestamp: FieldValue.serverTimestamp
  });
  const record = { fiscalYear: year, accountId: id, date, status: "validee", type: "recette", amount: 2, paymentMethod: "especes" };
  const collection = "financeTransactions";
  const entry = key => firestore.doc(collection + "/" + key);
  const submit = key => mutate({
    actorUid: "agent-volume-fictif", action: "create", asOfDate: date,
    mutations: [{ collection, id: key, payload: { ...record, status: "soumise" }, creationHash: "a".repeat(64) }]
  });
  const timed = async (label, run) => {
    const start = performance.now();
    const result = await run();
    t.diagnostic(label + " : " + Math.round(performance.now() - start) + " ms");
    return result;
  };
  const seed = async (offset, count) => {
    const batch = firestore.batch();
    for (let i = offset; i < offset + count; i++) batch.create(entry("volume-source-" + i), record);
    await batch.commit();
  };

  assert.equal((await timed("Finance à vide", () => submit("volume-initial"))).ok, true);
  await seed(0, 99);
  assert.equal((await timed("Finance à 100 pièces", () => submit("volume-intermediaire"))).ok, true);
  await seed(99, 397);
  const last = await timed("Finance à 498 pièces, deux créations concurrentes", () => Promise.all([
    submit("volume-parallele-a"), submit("volume-parallele-b")
  ]));
  assert.deepEqual(last.map(item => item.ok), [true, true]);
  assert.equal((await period.get()).get("revision"), 4);
  assert.equal((await account.get()).get("balance"), 1292);
  assert.equal((await account.get()).get("pendingCount"), 4);

  const rejected = "volume-depasse-fictif";
  assert.deepEqual(await timed("Finance à 500 pièces, ajout refusé", () => submit(rejected)),
    { ok: false, reason: "register_capacity" });
  assert.equal((await entry(rejected).get()).exists, false);
  assert.equal((await firestore.doc("financeRegisterReceipts/" + collection + "_" + rejected).get()).exists, false);
  assert.equal((await firestore.collection("financeRegisterAudit").where("actorUid", "==", "agent-volume-fictif").get()).size, 4);
  assert.equal((await period.get()).get("revision"), 4);
  assert.equal((await account.get()).get("revision"), 4);
  assert.equal((await account.get()).get("reconciled"), false);
});

test("la passerelle exige un acte vérifié et distingue deux créations identiques du rejeu", async () => {
  const year = "2100";
  const uid = "executeur-institutionnel-fictif";
  const issuer = "https://securetoken.google.com/wat-connect-staging";
  const url = "https://wat-connect-staging.ongwafaalturathinternational.workers.dev/api/finance/register";
  const actDate = year + "-06-10";
  const collection = "financeAccounts";
  const action = collection + ".create";
  const evidenceDigest = "7".repeat(64);
  const period = firestore.doc("financeClosureControls/period_" + year);
  const handler = createStagingFinanceHttp({
    enabled: true, technicalOnly: true, app: writerApp, getFirestore, serverTimestamp: FieldValue.serverTimestamp,
    now: () => new Date(actDate + "T12:00:00Z"),
    getAuth: () => ({ verifyIdToken: async () => ({ uid, email_verified: true, aud: "wat-connect-staging", iss: issuer }) })
  });
  const batch = firestore.batch()
    .set(activation, { registerMutationsEnabled: true, enabled: false })
    .set(period, { kind: "period", id: year, status: "open", reconciled: false, revision: 0 })
    .set(firestore.doc("staffAccess/" + uid), { active: true, scopes: ["finance.accounts.manage"] });
  const ref = (kind, id) => firestore.doc("financeInstitutional" + kind + "/" + id);
  const put = (kind, id, fields) => batch.set(ref(kind, id), { ...fields, id, verificationStatus: "verified" });
  const decision = (id, kind, subjectId, subjectUid) => {
    const minutesId = "pv-" + id;
    put("Decisions", id, { kind, subjectId, subjectRevision: 1, subjectUid, minutesId, authority: "AGO" });
    put("Minutes", minutesId, { authority: "AGO", decisionIds: [id] });
  };
  const policyId = "politique-passerelle-fictive";
  const adoptionActId = "adoption-passerelle-fictive";
  put("Policies", policyId, {
    status: "effective", revision: 1, action, adoptionActId,
    effectiveFrom: year + "-01-01", signatures: ["presidence", "tresorerie"],
    budget: false, technicalReview: false, independentControl: false, approvalBody: null
  });
  decision(adoptionActId, "adopt_policy", policyId, "organe-fictif");
  for (const role of ["presidence", "tresorerie"]) {
    const actorUid = "titulaire-" + role;
    const mandateId = "mandat-passerelle-" + role;
    const authorityActId = "acte-" + mandateId;
    put("Mandates", mandateId, {
      holderUid: actorUid, function: role, revision: 1, authorityActId, scopes: [action],
      exclusions: [], recused: false, startsOn: year + "-01-01", endsOn: year + "-12-31"
    });
    decision(authorityActId, "grant_mandate", mandateId, actorUid);
  }
  const payload = {
    name: "Caisse fictive", type: "caisse", openingDate: year + "-01-01", openingBalance: 0, openingReference: "Acte fictif"
  };
  const command = async id => {
    const body = { collection, action: "create", id, payload };
    const dossierId = "dossier-" + id;
    const signatures = [];
    for (const role of ["presidence", "tresorerie"]) {
      const proofId = id + "-" + role;
      signatures.push(proofId);
      put("Proofs", proofId, {
        proofId, function: role, actorUid: "titulaire-" + role, dossierId,
        mandateId: "mandat-passerelle-" + role, revision: 1, evidenceDigest, kind: "signature", recordedOn: actDate
      });
    }
    put("Dossiers", dossierId, {
      action, policyId, actDate, evidenceDigest, proofIds: { signatures },
      authorUid: "preparateur-fictif", executorUid: uid, mutationDigest: await hashInstitutionalCommand(body), revision: 1
    });
    return { ...body, approval: { dossierId, revision: 1, evidenceDigest } };
  };
  const first = await command("caisse-passerelle-un");
  const second = await command("caisse-passerelle-deux");
  await batch.commit();
  const oldCount = (await firestore.collection(collection).where("openingDate", "<=", year + "-12-31").count().get()).data().count;
  const send = async input => {
    const response = await handler(new Request(url, {
      method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer fictif" }, body: JSON.stringify(input)
    }));
    return [response.status, await response.json()];
  };
  const denied = [403, { ok: false, reason: "institutional_approval_required" }];
  assert.deepEqual(await send({ ...first, approval: undefined }), denied);
  assert.deepEqual(await send({ ...second, approval: first.approval }), denied);
  assert.deepEqual(await send({ ...first, payload: { ...payload, openingBalance: 10 } }), denied);
  assert.equal((await period.get()).get("revision"), 0);
  assert.deepEqual(await send(first), [200, { ok: true, receipt: { collection, id: first.id, replayed: false } }]);
  assert.deepEqual(await send(first), [200, { ok: true, receipt: { collection, id: first.id, replayed: true } }]);
  assert.deepEqual(await send(second), [200, { ok: true, receipt: { collection, id: second.id, replayed: false } }]);
  await ref("Mandates", "mandat-passerelle-tresorerie").update({ revokedOn: actDate });
  assert.deepEqual(await send(first), denied);
  assert.equal((await period.get()).get("revision"), 2);
  assert.equal((await period.get()).get("totals.accountCount"), oldCount + 2);
  const audits = await firestore.collection("financeRegisterAudit").where("actorUid", "==", uid).get();
  assert.deepEqual(audits.docs.map(doc => doc.get("approvals")[0].dossierId).sort(),
    [first.approval.dossierId, second.approval.dossierId].sort());
});

test("la reconstruction isole les écarts sur la révision exacte sans valider la clôture", async () => {
  const id = "compte-reconstruction-fictif";
  const actorUid = "controle-reconstruction-fictif";
  const year = "2101";
  const asOfDate = year + "-06-10";
  const register = firestore.doc("financeAccounts/" + id);
  const control = firestore.doc("financeClosureControls/account_" + id);
  const proof = firestore.doc("staffAccess/" + actorUid);
  const state = {
    kind: "account", id, status: "open", revision: 4, reconciled: false,
    asOfDate, balance: 999, pendingCount: 0, futureCount: 0
  };
  await firestore.batch()
    .set(proof, { active: true, scopes: ["finance.control.observe"] })
    .set(register, { type: "mobile_money", status: "actif", openingDate: year + "-01-01", openingBalance: 20 })
    .set(control, state)
    .set(firestore.doc("financeMonetaryProjections/account_" + id), {
      kind: "account", id, revision: 4, asOfDate, format: 1, values: { balance: 40 }
    })
    .set(firestore.doc("financeTransactions/mouvement-reconstruction-fictif"), {
      accountId: id, fiscalYear: year, date: asOfDate,
      type: "recette", amount: 10, status: "validee", paymentMethod: "especes"
    }).commit();
  const rebuild = createFinanceRebuild({
    app: writerApp, getFirestore, serverTimestamp: FieldValue.serverTimestamp,
    async authorizeRebuild({ actorUid, readDocument }) {
      const staff = await readDocument("staffAccess/" + actorUid);
      return staff?.active === true && staff.scopes.includes("finance.control.observe");
    }
  });
  const request = { actorUid, kind: "account", id, expectedRevision: 4, asOfDate };
  assert.deepEqual(await rebuild({ ...request, expectedRevision: 3 }), { ok: false, reason: "revision_changed" });
  const result = await rebuild(request);
  assert.equal(result.ok, true);
  assert.equal(result.revision, 4);
  assert.deepEqual(result.differences, ["balance"]);
  assert.deepEqual(result.projection, { asOfDate, balance: 30, futureCount: 0, pendingCount: 0 });
  assert.deepEqual(result.monetary, { state: "diverged", differences: ["balance"] });
  assert.deepEqual(result.comparison.review.control.mismatched,["balance"]);
  assert.deepEqual(result.comparison.review.incremental.mismatched,["balance"]);
  assert.ok(result.comparison.review.incremental.unavailable.includes("pendingCount"));
  assert.equal(result.comparison.supportType, "mobile_money");
  assert.equal(result.comparison.supportId, id);
  assert.equal(result.comparison.period, year);
  assert.equal(result.comparison.revision, 4);
  assert.deepEqual(result.comparison.parity, {
    control: { amounts: "diverged", counts: "matches" },
    incremental: { amounts: "diverged", counts: "incomplete" }
  });
  assert.deepEqual(result.comparison.rows.find(row => row.field === "balance"), {
    field: "balance", unit: "XOF",
    control: { expected: 30, observed: 999, difference: "969", reason: "value_mismatch" },
    incremental: { expected: 30, observed: 40, difference: "10", reason: "value_mismatch" }
  });
  assert.deepEqual(result.comparison.rows.find(row => row.field === "pendingCount"), {
    field: "pendingCount", unit: "count",
    control: { expected: 0, observed: 0, difference: "0", reason: "matches" },
    incremental: { expected: 0, observed: null, difference: null, reason: "not_covered" }
  });
  assert.deepEqual((await control.get()).data(), state);
  const record = await firestore.doc("financeRegisterRebuilds/" + result.reportId).get();
  assert.deepEqual(record.get("differences"), ["balance"]);
  assert.deepEqual(record.get("comparison"), result.comparison);
  const later = await rebuild({ ...request, asOfDate: year + "-06-11" });
  const laterBalance = later.comparison.rows.find(row => row.field === "balance");
  assert.deepEqual(later.comparison.parity, {
    control: { amounts: "incomplete", counts: "incomplete" },
    incremental: { amounts: "incomplete", counts: "incomplete" }
  });
  assert.deepEqual(laterBalance.control, { expected: 30, observed: null, difference: null, reason: "date_mismatch" });
  assert.deepEqual(laterBalance.incremental, { expected: 30, observed: null, difference: null, reason: "projection_stale" });
  await firestore.doc("financeMonetaryProjections/account_" + id).update({
    counts: { format: 1, values: { pendingCount: 1, futureCount: 0 } }
  });
  const withCounts = await rebuild(request);
  assert.deepEqual(withCounts.comparison.rows.find(row => row.field === "pendingCount").incremental,
    { expected: 0, observed: 1, difference: "1", reason: "value_mismatch" });
  const incremental = firestore.doc("financeMonetaryProjections/account_" + id);
  await incremental.update({ values: { balance: 30 }, counts: { format: 1, values: { pendingCount: 0 } } });
  const partial = await rebuild(request);
  assert.deepEqual(partial.comparison.parity.incremental, { amounts: "matches", counts: "incomplete" });
  await incremental.update({ "counts.values.futureCount": 0 });
  const complete = await rebuild(request);
  assert.deepEqual(complete.comparison.parity.incremental, { amounts: "matches", counts: "matches" });
  assert.deepEqual((await control.get()).data(), state);
  await proof.update({ active: false });
  assert.deepEqual(await rebuild(request), { ok: false, reason: "permission_denied" });
  assert.equal((await firestore.collection("financeRegisterRebuilds").where("id", "==", id).get()).size, 5);
});
