import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { initializeApp, deleteApp } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { createStagingDistributionRegister } from "../workers/field-api/src/distribution-register.mjs";

function seedReviewedRequest(db, batch, { reference, projectId, programId, maximumUnits }) {
  return batch
    .set(db.doc("projects/" + projectId), { programId })
    .set(db.doc("fieldDistributionRequests/" + reference), {
      reference, projectId, programId, maximumUnits, revision: 1, status: "approved",
      preparedBy: "agent-accueil-fictif", reviewedBy: "controle-demande-fictif"
    })
    .set(db.doc("fieldDistributionRequestBalances/" + reference), { projectId, programId, distributed: 0 });
}

test("le rapport Terrain reconstitue 500 mouvements et refuse 501 sans rendre de total tronqué", async () => {
  const app = initializeApp({ projectId: "wat-connect-staging" }, "terrain-rapport-frontiere");
  try {
    const getRecipeDatabase = app => getFirestore(app, "terrain-rapport-frontiere");
    const db = getRecipeDatabase(app);
    const projectId = "projet-frontiere-fictif";
    const programId = "programme-frontiere-fictif";
    const lotId = "lot-frontiere-fictif";
    const actorUid = "controleur-frontiere-fictif";
    const lot = db.doc("fieldStockLots/" + lotId);
    const initial = 600;
    const openingRevision = 1;
    await db.batch().set(db.doc("projects/" + projectId), { programId })
      .set(lot, { projectId, openingRevision, revision: 501, received: initial, remaining: 100 }).commit();
    function insertMovement(batch, index) {
      const reference = index.toString(16).padStart(64, "0");
      return batch.create(db.doc("fieldStockMovements/" + reference), {
        type: "distribution", projectId, lotId, units: 1, revision: openingRevision + index,
        remaining: initial - index, actorUid, at: FieldValue.serverTimestamp()
      });
    }
    for (const offset of [0, 250]) {
      const batch = db.batch();
      for (let index = offset + 1; index <= offset + 250; index += 1) insertMovement(batch, index);
      await batch.commit();
    }
    const register = createStagingDistributionRegister({
      app, getFirestore: getRecipeDatabase, authorize: () => false,
      authorizeReport: actor => actor.actorUid === actorUid && actor.projectId === projectId,
      serverTimestamp: FieldValue.serverTimestamp,
      receiptKey: await crypto.subtle.generateKey({ name: "HMAC", hash: "SHA-256" }, false, ["sign"])
    });
    const input = { actorUid, projectId, lotId, expectedRevision: 501 };
    const expected = { ok: true, projectId, programId, lotId, revision: 501, initial,
      distributed: 500, returned: 0, remaining: 100, movementCount: 500 };
    assert.deepEqual(await register.report(input), expected);
    assert.deepEqual(await register.report(input), expected);
    const extra = insertMovement(db.batch(), 501);
    await extra.commit();
    assert.deepEqual(await register.report(input), { ok: false, reason: "report_limit_exceeded" });
    await lot.update({ revision: 502, remaining: 99 });
    assert.deepEqual(await register.report({ ...input, expectedRevision: 502 }), { ok: false, reason: "report_limit_exceeded" });
    assert.equal((await db.collection("fieldStockMovements").where("lotId", "==", lotId).get()).size, 501);
    assert.equal((await lot.get()).get("remaining"), 99);
  } finally {
    await deleteApp(app);
  }
});

test("la distribution terrain de deux unités garde huit en stock et conserve un reçu unique", async () => {
  const app = initializeApp({ projectId: "wat-connect-staging" }, "terrain-distribution-fictive");
  try {
    const db = getFirestore(app);
    const actorUid = "agent-terrain-fictif";
    const projectId = "projet-de-distribution-fictif";
    const programId = "programme-distribution-fictif";
    const trackingRef = "dossier-assiste-confidentiel-fictif";
    const lotId = "lot-de-dix-fictif";
    const lot = db.doc("fieldStockLots/" + lotId);
    const access = db.doc("fieldTestAccess/" + actorUid);
    await seedReviewedRequest(db, db.batch(), { reference: trackingRef, projectId, programId, maximumUnits: 9 })
      .set(lot, { projectId, status: "open", received: 10, remaining: 10, revision: 1 })
      .set(access, { active: true, projectId })
      .set(db.doc("fieldTestEligibility/" + trackingRef), { active: true, projectId })
      .commit();
    const receiptKey = await crypto.subtle.generateKey({ name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const distribute = createStagingDistributionRegister({
      app, getFirestore, receiptKey, serverTimestamp: FieldValue.serverTimestamp,
      async authorize({ actorUid: actor, projectId: project, trackingRef: reference, read }) {
        const grant = await read("fieldTestAccess/" + actor);
        if (grant?.active !== true || grant.projectId !== project) return false;
        const eligibility = await read("fieldTestEligibility/" + reference);
        return eligibility?.active === true && eligibility.projectId === project;
      }
    });
    const input = { actorUid, lotId, units: 2, trackingRef, expectedRevision: 1, expectedRequestRevision: 1,
      operationId: "a87160d1-1f0a-4d4c-92b0-63e79f5322bc" };
    assert.deepEqual(await distribute({ ...input, actorUid: "hors-perimetre" }), { ok: false, reason: "permission_denied" });
    assert.deepEqual(await distribute({ ...input, trackingRef: "inconnu" }), { ok: false, reason: "permission_denied" });
    const request = db.doc("fieldDistributionRequests/" + trackingRef);
    const balance = db.doc("fieldDistributionRequestBalances/" + trackingRef);
    await request.update({ reviewedBy: "agent-accueil-fictif" });
    assert.deepEqual(await distribute(input), { ok: false, reason: "permission_denied" });
    await request.update({ reviewedBy: "controle-demande-fictif" });
    const first = await distribute(input);
    assert.equal(first.ok, true);
    assert.equal(first.remaining, 8);
    assert.equal(first.revision, 2);
    assert.deepEqual(await distribute(input), { ...first, replayed: true });
    assert.equal((await balance.get()).get("distributed"), 2);
    assert.deepEqual(await distribute({ ...input, units: 3 }), { ok: false, reason: "operation_conflict" });
    const next = { ...input, operationId: "b87160d1-1f0a-4d4c-92b0-63e79f5322bc" };
    assert.deepEqual(await distribute(next), { ok: false, reason: "revision_conflict" });
    assert.deepEqual(await distribute({ ...next, expectedRevision: 2, expectedRequestRevision: 0 }),
      { ok: false, reason: "request_revision_conflict" });
    assert.deepEqual(await distribute({ ...next, expectedRevision: 2, units: 9 }), { ok: false, reason: "stock_insufficient" });
    const history = await db.doc("fieldStockMovements/" + first.receiptReference).get();
    assert.equal(history.get("remaining"), 8);
    assert.doesNotMatch(JSON.stringify(history.data()), /dossier-assiste-confidentiel/);
    assert.doesNotMatch(JSON.stringify(first), /dossier-assiste-confidentiel|agent-terrain/);
    assert.equal((await lot.get()).get("remaining"), 8);
    const [left, right] = await Promise.all([
      distribute({ ...next, expectedRevision: 2, units: 7 }),
      distribute({ ...next, operationId: "c87160d1-1f0a-4d4c-92b0-63e79f5322bc", expectedRevision: 2, units: 7 })
    ]);
    const attempts = [left, right];
    assert.equal(attempts.filter(result => result.ok).length, 1);
    assert.equal(attempts.find(result => !result.ok)?.reason, "revision_conflict");
    assert.equal((await lot.get()).get("remaining"), 1);
    assert.equal((await balance.get()).get("distributed"), 9);
    const extra = { ...next, units: 1, expectedRevision: 3, operationId: "d87160d1-1f0a-4d4c-92b0-63e79f5322bc" };
    assert.deepEqual(await distribute(extra), { ok: false, reason: "request_units_insufficient" });
    await request.update({ status: "withdrawn", revision: 2 });
    assert.deepEqual(await distribute(input), { ok: false, reason: "permission_denied" });
    await request.update({ status: "approved", revision: 3 });
    await access.update({ active: false });
    assert.deepEqual(await distribute(input), { ok: false, reason: "permission_denied" });
    assert.equal((await db.collection("fieldStockMovements").where("lotId", "==", lotId).get()).size, 2);
  } finally {
    await deleteApp(app);
  }
});

test("F27-06 : un retour documenté rapproche le stock de 20 à 13 puis à 15", async () => {
  const app = initializeApp({ projectId: "wat-connect-staging" }, "terrain-retour-work-f27-06");
  try {
    // Les scénarios Finance qui ouvrent un compte révisent tous les exercices
    // futurs de leur base. Ce scénario possède sa propre base dans l'émulateur.
    const scenarioFirestore = app => getFirestore(app, "terrain-finance-recette");
    const db = scenarioFirestore(app);
    const actorUid = "agent-logistique-f27";
    const projectId = "programme-f27";
    const lotId = "stock-f27-20";
    const trackingRef = "dossier-f27-confidentiel";
    const stock = db.doc("fieldStockLots/" + lotId);
    const access = db.doc("fieldReturnTestRights/" + actorUid);
    const verifier = "controleur-retour-f27";
    const reviewAccess = db.doc("fieldReturnTestReviewRights/" + verifier);
    const originals = new Map();
    let duringRead;
    await seedReviewedRequest(db, db.batch(), { reference: trackingRef, projectId, programId: "programme-parent-f27", maximumUnits: 7 })
      .set(stock, { projectId, status: "open", received: 20, remaining: 20, openingRevision: 1, revision: 1 })
      .set(reviewAccess, { active: true, projectId })
      .set(access, { active: true, projectId }).commit();
    const distribute = createStagingDistributionRegister({
      app, getFirestore: scenarioFirestore,
      receiptKey: await crypto.subtle.generateKey({ name: "HMAC", hash: "SHA-256" }, false, ["sign"]),
      serverTimestamp: FieldValue.serverTimestamp,
      async authorize({ actorUid: actor, projectId: project, read }) {
        const grant = await read("fieldReturnTestRights/" + actor);
        return grant?.active === true && grant.projectId === project;
      },
      async authorizeReturn({ actorUid: actor, projectId: project, read }) {
        const grant = await read("fieldReturnTestRights/" + actor);
        return grant?.active === true && grant.projectId === project;
      },
      async authorizeProofReview({ actorUid: actor, projectId: project, read }) {
        const grant = await read("fieldReturnTestReviewRights/" + actor);
        return grant?.active === true && grant.projectId === project;
      },
      async readProofOriginal({ proofRef, revision }) {
        await duringRead?.();
        return originals.get(proofRef + "_" + revision);
      },
      async authorizeReport({ actorUid: actor, projectId: project, read }) {
        const grant = await read("fieldReturnTestRights/" + actor);
        return grant?.active === true && grant.projectId === project;
      },
      async authorizeFinanceReconciliation({ actorUid: actor, projectId: project, read }) {
        const grant = await read("fieldFinanceTestRights/" + actor);
        return grant?.active === true && grant.projectId === project;
      },
      async authorizeFinanceLink({ actorUid: actor, projectId: project, movementReference, financeId, evidenceRef,
        fiscalYear, financeRevision, amountXof, read }) {
        const grant = await read("fieldFinanceTestLinkRights/" + actor);
        const reviewed = await read("fieldFinanceTestReviewedEvidence/" + movementReference);
        return grant?.active === true && grant.projectId === project && reviewed?.projectId === project &&
          reviewed.financeId === financeId && reviewed.evidenceRef === evidenceRef && reviewed.fiscalYear === fiscalYear &&
          reviewed.financeRevision === financeRevision && reviewed.amountXof === amountXof;
      }
    });
    const initial = { actorUid, lotId, trackingRef, units: 7, expectedRevision: 1, expectedRequestRevision: 1,
      operationId: "11111111-1111-4111-8111-111111111111" };
    const distributed = await distribute(initial);
    assert.equal(distributed.remaining, 13);
    assert.deepEqual(await distribute(initial), { ...distributed, replayed: true });
    assert.deepEqual(await distribute({ ...initial, units: 14, expectedRevision: 2, operationId: "22222222-2222-4222-8222-222222222222" }),
      { ok: false, reason: "stock_insufficient" });
    const distributionReference = distributed.receiptReference;
    const proof = "retour-documente-f27";
    const original = Buffer.from("Retour fictif de deux unités");
    const deposit = async (reference, revision, units, bytes) => {
      const file = reference + "_" + revision;
      originals.set(file, bytes);
      await db.batch()
        .set(db.doc("fieldReturnProofHeads/" + reference), { revision })
        .create(db.doc("fieldReturnProofVersions/" + file), {
          reference, revision, projectId, lotId, distributionReference, units, submittedBy: actorUid,
          digest: createHash("sha256").update(bytes).digest("hex")
        }).commit();
    };
    const verify = (proofRef, revision = 1, actorUid = verifier) => distribute.verifyReturnProof({ actorUid, proofRef, revision });
    const restore = { actorUid, lotId, distributionReference, proofRef: proof, proofRevision: 1, units: 2, expectedRevision: 2,
      operationId: "33333333-3333-4333-8333-333333333333" };
    assert.deepEqual(await distribute.returnUnits(restore), { ok: false, reason: "proof_unverified" });
    await deposit(proof, 1, 2, original);
    assert.deepEqual(await verify(proof, 1, actorUid), { ok: false, reason: "permission_denied" });
    originals.set(proof + "_1", Buffer.from("Autre scan fictif"));
    assert.deepEqual(await verify(proof), { ok: false, reason: "proof_changed" });
    originals.set(proof + "_1", original);
    duringRead = () => reviewAccess.update({ active: false });
    assert.deepEqual(await verify(proof), { ok: false, reason: "permission_denied" });
    duringRead = undefined;
    await reviewAccess.update({ active: true });
    assert.deepEqual(await distribute.returnUnits(restore), { ok: false, reason: "proof_unverified" });
    assert.deepEqual(await verify(proof), { ok: true, replayed: false });
    assert.deepEqual(await verify(proof), { ok: true, replayed: true });
    const proofRecord = db.doc("fieldReturnProofVersions/" + proof + "_1");
    await proofRecord.update({ units: 3 });
    assert.deepEqual(await verify(proof), { ok: false, reason: "proof_changed" });
    assert.deepEqual(await distribute.returnUnits(restore), { ok: false, reason: "proof_unverified" });
    await proofRecord.update({ units: 2 });
    const returned = await distribute.returnUnits(restore);
    assert.equal(returned.remaining, 15);
    assert.equal(returned.revision, 3);
    assert.deepEqual(await distribute({ ...initial, units: 1, expectedRevision: 3,
      operationId: "66666666-6666-4666-8666-666666666666" }), { ok: false, reason: "request_units_insufficient" });
    assert.equal((await db.doc("fieldDistributionRequestBalances/" + trackingRef).get()).get("distributed"), 7);
    assert.equal((await db.collection("fieldDistributionReceipts").where("lotId", "==", lotId).get()).size, 1);
    assert.equal((await stock.get()).get("remaining"), 15);
    assert.deepEqual(await distribute.returnUnits(restore), { ...returned, replayed: true });
    assert.deepEqual(await distribute.returnUnits({ ...restore, expectedRevision: 3,
      operationId: "44444444-4444-4444-8444-444444444444" }), { ok: false, reason: "proof_already_used" });
    const alias = "autre-reference-meme-original";
    await deposit(alias, 1, 2, original);
    assert.equal((await verify(alias)).ok, true);
    assert.deepEqual(await distribute.returnUnits({ ...restore, proofRef: alias, expectedRevision: 3,
      operationId: "77777777-7777-4777-8777-777777777777" }), { ok: false, reason: "proof_already_used" });
    const largerProof = "retour-trop-important";
    await deposit(largerProof, 1, 6, Buffer.from("Autre retour fictif de six unités"));
    assert.equal((await verify(largerProof)).ok, true);
    await deposit(largerProof, 2, 6, Buffer.from("Révision du retour fictif de six unités"));
    assert.deepEqual(await distribute.returnUnits({ ...restore, expectedRevision: 3, proofRef: largerProof, units: 6,
      operationId: "55555555-5555-4555-8555-555555555555" }), { ok: false, reason: "proof_unverified" });
    assert.equal((await verify(largerProof, 2)).ok, true);
    assert.deepEqual(await distribute.returnUnits({ ...restore, expectedRevision: 3, proofRef: largerProof, units: 6,
      proofRevision: 2, operationId: "55555555-5555-4555-8555-555555555555" }), { ok: false, reason: "return_exceeds_distribution" });
    assert.equal((await stock.get()).get("remaining"), 15);
    const source = await db.doc("fieldStockMovements/" + distributionReference).get();
    const trace = await db.doc("fieldStockMovements/" + returned.receiptReference).get();
    assert.equal(source.get("remaining"), 13);
    assert.equal(trace.get("type"), "return");
    assert.equal(trace.get("distributionReference"), distributionReference);
    assert.doesNotMatch(JSON.stringify(trace.data()), /dossier-f27-confidentiel|retour-documente-f27/);
    const reportInput = { actorUid, projectId, lotId, expectedRevision: 3 };
    const report = await distribute.report(reportInput);
    assert.deepEqual(report, { ok: true, projectId, programId: "programme-parent-f27", lotId, revision: 3,
      initial: 20, distributed: 7, returned: 2, remaining: 15, movementCount: 2 });
    assert.doesNotMatch(JSON.stringify(report), /agent-logistique|dossier-f27|retour-documente/);
    const reconciliation = { actorUid, projectId, movementReference: distributionReference };
    assert.deepEqual(await distribute.reconcileFinance(reconciliation), { ok: false, reason: "permission_denied" });
    const financeGrant = db.doc("fieldFinanceTestRights/" + actorUid);
    await financeGrant.set({ active: true, projectId });
    assert.equal((await distribute.reconcileFinance(reconciliation)).status, "unlinked");
    const financeId = "operation-fictive-f27";
    const finance = db.doc("financeTransactions/" + financeId);
    const period = db.doc("financeClosureControls/period_2097");
    const linkGrant = db.doc("fieldFinanceTestLinkRights/" + actorUid);
    const reviewed = db.doc("fieldFinanceTestReviewedEvidence/" + distributionReference);
    const proposal = { ...reconciliation, financeId, stockRevision: 2, financeRevision: 8 };
    await db.batch()
      .create(finance, { projectId, fiscalYear: "2097", status: "validee", evidenceRef: "piece-privee-f27",
        amount: 31500, counterparty: "tiers-fictif-prive" })
      .create(period, { kind: "period", id: "2097", status: "open", revision: 8 }).commit();
    assert.equal((await distribute.linkFinance(proposal)).reason, "permission_denied");
    await linkGrant.create({ active: true, projectId });
    assert.equal((await distribute.linkFinance(proposal)).reason, "permission_denied");
    await reviewed.create({ projectId, financeId, evidenceRef: "piece-privee-f27", fiscalYear: "2097",
      financeRevision: 8, amountXof: 31500 });
    assert.equal((await distribute.linkFinance({ ...proposal, financeRevision: 7 })).reason, "finance_revision_changed");
    const links = await Promise.all([distribute.linkFinance(proposal), distribute.linkFinance(proposal)]);
    assert.equal(links.filter(result => result.ok && !result.replayed).length, 1);
    assert.equal(links.filter(result => result.ok && result.replayed).length, 1, JSON.stringify(links));
    assert.equal((await period.get()).get("revision"), 8);
    assert.equal((await stock.get()).get("revision"), 3);
    await linkGrant.update({ active: false });
    assert.equal((await distribute.linkFinance(proposal)).reason, "permission_denied");
    const matched = await distribute.reconcileFinance(reconciliation);
    assert.deepEqual(matched, { ok: true, status: "matched", movementReference: distributionReference, stockRevision: 2,
      movementType: "distribution", units: 7, fiscalYear: "2097", financeRevision: 8, financeId, amountXof: 31500 });
    assert.doesNotMatch(JSON.stringify(matched), /piece-privee|tiers-fictif|dossier-f27/);
    await finance.update({ projectId: "autre-projet" });
    assert.equal((await distribute.reconcileFinance(reconciliation)).reason, "reconciliation_mismatch");
    await finance.update({ projectId });
    await db.batch().update(period, { revision: 9 }).update(finance, { amount: 32000 }).commit();
    assert.equal((await distribute.reconcileFinance(reconciliation)).reason, "finance_revision_changed");
    const nextProposal = { ...proposal, financeRevision: 9 };
    await linkGrant.update({ active: true });
    assert.equal((await distribute.linkFinance(nextProposal)).reason, "permission_denied");
    await reviewed.update({ financeRevision: 9 });
    assert.equal((await distribute.linkFinance(nextProposal)).reason, "permission_denied");
    await reviewed.update({ amountXof: 32000 });
    const renewals = await Promise.all([distribute.linkFinance(nextProposal), distribute.linkFinance(nextProposal)]);
    assert.equal(renewals.filter(result => result.ok && !result.replayed).length, 1);
    assert.equal(renewals.filter(result => result.ok && result.replayed).length, 1);
    assert.deepEqual(await distribute.reconcileFinance(reconciliation), { ...matched, financeRevision: 9, amountXof: 32000 });
    const binding = db.doc("fieldFinanceReconciliationLinks/" + distributionReference);
    assert.equal((await binding.get()).get("financeRevision"), 8);
    assert.equal((await binding.get()).get("reviewedFinanceRevision"), 9);
    const reviews = await binding.collection("reviews").get();
    assert.equal(reviews.size, 1);
    assert.equal(reviews.docs[0].get("amountXof"), 32000);
    assert.equal((await period.get()).get("revision"), 9);
    assert.equal((await stock.get()).get("revision"), 3);
    await period.update({ revision: 10 });
    assert.equal((await distribute.reconcileFinance(reconciliation)).reason, "finance_revision_changed");
    await access.update({ active: false });
    assert.equal((await distribute.reconcileFinance(reconciliation)).reason, "permission_denied");
    await access.update({ active: true });
    await financeGrant.update({ active: false });
    assert.equal((await distribute.reconcileFinance(reconciliation)).reason, "permission_denied");
    assert.deepEqual(await distribute.report({ ...reportInput, expectedRevision: 2 }),
      { ok: false, reason: "revision_conflict" });
    assert.deepEqual(await distribute.report({ ...reportInput, projectId: "autre-projet" }),
      { ok: false, reason: "permission_denied" });
    await stock.update({ remaining: 16 });
    assert.deepEqual(await distribute.report(reportInput), { ok: false, reason: "stock_mismatch" });
    await stock.update({ remaining: 15, revision: 502 });
    assert.deepEqual(await distribute.report({ ...reportInput, expectedRevision: 502 }),
      { ok: false, reason: "report_limit_exceeded" });
    await stock.update({ revision: 3 });
    await access.update({ active: false });
    assert.deepEqual(await distribute.report(reportInput), { ok: false, reason: "permission_denied" });
    assert.deepEqual(await distribute.returnUnits(restore), { ok: false, reason: "permission_denied" });
    assert.equal((await db.collection("fieldStockMovements").where("lotId", "==", lotId).get()).size, 2);
  } finally {
    await deleteApp(app);
  }
});

import {createCampaignReceipt,checkCampaignVisa} from "../workers/field-api/src/campaign-receipt.mjs";
import {evaluateFinanceClosure} from "../lib/finance-closure.mjs";

import {campaignAuthority,createCampaignService,inspectLot14} from "../workers/field-api/src/campaign-service.mjs";
test("Lot 14 T1–T4 : réception approuvée, séparation, sortie, retour et pièce financière",async()=>{
  assert.match(process.env.FIRESTORE_EMULATOR_HOST??"",/^(127\.0\.0\.1|localhost|\[::1\]):\d+$/);
  const app=initializeApp({projectId:"wat-connect-staging"},"wat-cycle2-lot14");
  try{
    const db=getFirestore(app,"campagnes-lot14");
    const actorUid="agent-test",projectId="ramadan-test",other="tabaski-test",lotId="lot-test",trackingRef="demande-test";
    const purchaseId="achat-test", proofRef="retour-test", verifier="verificateur-test";
    const grant=db.doc("testGrants/"+actorUid);
    const original=Buffer.from("Bordereau fictif de réception"),back=Buffer.from("Retour fictif");
    const digest=b=>createHash("sha256").update(b).digest("hex");
    const budget=db.doc("fieldBudgetReservations/budget-test");
    const evidence=db.doc("fieldReceivingEvidence/bon-test");
    await seedReviewedRequest(db,db.batch(),{projectId,reference:trackingRef,programId:"p-test",maximumUnits:10})
      .set(db.doc("projects/"+other),{programId:"p-test"})
      .set(grant,{projectId,active:true})
      .set(db.doc("fieldApprovedPurchases/"+purchaseId),{projectId,lotId,status:"approved",revision:1,
        preparedBy:"demandeur",approvedBy:"responsable",budgetId:"budget-test",budgetRevision:2,units:10,
        evidenceRef:"bon-test",evidenceRevision:1,amountXof:10000})
      .set(budget,{purchaseId,projectId,revision:1,status:"reserved",amountXof:10000})
      .set(evidence,{purchaseId,projectId,status:"verified",revision:1,units:10,digest:digest(original),
        submittedBy:actorUid,verifiedBy:actorUid}).commit();
    const authorize=async({read,actorUid,projectId})=>{
      const g=await read("testGrants/"+actorUid);
      return g?.active===true&&g.projectId===projectId;
    };
    const deps={app,getFirestore:()=>db,serverTimestamp:FieldValue.serverTimestamp};
    let scan=back;
    const receive=createCampaignReceipt({...deps,authorizeReceipt:authorize,readOriginal:async()=>scan});
    const req={actorUid,projectId,purchaseId,expectedRevision:1};
    assert.equal((await receive(req)).reason,"budget_changed");
    await budget.update({revision:2});
    assert.equal((await receive(req)).reason,"proof_unverified");
    await evidence.update({submittedBy:"deposant-test"});
    assert.equal((await receive(req)).reason,"proof_unverified");
    await evidence.update({verifiedBy:verifier});
    assert.equal((await receive(req)).reason,"proof_changed");
    assert.equal((await db.doc("fieldStockLots/"+lotId).get()).exists,false);
    scan=original;
    const receipts=await Promise.all([receive(req),receive(req)]);
    assert.deepEqual(receipts.map(x=>x.replayed).sort(),[false,true]);
    const secondActor="second-agent-test";
    await db.doc("testGrants/"+secondActor).set({projectId,active:true});
    assert.equal((await receive({...req,actorUid:secondActor})).reason,"receipt_conflict");
    assert.equal((await db.doc("fieldPurchaseReceipts/"+purchaseId).get()).data().actorUid,actorUid);
    const options={...deps,authorize,authorizeReport:authorize,authorizeReturn:authorize,
      authorizeProofReview:async input=>input.actorUid===verifier&&input.projectId===projectId,
      readProofOriginal:async()=>back,authorizeFinanceReconciliation:authorize,
      authorizeFinanceLink:async input=>await authorize(input)&&input.evidenceRef==="facture-test"&&input.amountXof===3000,
      receiptKey:await crypto.subtle.generateKey({name:"HMAC",hash:"SHA-256"},false,["sign"])};
    const send=createStagingDistributionRegister(options);
    let invoice=Buffer.from("facture fictive");
    let returnOriginal=back;
    const service=createCampaignService({...options,readProofOriginal:async()=>returnOriginal,availableActions:async()=>["report","bogus"],authorizeReceipt:authorize,readOriginal:async()=>original,
      readFinancialOriginal:async()=>invoice,
      verifyStaffContext:async r=>r.headers.get("X-Firebase-AppCheck")==="test"?
        {auth:{uid:r.headers.get("Authorization").slice(7)},app:{appId:"test"}}:null});
    const origin="https://wat-connect-staging.ongwafaalturathinternational.workers.dev";
    const call=async (action,{actorUid:uid,...fields},extra={},attestation="test")=>{
      const res=await service(new Request(origin+"/api/field/campaign",{method:"POST",
        headers:{Origin:origin,"Content-Type":"application/json",Authorization:"Bearer "+uid,"X-Firebase-AppCheck":attestation},
        body:JSON.stringify({projectId,action,...fields,...extra})}));
      assert.equal(res.headers.get("Cache-Control"),"private, no-store");
      return {http:res.status,...await res.json()};
    };
    assert.deepEqual((await call("access",{actorUid,projectId})).actions,["report"]);
    assert.equal((await call("receive",req,{},"bad")).http,401);
    assert.equal((await call("receive",req,{actorUid})).http,400);
    assert.equal((await call("receive",req)).replayed,true);

    const summary={actorUid,projectId,lotId,expectedRevision:3};
    assert.equal((await send.report({...summary,projectId:other})).reason,"permission_denied");
    const out={actorUid,lotId,trackingRef,units:3,expectedRevision:1,expectedRequestRevision:1,
      operationId:"11111111-1111-4111-8111-111111111111"};
    assert.equal((await call("distribute",out,{projectId:other})).http,403);
    const sale=await call("distribute",out);
    assert.equal(sale.remaining,7);
    const distributionReference=sale.receiptReference;
    await db.batch().set(db.doc("fieldReturnProofHeads/"+proofRef),{revision:1})
      .set(db.doc("fieldReturnProofVersions/"+proofRef+"_1"),{reference:proofRef,revision:1,distributionReference,
        projectId,lotId,units:1,digest:digest(back),submittedBy:actorUid}).commit();
    assert.equal((await call("verifyReturnProof",{actorUid:verifier,proofRef,revision:1})).ok,true);
    returnOriginal=original;
    const restore={actorUid,lotId,distributionReference,units:1,proofRef,proofRevision:1,
      expectedRevision:2,operationId:"22222222-2222-4222-8222-222222222222"};
    assert.equal((await call("returnUnits",restore)).http,409);
    returnOriginal=back;
    const restored=await call("returnUnits",restore);
    assert.equal(restored.remaining,8);
    assert.equal((await send(out)).replayed,true);
    assert.equal((await send({...out,units:9,expectedRevision:3,operationId:"33333333-3333-4333-8333-333333333333"})).reason,"stock_insufficient");
    const mandate=db.doc("testCampaignMandates/"+actorUid);
    const member=db.doc("staffAccess/"+actorUid);
    await db.batch().set(member,{active:true}).set(mandate,{actorUid,projectId,programId:"p-test",
      startsAt:1,endsAt:20,active:true,actions:["report","linkFinance","bogus"]}).commit();
    let time=10;
    const authz=campaignAuthority({...deps,clock:()=>time,
      readMandate:({actorUid,read})=>read("testCampaignMandates/"+actorUid)});
    const scoped=createStagingDistributionRegister({...options,...authz});
    assert.deepEqual(await authz.availableActions(summary),["report"]);
    assert.equal((await scoped.report(summary)).remaining,8);
    assert.equal((await scoped(out)).reason,"permission_denied");
    await mandate.update({programId:"other"});
    assert.equal((await scoped.report(summary)).reason,"permission_denied");
    await mandate.update({programId:"p-test",actions:["report","distribute"]});
    assert.equal((await scoped(out)).replayed,true);
    time=20;
    assert.equal((await scoped(out)).reason,"permission_denied");
    time=12;
    await member.update({active:false});
    assert.deepEqual(await authz.availableActions(summary),[]);
    assert.equal((await scoped(out)).reason,"permission_denied");
    const clock=()=>Date.parse("2026-12-21T12:00:00+01:00");
    const originKey="campaigns/"+projectId+"/receiving/bon-test/1";
    const sources=campaignSources({clock,originals:{get:async key=>key!==originKey?null:{
      key,size:original.length,arrayBuffer:async()=>Uint8Array.from(original).buffer}}});
    const direct=campaignAuthority({...deps,clock,...sources});
    const directRegister=createStagingDistributionRegister({...options,...direct});
    const scopes=["campaign.report","campaign.receive"];
    const assignment=db.doc("projects/"+projectId+"/campaignMandates/"+actorUid);
    const effective=db.doc("governanceMandates/act-test");
    const role="gestionnaire",authority="WAT",meetingId="meeting-test",actDigest=digest(Buffer.from("acte fictif"));
    const check=db.doc("governanceOriginalContentChecks/act-test_2");
    await db.batch().set(member,{active:true,role,scopes})
      .set(assignment,{active:true,projectId,actorUid,programId:"p-test",mandateId:"act-test",authority,meetingId,role,
        actRevision:2,actDigest,startsAt:clock()-1000,endsAt:clock()+1000,actions:["report","receive","distribute"]})
      .set(effective,{holderUid:actorUid,function:role,verificationStatus:"verified",authorities:[authority],
        authorityActId:"act-test",authorityActRevision:2,authorityActDigest:actDigest,scopes,
        startsOn:"2026-12-20",endsOn:"2026-12-21",recused:false,exclusions:[],revokedOn:null})
      .set(db.doc("governanceOriginalHeads/act-test"),{revision:2})
      .set(db.doc("governanceOriginalVersions/act-test_2"),{id:"act-test",revision:2,authority,meetingId,
        digest:actDigest,kind:"mandate",submittedBy:actorUid})
      .set(check,{digest:actDigest,verifiedBy:actorUid}).commit();
    assert.deepEqual(await direct.availableActions(summary),[]);
    await check.update({verifiedBy:verifier});
    assert.deepEqual(await direct.availableActions(summary),["receive","report"]);
    assert.equal((await directRegister.report(summary)).remaining,8);
    const directReceive=createCampaignReceipt({...deps,...sources,...direct});
    assert.equal((await directReceive(req)).replayed,true);
    assert.equal((await directRegister(out)).reason,"permission_denied");
    await effective.update({recusedDossiers:[projectId]});
    assert.deepEqual(await direct.availableActions(summary),[]);
    await effective.update({recusedDossiers:[],revokedOn:"2026-12-21"});
    assert.deepEqual(await direct.availableActions(summary),[]);
    await effective.update({revokedOn:null});
    await assignment.update({actRevision:3});
    assert.deepEqual(await direct.availableActions(summary),[]);
    await assignment.update({actRevision:2});
    await db.doc("governanceOriginalWithdrawals/act-test_2").set({withdrawn:true});
    assert.equal((await directReceive(req)).reason,"permission_denied");
    const balance=await call("report",summary);
    assert.equal(balance.remaining,8);assert.equal(balance.movementCount,2);
    const period=db.doc("financeClosureControls/period_2097"),financeId="achat-distribution-test";
    const entry=db.doc("financeTransactions/"+financeId);
    await db.batch().set(period,{kind:"period",id:"2097",status:"open",revision:4})
      .set(entry,{projectId:other,fiscalYear:"2097",amount:3000,evidenceRef:"facture-test",status:"validee"}).commit();
    const match={actorUid,projectId,movementReference:distributionReference};
    const proposal={...match,financeId,stockRevision:2,financeRevision:4};
    assert.equal((await send.linkFinance(proposal)).reason,"reconciliation_mismatch");
    await entry.update({projectId});
    assert.equal((await call("linkFinance",proposal)).http,409);
    const bill=db.doc("fieldFinancialEvidence/facture-test");
    await bill.set({projectId,financeId,amountXof:3000,financeRevision:4,movementReference:distributionReference,
      status:"verified",revision:1,submittedBy:actorUid,verifiedBy:actorUid,digest:digest(invoice)});
    assert.equal((await call("linkFinance",proposal)).http,409);
    await bill.update({verifiedBy:verifier});
    assert.equal((await call("linkFinance",proposal)).status,"matched");
    assert.equal((await call("linkFinance",proposal)).replayed,true);
    assert.equal((await call("reconcileFinance",match)).amountXof,3000);
    invoice=back;
    assert.equal((await call("reconcileFinance",match)).http,409);
    await bill.update({revision:2,digest:digest(invoice)});
    assert.equal((await call("reconcileFinance",match)).http,409);
    assert.equal((await call("linkFinance",proposal)).http,409);
    await bill.update({status:"withdrawn"});
    assert.equal((await call("linkFinance",proposal)).http,409);
    assert.equal((await send.reconcileFinance(match)).amountXof,3000);
    await period.update({revision:5});
    assert.equal((await send.reconcileFinance(match)).reason,"finance_revision_changed");
    await grant.update({active:false});
    assert.equal((await receive(req)).reason,"permission_denied");
    assert.equal((await send(out)).reason,"permission_denied");
    assert.equal((await db.doc("fieldStockLots/"+lotId).get()).get("remaining"),8);
  }finally{await deleteApp(app)}
});

test("Lot 14 T4–T5 : visa versionné, révocation et contrôle sans activation",()=>{
  const actorUid="controle",projectId="ramadan-test",today="2026-12-20";
  const mandate={projectId,actorUid,scope:"campaign.visa",active:true,from:"2026-12-01",to:"2026-12-31"};
  const act={projectId,submittedBy:"deposant",reference:"courrier-test",revision:1};
  const visa={projectId,reference:act.reference,revision:1,actorUid,status:"signed"};
  const check=changes=>checkCampaignVisa({actorUid,projectId,mandate,act,visa,today,...changes});
  assert.deepEqual(check({}),{ok:true});
  assert.equal(check({act:{...act,revision:2}}).reason,"visa_required");
  assert.equal(check({act:{...act,submittedBy:actorUid}}).reason,"permission_denied");
  for(const change of [{active:false},{scope:"read"},{to:"2026-12-19"}])
    assert.equal(check({mandate:{...mandate,...change}}).reason,"permission_denied");
  const command={kind:"period",id:"2025",expectedRevision:1};
  assert.equal(evaluateFinanceClosure({command,businessDate:today,control:{kind:"period",id:"2025",
    reconciled:false,revision:1,pendingCount:1,status:"open"}}).reason,"unverified_control");
});

test("Lot 14 T5 · quatre réserves, indépendance, révision et absence d'activation",()=>{
  const projectId="ramadan-test",actorUid="agent-test",today="2026-12-20";
  const reserved=["04","05","09","11"];
  const rows=Array.from({length:11},(_,i)=>{
    const code=String(i+1).padStart(2,"0");
    return {code,projectId,reference:"acte-"+code,revision:3,submittedBy:"deposant",
      state:reserved.includes(code)?"reserved":"favorable"};
  });
  const before=structuredClone(rows);
  assert.deepEqual(inspectLot14(rows),{ok:true,reserved});
  assert.equal(inspectLot14(rows.slice(1)).ok,false);
  assert.equal(inspectLot14([...rows.slice(1),rows[1]]).ok,false);
  for(const act of rows.filter(x=>reserved.includes(x.code))){
    const mandate=Object.freeze({actorUid,projectId,scope:"campaign.visa",active:true,from:today,to:today});
    const visa={actorUid,projectId,status:"signed",reference:act.reference,revision:3};
    const check=patch=>inspectLot14(rows,{code:act.code,act,projectId,actorUid,mandate,visa,today,opinion:"independent",...patch});
    if(act.code==="11"){assert.equal(check({}).ok,false);continue}
    assert.deepEqual(check({}),{ok:true,reserved,eligibleForDecision:act.code,mandateActivated:false});
    for(const patch of [{opinion:"prepared"},{visa:{...visa,revision:2}},{mandate:{...mandate,active:false}},
      {actorUid:act.submittedBy,mandate:{...mandate,actorUid:act.submittedBy},visa:{...visa,actorUid:act.submittedBy}}])
      assert.equal(check(patch).ok,false);
  }
  assert.deepEqual(rows,before);
});

import {campaignSources,privateStagingReader} from "../workers/field-api/src/campaign-staging-store.mjs";
import {createStagingCampaignService} from "../workers/field-api/src/campaign-staging-service.mjs";

test("Cycle 5 · service privé fermé et aucun original hors périmètre",async()=>{
  assert.throws(()=>createStagingCampaignService(),/disabled/);
  assert.throws(()=>privateStagingReader({options:{projectId:"wat-connect"}},{},{}),/disabled/);
  let calls=0;
  const source=campaignSources({originals:{get:async key=>{calls++;return {key,size:10485761}}}});
  await assert.rejects(source.readProofOriginal({projectId:"p",proofRef:"../x",revision:1}),/invalid/);
  assert.equal(calls,0);
  await assert.rejects(source.readFinancialOriginal({projectId:"p",evidenceRef:"facture",revision:1}),/unavailable/);
});
