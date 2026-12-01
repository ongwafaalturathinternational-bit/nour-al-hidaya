import { evaluateInstitutionalApproval } from "./institutional-approval.mjs";

const idFormat = /^[A-Za-z0-9_-]{1,128}$/;
const validId = value => typeof value === "string" && idFormat.test(value);
const collections = {
  dossier: "financeInstitutionalDossiers",
  policy: "financeInstitutionalPolicies",
  proof: "financeInstitutionalProofs",
  mandate: "financeInstitutionalMandates",
  budget: "financeInstitutionalBudgetVersions",
  decision: "financeInstitutionalDecisions",
  minutes: "financeInstitutionalMinutes"
};
const refuse = reason => ({ ok: false, reason });

// L'appelant fournit la lecture de sa transaction et la révision qu'il s'apprête à exécuter.
// Les enregistrements vérifiés doivent provenir d'un circuit habilité de validation des pièces.
export async function readInstitutionalApproval({ dossierId, action, revision, evidenceDigest, asOfDate, readDocument, binding }) {
  const reads = new Map();
  const read = async (kind, id) => {
    if (!validId(id)) return null;
    const path = collections[kind] + "/" + id;
    if (!reads.has(path)) reads.set(path, Promise.resolve(readDocument(path)));
    const record = await reads.get(path);
    return record?.id === id && record.verificationStatus === "verified" ? record : null;
  };
  const dossier = await read("dossier", dossierId);
  if (!dossier || dossier.action !== action || !Number.isSafeInteger(revision) ||
      dossier.revision !== revision || dossier.evidenceDigest !== evidenceDigest) return refuse("dossier_unverified");
  if (binding && (dossier.executorUid !== binding.actorUid || dossier.mutationDigest !== binding.mutationDigest)) {
    return refuse("dossier_unverified");
  }

  const decisionWithMinutes = async (id, kind, subjectId, subjectRevision) => {
    const decision = await read("decision", id);
    if (!decision || decision.kind !== kind || decision.subjectId !== subjectId ||
        !Number.isSafeInteger(subjectRevision) || decision.subjectRevision !== subjectRevision) return null;
    const minutes = await read("minutes", decision.minutesId);
    return validId(decision.authority) && minutes?.authority === decision.authority &&
      Array.isArray(minutes.decisionIds) && minutes.decisionIds.includes(decision.id) ? decision : null;
  };

  const policy = await read("policy", dossier.policyId);
  if (!policy || policy.status !== "effective" || policy.action !== action ||
      !await decisionWithMinutes(policy.adoptionActId, "adopt_policy", policy.id, policy.revision)) {
    return refuse("policy_pending");
  }

  let budget;
  if (policy.budget === true) {
    const version = await read("budget", dossier.budgetVersionId);
    const adoption = await decisionWithMinutes(version?.adoptionActId, "adopt_budget", version?.id, version?.revision);
    if (!version || adoption?.authority !== "AGO") return refuse("budget_adoption_missing");
    budget = {
      ...version, versionId: version.id,
      adoption: { authority: adoption.authority, minutesId: adoption.minutesId, versionId: version.id, recordedOn: adoption.recordedOn }
    };
  }

  const refs = dossier.proofIds;
  if (!Array.isArray(policy.signatures) || !Array.isArray(refs?.signatures) ||
      refs.signatures.length !== policy.signatures.length || new Set(refs.signatures).size !== refs.signatures.length) {
    return refuse("signature_invalid");
  }
  const mandates = new Map();
  const loadProof = async id => {
    const proof = await read("proof", id);
    if (!proof || proof.proofId !== id) return null;
    const mandate = await read("mandate", proof.mandateId);
    if (!mandate) return null;
    const grant = await decisionWithMinutes(mandate.authorityActId, "grant_mandate", mandate.id, mandate.revision);
    if (!grant || grant.subjectUid !== mandate.holderUid) return null;
    if (mandate.delegation) {
      const delegate = mandate.delegation;
      const signed = await decisionWithMinutes(delegate.actId, "delegate_mandate", mandate.id, mandate.revision);
      const issuer = await read("decision", delegate.issuerAuthorityActId);
      if (signed?.issuerUid !== delegate.issuerUid || issuer?.kind !== "grant_mandate" ||
          issuer.subjectUid !== delegate.issuerUid) return null;
    }
    mandates.set(mandate.id, mandate);
    return proof;
  };
  const proofs = {
    signatures: await Promise.all(refs.signatures.map(loadProof)),
    technicalReview: policy.technicalReview === true ? await loadProof(refs.technicalReview) : null,
    independentControl: policy.independentControl === true ? await loadProof(refs.independentControl) : null,
    institutionalApproval: policy.approvalBody !== null ? await loadProof(refs.institutionalApproval) : null
  };
  if (proofs.institutionalApproval) {
    const proof = proofs.institutionalApproval;
    const decision = await decisionWithMinutes(proof.decisionId, "approve_dossier", dossier.id, dossier.revision);
    if (decision?.authority !== proof.authority || decision?.minutesId !== proof.minutesId ||
        decision?.evidenceDigest !== dossier.evidenceDigest) return refuse("institutional_approval_missing");
  }
  return evaluateInstitutionalApproval({ dossier, policy, proofs, mandates, budget, asOfDate });
}
