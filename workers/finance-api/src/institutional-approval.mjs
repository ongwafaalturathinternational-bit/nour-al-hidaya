import { validFinanceDate } from "./register-validation.mjs";

const identifier = value => typeof value === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(value);

export function mandateCovers(mandate, proof, dossier, date) {
  if (mandate?.holderUid !== proof.actorUid || mandate.function !== proof.function ||
      !identifier(mandate.authorityActId) || !validFinanceDate(mandate.startsOn) || !validFinanceDate(mandate.endsOn) ||
      !Array.isArray(mandate.scopes) || !mandate.scopes.includes(dossier.action) ||
      !Array.isArray(mandate.exclusions) || mandate.exclusions.includes(dossier.action) || mandate.recused !== false ||
      (mandate.recusedDossiers != null && (!Array.isArray(mandate.recusedDossiers) || mandate.recusedDossiers.includes(dossier.id))) ||
      (mandate.revokedOn != null && (!validFinanceDate(mandate.revokedOn) || mandate.revokedOn <= date))) return false;
  if (mandate.delegation != null) {
    const delegate = mandate.delegation;
    if (!identifier(delegate.actId) || !identifier(delegate.issuerAuthorityActId) ||
        !identifier(delegate.issuerUid) || delegate.issuerUid === proof.actorUid ||
        !validFinanceDate(delegate.startsOn) || !validFinanceDate(delegate.endsOn) ||
        !Array.isArray(delegate.scopes) || !delegate.scopes.includes(dossier.action) ||
        [dossier.actDate, proof.recordedOn, date].some(day => day < delegate.startsOn || day > delegate.endsOn)) return false;
  }
  return [dossier.actDate, proof.recordedOn, date].every(day => day >= mandate.startsOn && day <= mandate.endsOn);
}

function matchesDossier(proof, dossier, asOfDate) {
  return identifier(proof?.proofId) && identifier(proof.actorUid) && proof.dossierId === dossier.id &&
    proof.revision === dossier.revision && proof.evidenceDigest === dossier.evidenceDigest &&
    validFinanceDate(proof.recordedOn) && proof.recordedOn <= asOfDate;
}

function matchesBudget(dossier, budget) {
  const adoption = budget?.adoption;
  return identifier(dossier.budgetVersionId) && dossier.budgetVersionId === budget?.versionId &&
    budget.preparedBy === "bureau" && adoption?.authority === "AGO" && identifier(adoption.minutesId) &&
    adoption.versionId === budget.versionId && validFinanceDate(adoption.recordedOn) &&
    validFinanceDate(budget.validFrom) && validFinanceDate(budget.validUntil) &&
    adoption.recordedOn <= dossier.actDate && budget.validFrom <= dossier.actDate && dossier.actDate <= budget.validUntil;
}

// Les preuves proviennent d’une lecture serveur de documents déjà vérifiés.
// Ce contrôle est préparatoire. Il n’est raccordé à aucun service activable.
export function evaluateInstitutionalApproval({ dossier, policy, proofs, mandates, budget, asOfDate }) {
  const reject = reason => ({ ok: false, reason });
  if (policy?.status !== "effective" || !identifier(policy.adoptionActId) ||
      !validFinanceDate(policy.effectiveFrom) || !validFinanceDate(dossier?.actDate) ||
      policy.effectiveFrom > dossier.actDate || policy.action !== dossier.action ||
      !(policy.approvalBody === null || identifier(policy.approvalBody)) ||
      !Array.isArray(policy.signatures) || !policy.signatures.every(identifier) ||
      new Set(policy.signatures).size !== policy.signatures.length ||
      !["budget", "independentControl", "technicalReview"].every(key => typeof policy[key] === "boolean")) {
    return reject("policy_pending");
  }
  if (!identifier(dossier.id) || !identifier(dossier.authorUid) || !Number.isSafeInteger(dossier.revision) ||
      dossier.revision < 0 || !/^[a-f0-9]{64}$/.test(dossier.evidenceDigest ?? "") ||
      !validFinanceDate(asOfDate) || dossier.actDate > asOfDate || !(mandates instanceof Map)) return reject("invalid_dossier");
  if (policy.budget && !matchesBudget(dossier, budget)) return reject("budget_adoption_missing");
  const verify = (proof, kind) => proof?.kind === kind && matchesDossier(proof, dossier, asOfDate) &&
    mandateCovers(mandates.get(proof.mandateId), proof, dossier, asOfDate);
  const review = proofs?.technicalReview;
  if (policy.technicalReview && (!verify(review, "technicalReview") || review.actorUid === dossier.authorUid)) {
    return reject("technical_review_invalid");
  }
  const signatures = proofs?.signatures ?? [];
  if (!Array.isArray(signatures) || signatures.length !== policy.signatures.length ||
      !signatures.every(proof => verify(proof, "signature") && policy.signatures.includes(proof.function)) ||
      new Set(signatures.map(proof => proof.function)).size !== signatures.length ||
      new Set(signatures.map(proof => proof.actorUid)).size !== signatures.length) return reject("signature_invalid");
  const controller = proofs?.independentControl;
  if (policy.independentControl && (!verify(controller, "independentControl") ||
      mandates.get(controller.mandateId)?.bureauMember !== false ||
      controller.actorUid === dossier.authorUid || controller.actorUid === review?.actorUid ||
      signatures.some(proof => proof.actorUid === controller.actorUid))) return reject("independent_control_invalid");
  const approval = proofs?.institutionalApproval;
  if (policy.approvalBody !== null && (!verify(approval, "institutionalApproval") ||
      approval.authority !== policy.approvalBody || !identifier(approval.minutesId))) {
    return reject("institutional_approval_missing");
  }
  return { ok: true };
}
