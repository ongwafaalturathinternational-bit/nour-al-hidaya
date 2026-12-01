import assert from "node:assert/strict";
import test from "node:test";
import { evaluateInstitutionalApproval } from "../workers/finance-api/src/institutional-approval.mjs";

function fixture() {
  const dossier = {
    id: "dossier-fictif", authorUid: "auteur", action: "review-transaction", revision: 4,
    evidenceDigest: "a".repeat(64), actDate: "2026-12-01", budgetVersionId: "version-3"
  };
  const policy = {
    status: "effective", adoptionActId: "acte-politique-fictive", effectiveFrom: "2026-01-01",
    action: dossier.action, signatures: ["presidence", "tresorerie"], approvalBody: "AGO",
    budget: true, independentControl: true, technicalReview: true
  };
  const budget = {
    preparedBy: "bureau", versionId: dossier.budgetVersionId, validFrom: "2026-01-01", validUntil: "2026-12-31",
    adoption: { authority: "AGO", versionId: dossier.budgetVersionId, minutesId: "pv-fictif", recordedOn: "2026-01-01" }
  };
  const mandates = new Map();
  function proof(actorUid, role, kind) {
    const mandateId = "mandat-" + actorUid;
    mandates.set(mandateId, {
      holderUid: actorUid, function: role, authorityActId: "preuve-" + actorUid,
      scopes: [dossier.action], exclusions: [], recused: false,
      startsOn: "2026-01-01", endsOn: "2026-12-31", bureauMember: kind !== "independentControl"
    });
    return {
      actorUid, function: role, kind, mandateId, proofId: "visa-" + actorUid,
      recordedOn: dossier.actDate, dossierId: dossier.id, revision: dossier.revision, evidenceDigest: dossier.evidenceDigest
    };
  }
  return {
    dossier, policy, budget, mandates, asOfDate: "2026-12-02",
    proofs: {
      signatures: [proof("signataire-p", "presidence", "signature"), proof("signataire-t", "tresorerie", "signature")],
      technicalReview: proof("agent-technique", "finance", "technicalReview"),
      independentControl: proof("controleur", "controle", "independentControl"),
      institutionalApproval: { ...proof("secretaire", "secretaire", "institutionalApproval"), authority: "AGO", minutesId: "autre-pv-fictif" }
    }
  };
}

test("une politique effective sépare budget adopté, revue, signatures et contrôle", () => {
  assert.deepEqual(evaluateInstitutionalApproval(fixture()), { ok: true });
  const pending = fixture();
  pending.policy.status = "proposed";
  assert.equal(evaluateInstitutionalApproval(pending).reason, "policy_pending");
  const draft = fixture();
  draft.budget.adoption = undefined;
  assert.equal(evaluateInstitutionalApproval(draft).reason, "budget_adoption_missing");
  const unsigned = fixture();
  unsigned.proofs.institutionalApproval.authority = "bureau";
  assert.equal(evaluateInstitutionalApproval(unsigned).reason, "institutional_approval_missing");
});

test("une révision, une pièce ou une délégation devenue inapplicable invalide le visa", () => {
  const revised = fixture();
  revised.dossier.revision++;
  assert.equal(evaluateInstitutionalApproval(revised).reason, "technical_review_invalid");
  const changed = fixture();
  changed.proofs.signatures[1].evidenceDigest = "b".repeat(64);
  assert.equal(evaluateInstitutionalApproval(changed).reason, "signature_invalid");
  const delegation = fixture();
  delegation.mandates.get("mandat-signataire-t").delegation = {
    actId: "acte-delegation", issuerUid: "delegant", issuerAuthorityActId: "acte-pouvoir",
    scopes: ["other-action"], startsOn: "2026-12-01", endsOn: "2026-12-05"
  };
  assert.equal(evaluateInstitutionalApproval(delegation).reason, "signature_invalid");
  delegation.mandates.get("mandat-signataire-t").delegation.scopes.push(delegation.dossier.action);
  assert.deepEqual(evaluateInstitutionalApproval(delegation), { ok: true });
  delegation.mandates.get("mandat-signataire-t").revokedOn = "2026-12-02";
  assert.equal(evaluateInstitutionalApproval(delegation).reason, "signature_invalid");
});

test("l’auteur, le contrôleur incompatible et le signataire double sont refusés", () => {
  const own = fixture();
  own.dossier.authorUid = own.proofs.technicalReview.actorUid;
  assert.equal(evaluateInstitutionalApproval(own).reason, "technical_review_invalid");
  const incompatible = fixture();
  incompatible.mandates.get("mandat-controleur").bureauMember = true;
  assert.equal(evaluateInstitutionalApproval(incompatible).reason, "independent_control_invalid");
  const recused = fixture();
  recused.mandates.get("mandat-controleur").recused = true;
  assert.equal(evaluateInstitutionalApproval(recused).reason, "independent_control_invalid");
  const twin = fixture();
  const second = twin.proofs.signatures[1];
  second.actorUid = twin.proofs.signatures[0].actorUid;
  twin.mandates.get(second.mandateId).holderUid = second.actorUid;
  assert.equal(evaluateInstitutionalApproval(twin).reason, "signature_invalid");
});
