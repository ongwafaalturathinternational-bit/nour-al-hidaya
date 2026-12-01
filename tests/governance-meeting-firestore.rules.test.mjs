import assert from "node:assert/strict";
import test from "node:test";
import { initializeApp, deleteApp } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { createStagingMeetingCircuits } from "../workers/governance-api/src/meeting-firestore.mjs";

test("un PV qualifié conserve les originaux contrôlés, les mandats et la trace de sa version", async () => {
  assert.match(process.env.FIRESTORE_EMULATOR_HOST ?? "", /^(127\.0\.0\.1|localhost|\[::1\]):\d+$/);
  const app = initializeApp({ projectId: "wat-connect-staging" }, "gouvernance-pv-originaux");
  const db = getFirestore(app);
  const authority = "AGO";
  const meetingId = "ago-originaux-fictive";
  const secretary = "secretaire-originaux-fictif";
  const president = "president-originaux-fictif";
  const verifier = "verificateur-originaux-fictif";
  const sourceDigest = "a".repeat(64);
  const actDate = "2026-12-01";
  const doc = (collection, name) => db.doc(collection + "/" + name);
  const service = createStagingMeetingCircuits({
    app, getFirestore, serverTimestamp: FieldValue.serverTimestamp,
    async authorize({ actorUid, action, authority, readDocument }) {
      const record = await readDocument("governanceTestRights/" + actorUid);
      return record?.active === true && record.authority === authority && record.actions.includes(action);
    }
  });
  async function deposit(id, kind, revision = 1, hash = sourceDigest, extra = {}) {
    await db.batch()
      .set(doc("governanceOriginalHeads", id), { revision })
      .create(doc("governanceOriginalVersions", id + "_" + revision), {
        ...extra, id, kind, authority, meetingId, revision, digest: hash, submittedBy: secretary
      }).commit();
  }
  const verify = (id, revision = 1, inspectedDigest = sourceDigest, actorUid = verifier) =>
    service.verifyOriginal({ actorUid, id, revision, inspectedDigest });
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
    assert.deepEqual(await verify("convocation-originaux", 1, sourceDigest, secretary), { ok: false, reason: "permission_denied" });
    assert.deepEqual(await verify("convocation-originaux", 1, "b".repeat(64)), { ok: false, reason: "original_changed" });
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
    for (const [id] of originals) assert.deepEqual(await verify(id), { ok: true, replayed: false });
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
    const qualify = revision => service.qualifyMinutes({ actorUid: verifier, id: draft.id, revision, asOfDate: "2026-12-02", signatureIds });
    const qualified = await qualify(1);
    assert.deepEqual(qualified.minutes.decisionIds, ["decision-originaux-fictive"]);
    assert.equal(qualified.replayed, false);
    assert.equal((await qualify(1)).replayed, true);

    const decisionId = "decision-originaux-fictive";
    const executor = "agent-fictif";
    const execution = {
      actorUid: executor, decisionId, revision: 1, asOfDate: "2026-12-02",
      proof: { id: "action-origine-fictive", revision: 1, digest: sourceDigest }
    };
    assert.deepEqual(await service.recordDecisionExecution(execution), { ok: false, reason: "decision_not_executable" });
    await deposit("adoption-origine-fictive", "decision", 1, sourceDigest, { decisionId });
    await deposit(execution.proof.id, "execution", 1, sourceDigest, { decisionId });
    assert.equal((await verify("adoption-origine-fictive")).ok, true);
    const authorization = doc("governanceDecisionAuthorizations", decisionId + "_1");
    await db.batch()
      .set(doc("governanceDecisionHeads", decisionId), { revision: 1 })
      .set(doc("governanceTestRights", executor), { active: true, authority, actions: ["recordDecisionExecution"] })
      .set(authorization, {
        id: decisionId, authority, meetingId, revision: 1, status: "executable", responsibleUid: executor,
        minutesId: draft.id, minutesRevision: 1, minutesDigest: prepared.record.evidenceDigest,
        adoptionId: "adoption-origine-fictive", adoptionRevision: 1, adoptionDigest: sourceDigest,
        effectiveOn: "2026-12-02", expiresOn: "2026-12-20"
      }).commit();
    assert.deepEqual(await service.recordDecisionExecution({ ...execution, actorUid: verifier }), { ok: false, reason: "permission_denied" });
    assert.deepEqual(await service.recordDecisionExecution(execution), { ok: false, reason: "execution_unverified" });
    assert.equal((await verify(execution.proof.id)).ok, true);
    assert.deepEqual(await service.recordDecisionExecution(execution), { ok: true, replayed: false });
    assert.deepEqual(await service.recordDecisionExecution(execution), { ok: true, replayed: true });
    await authorization.update({ status: "withdrawn" });
    assert.deepEqual(await service.recordDecisionExecution(execution), { ok: false, reason: "decision_not_executable" });
    assert.equal((await doc("governanceDecisionExecutions", decisionId + "_1").get()).get("actorUid"), executor);

    const revoked = doc("governanceMandates", "droits-signature-originaux-0");
    await revoked.update({ revokedOn: "2026-12-02" });
    assert.deepEqual(await qualify(1), { ok: false, reason: "signature_invalid" });
    await revoked.update({ revokedOn: null });

    await deposit("ged-originaux", "document", 2, "b".repeat(64));
    assert.deepEqual(await qualify(1), { ok: false, reason: "original_changed" });
    assert.equal((await verify("ged-originaux", 2, "b".repeat(64))).ok, true);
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
