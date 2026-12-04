import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { initializeApp, deleteApp } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { createStagingMeetingCircuits } from "../workers/governance-api/src/meeting-firestore.mjs";
import { createStagingInstitutionalReader } from "../workers/governance-api/src/portal-firestore.mjs";

test("un PV qualifié conserve les originaux contrôlés, les mandats et la trace de sa version", async () => {
  assert.match(process.env.FIRESTORE_EMULATOR_HOST ?? "", /^(127\.0\.0\.1|localhost|\[::1\]):\d+$/);
  const app = initializeApp({ projectId: "wat-connect-staging" }, "gouvernance-pv-originaux");
  const db = getFirestore(app);
  const authority = "AGO";
  const meetingId = "ago-originaux-fictive";
  const secretary = "secretaire-originaux-fictif";
  const president = "president-originaux-fictif";
  const verifier = "verificateur-originaux-fictif";
  const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");
  const source = Buffer.from("Pièce originale fictive.");
  const sourceDigest = sha256(source);
  const actDate = "2026-12-01";
  const doc = (collection, name) => db.doc(collection + "/" + name);
  const content = new Map();
  let reads = 0;
  let beforeRead;
  let serverDate = "2026-12-02";
  const service = createStagingMeetingCircuits({
    app, getFirestore, serverTimestamp: FieldValue.serverTimestamp,
    currentDate: () => serverDate,
    async readOriginalContent(ref) {
      reads += 1;
      assert.equal(ref.authority, authority);
      assert.equal(ref.meetingId, meetingId);
      await beforeRead?.();
      return content.get(ref.id + "_" + ref.revision);
    },
    async authorize({ actorUid, action, authority, asOfDate, readDocument }) {
      assert.equal(asOfDate, serverDate);
      const record = await readDocument("governanceTestRights/" + actorUid);
      return record?.active === true && record.authority === authority && record.actions.includes(action);
    }
  });
  async function deposit(id, kind, revision = 1, bytes = source, extra = {}) {
    content.set(id + "_" + revision, bytes);
    await db.batch()
      .set(doc("governanceOriginalHeads", id), { revision })
      .create(doc("governanceOriginalVersions", id + "_" + revision), {
        ...extra, id, kind, authority, meetingId, revision, digest: sha256(bytes), submittedBy: secretary
      }).commit();
  }
  const verify = (id, revision = 1, actorUid = verifier) =>
    service.verifyOriginal({ actorUid, id, revision });
  try {
    await db.batch()
      .set(doc("governanceTestRights", secretary), { active: true, authority, actions: ["prepareMinutes", "verifyOriginal"] })
      .set(doc("governanceTestRights", verifier), { active: true, authority, actions: ["verifyOriginal", "qualifyMinutes"] })
      .commit();
    const originals = [
      ["convocation-originaux", "notice"], ["quorum-originaux", "quorum"], ["proxy-originaux", "proxy"],
      ["vote-originaux", "vote"], ["ged-originaux", "document"], ["politique-originaux", "policy"],
      ["mandat-president-originaux", "mandate"], ["mandat-sg-originaux", "mandate"],
      ["delegation-president-originaux", "delegation"], ["autorite-delegant-originaux", "mandate"]
    ];
    for (const [id, kind] of originals) await deposit(id, kind);
    assert.deepEqual(await verify("convocation-originaux", 1, secretary), { ok: false, reason: "permission_denied" });
    assert.equal(reads, 0);
    content.set("convocation-originaux_1", Buffer.from("Autre contenu"));
    assert.deepEqual(await service.verifyOriginal({
      actorUid: verifier, id: "convocation-originaux", revision: 1, inspectedDigest: sourceDigest
    }), { ok: false, reason: "original_changed" });
    content.set("convocation-originaux_1", source);
    const verifierRights = doc("governanceTestRights", verifier);
    beforeRead = () => verifierRights.update({ active: false });
    assert.deepEqual(await verify("convocation-originaux"), { ok: false, reason: "permission_denied" });
    await verifierRights.update({ active: true });
    beforeRead = () => { throw new Error("Stockage fictif indisponible"); };
    assert.deepEqual(await verify("convocation-originaux"), { ok: false, reason: "original_unavailable" });
    beforeRead = undefined;
    assert.equal((await doc("governanceOriginalContentChecks", "convocation-originaux_1").get()).exists, false);
    const draft = {
      id: "pv-originaux-fictif", meetingId, authority, authorUid: secretary, actDate,
      noticeId: "convocation-originaux", quorumProofId: "quorum-originaux",
      present: [president, secretary],
      represented: [{ memberUid: "membre-fictif", representativeUid: president, proxyProofId: "proxy-originaux" }],
      agenda: [{ id: "question-fictive", subject: "Question fictive" }],
      decisions: [{ id: "decision-originaux-fictive", itemId: "question-fictive", voteProofId: "vote-originaux",
        responsibleUid: "agent-fictif", votes: { for: 2, against: 0, abstain: 1 } }],
      documents: [{ id: "ged-originaux", revision: 1 }]
    };
    const prepare = (expectedRevision = 0, data = draft) =>
      service.prepareMinutes({ actorUid: secretary, draft: data, expectedRevision });
    assert.deepEqual(await prepare(), { ok: false, reason: "original_unverified" });
    await doc("governanceOriginalChecks", "convocation-originaux_1").set({ digest: sourceDigest, verifiedBy: verifier });
    for (const [id] of originals.slice(1)) assert.deepEqual(await verify(id), { ok: true, replayed: false });
    assert.deepEqual(await prepare(), { ok: false, reason: "original_unverified" });
    assert.deepEqual(await verify("convocation-originaux"), { ok: true, replayed: false });
    assert.equal((await doc("governanceOriginalContentChecks", "convocation-originaux_1").get()).get("verifiedOn"), serverDate);
    assert.deepEqual(await verify("quorum-originaux"), { ok: true, replayed: true });
    const prepared = await prepare();
    assert.equal(prepared.ok, true);
    assert.equal(prepared.record.originals.length, 5);
    assert.deepEqual(await prepare(), { ok: false, reason: "revision_conflict" });

    const action = "meeting.minutes.sign";
    const roles = ["presidence", "secretariat_general"];
    const mandates = ["mandat-president-originaux", "mandat-sg-originaux"];
    await doc("governanceMeetingPolicies", authority).set({
      status: "effective", adoptionActId: "politique-originaux", adoptionActRevision: 1, adoptionActDigest: sourceDigest,
      effectiveFrom: "2026-01-01", approvalBody: null, signatures: roles, budget: false,
      independentControl: false, technicalReview: false, action
    });
    const signatureIds = [];
    for (const [index, uid] of [president, secretary].entries()) {
      const mandateId = "droits-signature-originaux-" + index;
      const mandate = {
        holderUid: uid, function: roles[index], authorityActId: mandates[index], authorityActRevision: 1,
        authorityActDigest: sourceDigest, startsOn: "2026-01-01", endsOn: "2026-12-31", scopes: [action],
        authorities: [authority], exclusions: [], recused: false, verificationStatus: "verified"
      };
      if (index === 0) mandate.delegation = {
        actId: "delegation-president-originaux", actRevision: 1, actDigest: sourceDigest,
        issuerAuthorityActId: "autorite-delegant-originaux", issuerAuthorityActRevision: 1, issuerAuthorityActDigest: sourceDigest,
        issuerUid: "delegant-fictif", scopes: [action], startsOn: "2026-01-01", endsOn: "2026-12-31"
      };
      await doc("governanceMandates", mandateId).set(mandate);
      const proofId = "signature-originaux-" + index;
      await deposit(proofId, "signature");
      assert.equal((await verify(proofId)).ok, true);
      await doc("governanceMeetingSignatures", proofId).set({
        proofId, originalId: proofId, originalRevision: 1, originalDigest: sourceDigest, kind: "signature", function: roles[index],
        actorUid: uid, mandateId, dossierId: draft.id, revision: 1, evidenceDigest: prepared.record.evidenceDigest, recordedOn: actDate
      });
      signatureIds.push(proofId);
    }
    const qualify = (revision, extra = {}) => service.qualifyMinutes({ actorUid: verifier, id: draft.id, revision, signatureIds, ...extra });
    serverDate = "2026-02-30";
    assert.deepEqual(await qualify(1, { asOfDate: "2026-12-02" }), { ok: false, reason: "verification_date_unavailable" });
    serverDate = "2026-12-02";
    const qualified = await qualify(1);
    assert.deepEqual(qualified.minutes.decisionIds, ["decision-originaux-fictive"]);
    assert.equal(qualified.replayed, false);
    assert.equal((await qualify(1)).replayed, true);

    const decisionId = "decision-originaux-fictive";
    const executor = "agent-fictif";
    const observer = "observateur-seance-fictif";
    const scopes = ["governance.decisions.read"];
    await db.batch()
      .set(doc("staffAccess", observer), { active: true, scopes })
      .set(doc("governancePortalGrants", observer), { active: true, authorities: [{
        authority, scopes, startsOn: "2026-01-01", endsOn: "2026-12-31",
        decisionRefs: [{ reference: decisionId, minutesId: draft.id }]
      }] }).commit();
    const workspace = createStagingInstitutionalReader({ app, getFirestore, currentDate: () => serverDate });
    const readDecision = async () => (await workspace(observer)).decisions[0];
    assert.equal((await readDecision()).minutes, "signed");
    assert.equal((await readDecision()).authorization, "pending");
    const execution = {
      actorUid: executor, decisionId, revision: 1,
      proof: { id: "action-origine-fictive", revision: 1, digest: sourceDigest }
    };
    assert.deepEqual(await service.recordDecisionExecution(execution), { ok: false, reason: "decision_not_executable" });
    await deposit("adoption-origine-fictive", "decision", 1, source, { decisionId });
    await deposit(execution.proof.id, "execution", 1, source, { decisionId });
    assert.equal((await verify("adoption-origine-fictive")).ok, true);
    const adoption = {
      id: decisionId, authority, meetingId, responsibleUid: executor,
      minutesId: draft.id, minutesRevision: 1, minutesDigest: prepared.record.evidenceDigest,
      adoptionId: "adoption-origine-fictive", adoptionRevision: 1, adoptionDigest: sourceDigest
    };
    await doc("governanceDecisionAdoptions", decisionId + "_1").set(adoption);
    assert.equal((await readDecision()).adoption, "verified");
    assert.equal((await readDecision()).authorization, "pending");
    assert.deepEqual(await service.recordDecisionExecution(execution), { ok: false, reason: "decision_not_executable" });
    const authorizationId = "autorisation-origine-fictive";
    const authorization = doc("governanceDecisionAuthorizations", decisionId + "_1");
    await db.batch()
      .set(doc("governanceDecisionHeads", decisionId), { revision: 1 })
      .set(doc("governanceTestRights", executor), { active: true, authority, actions: ["recordDecisionExecution"] })
      .set(authorization, {
        ...adoption, revision: 1, status: "executable",
        effectiveOn: "2026-12-02", expiresOn: "2026-12-20"
      }).commit();
    assert.equal((await readDecision()).authorization, "pending");
    assert.deepEqual(await service.recordDecisionExecution(execution), { ok: false, reason: "decision_not_executable" });

    await deposit(authorizationId, "authorization", 1, source, { decisionId });
    assert.equal((await verify(authorizationId)).ok, true);
    const alternateAdoptionId = "autre-acte-adoption-fictif";
    await deposit(alternateAdoptionId, "decision", 1, source, { decisionId });
    assert.equal((await verify(alternateAdoptionId)).ok, true);
    await authorization.update({
      authorizationId, authorizationRevision: 1, authorizationDigest: sourceDigest, adoptionId: alternateAdoptionId
    });
    assert.equal((await readDecision()).adoption, "verified");
    assert.equal((await readDecision()).authorization, "pending");
    assert.deepEqual(await service.recordDecisionExecution(execution), { ok: false, reason: "decision_not_executable" });
    assert.equal((await doc("governanceDecisionExecutions", decisionId + "_1").get()).exists, false);

    await authorization.update({ adoptionId: adoption.adoptionId });
    assert.equal((await readDecision()).authorization, "recorded");
    assert.equal((await readDecision()).execution, "pending");
    assert.deepEqual(await service.recordDecisionExecution({ ...execution, actorUid: verifier }), { ok: false, reason: "permission_denied" });
    assert.deepEqual(await service.recordDecisionExecution(execution), { ok: false, reason: "execution_unverified" });
    assert.equal((await verify(execution.proof.id)).ok, true);
    serverDate = "2026-12-21";
    assert.deepEqual(await service.recordDecisionExecution({ ...execution, asOfDate: "2026-12-02" }), {
      ok: false, reason: "decision_not_executable"
    });
    assert.equal((await doc("governanceDecisionExecutions", decisionId + "_1").get()).exists, false);
    const expired = await readDecision();
    assert.equal(expired.adoption, "verified");
    assert.equal(expired.authorization, "expired");
    serverDate = "2026-12-02";
    assert.deepEqual(await service.recordDecisionExecution(execution), { ok: true, replayed: false });
    assert.deepEqual(await service.recordDecisionExecution(execution), { ok: true, replayed: true });
    const executed = await readDecision();
    assert.equal(executed.execution, "recorded");
    assert.doesNotMatch(JSON.stringify(executed), /agent-fictif|digest|action-origine-fictive/);
    await doc("governanceOriginalWithdrawals", authorizationId + "_1").set({ recordedOn: serverDate });
    const authorizationWithdrawn = await readDecision();
    assert.equal(authorizationWithdrawn.adoption, "verified");
    assert.equal(authorizationWithdrawn.authorization, "pending");
    assert.equal(authorizationWithdrawn.execution, "recorded");
    assert.deepEqual(await service.recordDecisionExecution(execution), { ok: false, reason: "decision_not_executable" });
    await deposit("adoption-origine-fictive", "decision", 2, source, { decisionId });
    assert.equal((await verify("adoption-origine-fictive", 2)).ok, true);
    assert.equal((await readDecision()).adoption, "unverified");
    assert.equal((await readDecision()).authorization, "pending");
    assert.equal((await readDecision()).execution, "recorded");
    assert.deepEqual(await service.recordDecisionExecution(execution), { ok: false, reason: "decision_not_executable" });
    await authorization.update({ status: "withdrawn" });
    assert.deepEqual(await service.recordDecisionExecution(execution), { ok: false, reason: "decision_not_executable" });
    assert.equal((await readDecision()).authorization, "withdrawn");
    assert.equal((await readDecision()).execution, "recorded");
    assert.equal((await doc("governanceDecisionExecutions", decisionId + "_1").get()).get("actorUid"), executor);
    assert.equal((await doc("governanceDecisionExecutions", decisionId + "_1").get()).get("recordedOn"), serverDate);

    const revoked = doc("governanceMandates", "droits-signature-originaux-0");
    await revoked.update({ revokedOn: "2026-12-02" });
    assert.deepEqual(await qualify(1, { asOfDate: "2026-12-01" }), { ok: false, reason: "signature_invalid" });
    await revoked.update({ revokedOn: null });

    const newContent = Buffer.from("Nouvelle révision d’une pièce fictive.");
    beforeRead = () => deposit("ged-originaux", "document", 2, newContent);
    assert.deepEqual(await verify("ged-originaux"), { ok: false, reason: "original_changed" });
    beforeRead = undefined;
    assert.deepEqual(await qualify(1), { ok: false, reason: "original_changed" });
    assert.equal((await verify("ged-originaux", 2)).ok, true);
    const revised = await prepare(1, { ...draft, documents: [{ id: "ged-originaux", revision: 2 }] });
    assert.equal(revised.record.previousDigest, prepared.record.evidenceDigest);
    assert.deepEqual(await qualify(2), { ok: false, reason: "signature_invalid" });
    assert.equal((await doc("governanceQualifiedMinutes", draft.id + "_1").get()).exists, true);
    assert.equal((await doc("governanceMeetingVersions", draft.id + "_1").get()).get("revision"), 1);
    assert.equal((await doc("governanceDecisions", "decision-originaux-fictive").get()).exists, false);
  } finally {
    await deleteApp(app);
  }
});
