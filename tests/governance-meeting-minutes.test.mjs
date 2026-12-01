import assert from "node:assert/strict";
import test from "node:test";
import { prepareMeetingRevision, qualifyMeetingMinutes } from "../workers/governance-api/src/meeting-minutes.mjs";

function draft() {
  return {
    id: "pv-reunion-fictive", meetingId: "meeting-fictive", authority: "AGO", authorUid: "secretaire-fictif",
    actDate: "2026-12-01", noticeId: "convocation-fictive", quorumProofId: "quorum-fictif",
    present: ["president-fictif", "secretaire-fictif"],
    represented: [{ memberUid: "membre-fictif", representativeUid: "president-fictif", proxyProofId: "procuration-fictive" }],
    agenda: [{ id: "ordre-un", subject: "Examen du dossier fictif" }],
    decisions: [{
      id: "decision-fictive", itemId: "ordre-un", voteProofId: "preuve-vote-fictive", responsibleUid: "agent-fictif",
      votes: { for: 2, against: 1, abstain: 0 }
    }],
    documents: [{ id: "piece-fictive", revision: 1 }]
  };
}

function qualifications(record) {
  const action = "meeting.minutes.sign";
  const roles = ["presidence", "secretariat_general"];
  const policy = {
    status: "effective", adoptionActId: "politique-fictive", effectiveFrom: "2026-01-01", approvalBody: null,
    signatures: roles, budget: false, technicalReview: false, independentControl: false, action
  };
  const mandates = new Map();
  const signatures = roles.map((role, i) => {
    const actorUid = i === 0 ? "president-fictif" : "secretaire-fictif";
    const mandateId = "mandat-fictif-" + i;
    mandates.set(mandateId, {
      holderUid: actorUid, function: role, authorityActId: "acte-fictif-" + i,
      startsOn: "2026-01-01", endsOn: "2026-12-31", scopes: [action],
      authorities: ["AGO"], restrictions: [], exclusions: [], recused: false, verificationStatus: "verified"
    });
    return {
      proofId: "signature-fictive-" + i, kind: "signature", function: role, actorUid, mandateId,
      dossierId: record.id, revision: record.revision, evidenceDigest: record.evidenceDigest, recordedOn: "2026-12-01"
    };
  });
  return { record, policy, proofs: { signatures }, mandates, asOfDate: "2026-12-02" };
}

test("un PV de recette lie convocation, procurations, votes et pièces à sa version", async () => {
  const original = draft();
  const first = (await prepareMeetingRevision(original)).record;
  const reversed = Object.fromEntries(Object.entries(first).reverse());
  assert.deepEqual(await qualifyMeetingMinutes(qualifications(reversed)), {
    ok: true,
    minutes: { id: first.id, revision: 1, evidenceDigest: first.evidenceDigest, authority: "AGO", decisionIds: ["decision-fictive"] }
  });
  const next = (await prepareMeetingRevision({ ...original, documents: [{ id: "piece-fictive", revision: 2 }] }, first)).record;
  assert.equal(next.revision, 2);
  assert.equal(next.previousDigest, first.evidenceDigest);
  assert.notEqual(next.evidenceDigest, first.evidenceDigest);
  assert.equal((await qualifyMeetingMinutes({ ...qualifications(first), record: next })).reason, "signature_invalid");
  assert.equal(first.documents[0].revision, 1);
  assert.equal((await qualifyMeetingMinutes({ ...qualifications(first), record: { ...first, noticeId: "autre-convocation" } })).reason,
    "minutes_revision_changed");
});

test("le PV rejette une représentation incohérente et une décision hors ordre du jour", async () => {
  const original = draft();
  assert.equal((await prepareMeetingRevision({ ...original, present: ["secretaire-fictif"] })).reason, "invalid_attendance");
  assert.equal((await prepareMeetingRevision({ ...original, agenda: [{ id: "autre", subject: "Autre" }] })).reason, "invalid_decision");
});

test("un PV exige deux signataires habilités et des mandats valides pour son organe", async () => {
  const { record } = await prepareMeetingRevision(draft());
  const single = qualifications(record);
  single.proofs.signatures[0].actorUid = record.authorUid;
  single.mandates.get("mandat-fictif-0").holderUid = record.authorUid;
  assert.equal((await qualifyMeetingMinutes(single)).reason, "signature_invalid");
  const wrongAuthority = qualifications(record);
  wrongAuthority.mandates.get("mandat-fictif-0").authorities = ["Bureau"];
  assert.equal((await qualifyMeetingMinutes(wrongAuthority)).reason, "signature_invalid");
  const expired = qualifications(record);
  expired.mandates.get("mandat-fictif-1").endsOn = "2026-12-01";
  assert.equal((await qualifyMeetingMinutes(expired)).reason, "signature_invalid");
  const proposed = qualifications(record);
  proposed.policy.status = "proposed";
  assert.equal((await qualifyMeetingMinutes(proposed)).reason, "policy_pending");
});
