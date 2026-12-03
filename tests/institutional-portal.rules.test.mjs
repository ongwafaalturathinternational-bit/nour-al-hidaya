import assert from "node:assert/strict";
import test from "node:test";
import { initializeApp, deleteApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { createStagingInstitutionalReader } from "../workers/governance-api/src/portal-firestore.mjs";

test("la consultation institutionnelle vérifie chaque périmètre et sépare signature, autorisation et exécution", async () => {
  const app = initializeApp({ projectId: "wat-connect-staging" }, "portal-institutionnel-fictif");
  try {
    const db = getFirestore(app);
    const day = "2026-12-02";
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
        minutes: "signed", authorization: "pending", execution: "pending", dueOn: null }]
    });

    const act = db.doc("governanceDecisionAuthorizations/" + decisionRef + "_2");
    await db.batch()
      .set(db.doc("governanceDecisionHeads/" + decisionRef), { revision: 2 })
      .set(act, { id: decisionRef, revision: 2, authority, minutesId, minutesRevision: 1, minutesDigest: evidence,
        adoptionId: "acte-fictif", adoptionRevision: 1, adoptionDigest: evidence, status: "executable",
        expiresOn: "2026-12-20", responsibleUid: "identite-fictive-restreinte" })
      .set(db.doc("governanceDecisionExecutions/" + decisionRef + "_2"),
        { decisionId: decisionRef, revision: 2, minutesId, minutesRevision: 1, proof: { digest: evidence } })
      .commit();
    const incomplete = await read(uid);
    assert.equal(incomplete.decisions[0].authorization, "pending");
    assert.equal(incomplete.decisions[0].execution, "pending");
    assert.equal(incomplete.decisions[0].decisionRevision, 2);
    assert.doesNotMatch(JSON.stringify(incomplete), /identite-fictive|digest|portal-decision-exclue/);
    await act.update({ status: "withdrawn" });
    assert.equal((await read(uid)).decisions[0].authorization, "withdrawn");
    assert.equal((await read(uid)).decisions[0].execution, "pending");
    await access.update({ authorities: [{ ...grant, revokedOn: day }] });
    assert.equal(await read(uid), null);
    await access.update({ authorities: [grant] });
    await staff.update({ scopes: ["governance.meetings.read"] });
    assert.deepEqual(await read(uid), { areas: ["meetings"], decisions: [] });
  } finally {
    await deleteApp(app);
  }
});
