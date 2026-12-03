import assert from "node:assert/strict";
import test from "node:test";
import { initializeApp, deleteApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { createStagingInstitutionalReader } from "../workers/governance-api/src/portal-firestore.mjs";

test("la consultation institutionnelle sépare le PV, la preuve d’adoption, l’autorisation et l’exécution", async () => {
  const app = initializeApp({ projectId: "wat-connect-staging" }, "portal-institutionnel-fictif");
  try {
    const db = getFirestore(app);
    let day = "2026-12-02";
    const uid = "portal-observateur-fictif";
    const authority = "portal-assemblee-fictive";
    const otherAuthority = "portal-autre-assemblee-fictive";
    const scopes = ["governance.decisions.read", "governance.meetings.read"];
    const decisionRef = "portal-decision-fictive";
    const minutesId = "portal-pv-fictif";
    const otherMinutes = "portal-pv-exclu";
    const otherDecision = "portal-decision-exclue";
    const evidence = "d".repeat(64);
    const grant = { authority, startsOn: "2026-01-01", endsOn: "2026-12-31", scopes,
      decisionRefs: [{ reference: decisionRef, minutesId }, { reference: otherDecision, minutesId: otherMinutes }] };
    const access = db.doc("governancePortalGrants/" + uid);
    const staff = db.doc("staffAccess/" + uid);
    await db.batch()
      .set(staff, { active: true, scopes })
      .set(access, { active: true, authorities: [grant] })
      .set(db.doc("governanceMeetingHeads/" + minutesId), { authority, revision: 1 })
      .set(db.doc("governanceMeetingHeads/" + otherMinutes), { authority: otherAuthority, revision: 1 })
      .set(db.doc("governanceQualifiedMinutes/" + minutesId + "_1"),
        { id: minutesId, revision: 1, authority, evidenceDigest: evidence, decisionIds: [decisionRef] })
      .set(db.doc("governanceQualifiedMinutes/" + otherMinutes + "_1"),
        { id: otherMinutes, revision: 1, authority: otherAuthority, evidenceDigest: evidence, decisionIds: [otherDecision] })
      .commit();
    const read = createStagingInstitutionalReader({ app, getFirestore, currentDate: () => day });
    assert.equal(await read("portal-lecteur-externe"), null);
    const signed = await read(uid);
    assert.deepEqual(signed, {
      areas: ["decisions", "meetings"],
      decisions: [{ reference: decisionRef, minutesRevision: 1, decisionRevision: null,
        minutes: "signed", adoption: "unverified", authorization: "pending", execution: "pending", dueOn: null }]
    });

    const act = db.doc("governanceDecisionAuthorizations/" + decisionRef + "_2");
    const meetingId = "portal-seance-fictive";
    const holder = "identite-fictive-restreinte";
    await db.batch()
      .set(db.doc("governanceDecisionHeads/" + decisionRef), { revision: 2 })
      .set(act, { id: decisionRef, revision: 2, authority, meetingId, minutesId, minutesRevision: 1, minutesDigest: evidence,
        adoptionId: "acte-fictif", adoptionRevision: 1, adoptionDigest: evidence, status: "executable",
        effectiveOn: "2026-12-05", expiresOn: "2026-12-20", responsibleUid: holder })
      .set(db.doc("governanceDecisionExecutions/" + decisionRef + "_2"),
        { decisionId: decisionRef, revision: 2, minutesId, minutesRevision: 1, proof: { digest: evidence } })
      .commit();
    const incomplete = await read(uid);
    assert.equal(incomplete.decisions[0].adoption, "unverified");
    assert.equal(incomplete.decisions[0].authorization, "pending");
    assert.equal(incomplete.decisions[0].execution, "pending");
    assert.equal(incomplete.decisions[0].decisionRevision, 2);
    assert.doesNotMatch(JSON.stringify(incomplete), /identite-fictive|digest|portal-decision-exclue/);
    const originals = [
      ["convocation-fictive", "notice"], ["quorum-fictif", "quorum"],
      ["vote-fictif", "vote"], ["acte-fictif", "decision"]
    ];
    const originalBatch = db.batch();
    for (const [id, kind] of originals) {
      originalBatch.set(db.doc("governanceOriginalHeads/" + id), { revision: 1 });
      originalBatch.set(db.doc("governanceOriginalVersions/" + id + "_1"),
        { id, kind, revision: 1, authority, meetingId, decisionId: decisionRef, submittedBy: holder, digest: evidence });
      originalBatch.set(db.doc("governanceOriginalContentChecks/" + id + "_1"),
        { digest: evidence, verifiedBy: "controleur-fictif" });
    }
    await originalBatch
      .set(db.doc("governanceMeetingVersions/" + minutesId + "_1"), {
        id: minutesId, revision: 1, authority, meetingId, evidenceDigest: evidence,
        noticeId: "convocation-fictive", quorumProofId: "quorum-fictif", represented: [], documents: [],
        decisions: [{ id: decisionRef, responsibleUid: holder, voteProofId: "vote-fictif" }],
        originals: originals.slice(0, 3).map(([id]) => ({ id, revision: 1, digest: evidence }))
      }).commit();
    const upcoming = (await read(uid)).decisions[0];
    assert.equal(upcoming.adoption, "verified");
    assert.equal(upcoming.authorization, "scheduled");
    assert.equal(upcoming.execution, "pending");
    assert.doesNotMatch(JSON.stringify(upcoming), /acte-fictif|controleur-fictif|identite-fictive|digest/);
    day = "2026-12-05";
    assert.equal((await read(uid)).decisions[0].authorization, "recorded");
    await db.doc("governanceDecisionExecutions/" + decisionRef + "_2").update({
      actorUid: holder, recordedOn: day, proof: { id: "preuve-execution", revision: 1, digest: evidence }
    });
    day = "2026-12-21";
    const expired = (await read(uid)).decisions[0];
    assert.equal(expired.adoption, "verified");
    assert.equal(expired.authorization, "expired");
    assert.equal(expired.execution, "recorded");
    await act.update({ status: "withdrawn" });
    const withdrawn = (await read(uid)).decisions[0];
    assert.equal(withdrawn.adoption, "verified");
    assert.equal(withdrawn.authorization, "withdrawn");
    assert.equal(withdrawn.execution, "recorded");
    await db.doc("governanceOriginalWithdrawals/acte-fictif_1").set({ recordedOn: day });
    assert.equal((await read(uid)).decisions[0].adoption, "unverified");
    await access.update({ authorities: [{ ...grant, revokedOn: day }] });
    assert.equal(await read(uid), null);
    await access.update({ authorities: [grant] });
    await staff.update({ scopes: ["governance.meetings.read"] });
    assert.deepEqual(await read(uid), { areas: ["meetings"], decisions: [] });
  } finally {
    await deleteApp(app);
  }
});
