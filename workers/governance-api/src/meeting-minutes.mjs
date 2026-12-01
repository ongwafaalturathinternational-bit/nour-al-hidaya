import { evaluateInstitutionalApproval } from "../../finance-api/src/institutional-approval.mjs";
import { validFinanceDate } from "../../finance-api/src/register-validation.mjs";

const id = value => typeof value === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(value);
const unique = values => new Set(values).size === values.length;
const refusal = reason => ({ ok: false, reason });
const action = "meeting.minutes.sign";
const signatureRoles = ["presidence", "secretariat_general"];
const compareId = (left, right) => left === right ? 0 : left < right ? -1 : 1;

async function digestMinutes(revision) {
  const body = JSON.stringify(revision, (_, value) =>
    value && typeof value === "object" && !Array.isArray(value)
      ? Object.fromEntries(Object.keys(value).sort().map(key => [key, value[key]]))
      : value);
  const bytes = new TextEncoder().encode(body);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}

export async function prepareMeetingRevision(draft, previous = null, originals) {
  if (!draft || ![draft.id, draft.meetingId, draft.authority, draft.authorUid, draft.noticeId, draft.quorumProofId].every(id) ||
      !validFinanceDate(draft.actDate)) return refusal("invalid_meeting");
  if (previous && (previous.id !== draft.id || previous.meetingId !== draft.meetingId || previous.authority !== draft.authority ||
      !Number.isSafeInteger(previous.revision) || previous.revision < 1 || previous.revision >= Number.MAX_SAFE_INTEGER ||
      !/^[a-f0-9]{64}$/.test(previous.evidenceDigest))) return refusal("revision_conflict");
  const { present, represented, agenda, decisions, documents } = draft;
  if (!Array.isArray(present) || !present.every(id) || !unique(present) ||
      !Array.isArray(represented) || !represented.every(row => id(row?.memberUid) &&
        present.includes(row.representativeUid) && !present.includes(row.memberUid) && id(row.proxyProofId)) ||
      !unique(represented.map(row => row.memberUid))) return refusal("invalid_attendance");
  if (!Array.isArray(agenda) || !agenda.length || !agenda.every(item => id(item?.id) &&
      typeof item.subject === "string" && item.subject.trim().length > 0) ||
      !unique(agenda.map(item => item.id))) return refusal("invalid_agenda");
  const agendaIds = new Set(agenda.map(item => item.id));
  if (!Array.isArray(decisions) || !decisions.every(row => id(row?.id) && agendaIds.has(row.itemId) &&
      id(row.voteProofId) && id(row.responsibleUid) &&
      ["for", "against", "abstain"].every(key => Number.isSafeInteger(row.votes?.[key]) && row.votes[key] >= 0)) ||
      !unique(decisions.map(row => row.id))) return refusal("invalid_decision");
  if (!Array.isArray(documents) || !documents.every(row => id(row?.id) && Number.isSafeInteger(row.revision) && row.revision > 0) ||
      !unique(documents.map(row => row.id))) return refusal("invalid_documents");

  const revision = {
    id: draft.id, meetingId: draft.meetingId, authority: draft.authority, authorUid: draft.authorUid,
    actDate: draft.actDate, noticeId: draft.noticeId, quorumProofId: draft.quorumProofId,
    revision: previous ? previous.revision + 1 : 1, previousDigest: previous?.evidenceDigest ?? null,
    present: [...present].sort(),
    represented: represented.map(({ memberUid, representativeUid, proxyProofId }) => ({ memberUid, representativeUid, proxyProofId }))
      .sort((a, b) => compareId(a.memberUid, b.memberUid)),
    agenda: agenda.map(({ id, subject }) => ({ id, subject })),
    decisions: decisions.map(({ id, itemId, voteProofId, responsibleUid, votes }) => ({
      id, itemId, voteProofId, responsibleUid, votes: { for: votes.for, against: votes.against, abstain: votes.abstain }
    })),
    documents: documents.map(({ id, revision }) => ({ id, revision })).sort((a, b) => compareId(a.id, b.id)),
    ...(originals ? { originals } : {})
  };
  return { ok: true, record: { ...revision, evidenceDigest: await digestMinutes(revision) } };
}

// Cette qualification porte sur le PV. Les décisions gardent leurs propres conditions d’exécution.
export async function qualifyMeetingMinutes({ record, policy, proofs, mandates, asOfDate }) {
  if (!record) return refusal("invalid_meeting");
  const { evidenceDigest, ...revision } = record;
  if (await digestMinutes(revision) !== evidenceDigest) return refusal("minutes_revision_changed");
  if (policy?.action !== action || policy.approvalBody !== null ||
      policy.budget !== false || policy.technicalReview !== false || policy.independentControl !== false ||
      !Array.isArray(policy.signatures) || policy.signatures.length !== signatureRoles.length ||
      !signatureRoles.every(role => policy.signatures.includes(role))) return refusal("policy_pending");
  const signatures = proofs?.signatures;
  if (!Array.isArray(signatures) || !(mandates instanceof Map)) return refusal("signature_invalid");
  const secretary = signatures.find(proof => proof?.function === "secretariat_general");
  if (secretary?.actorUid !== record.authorUid) return refusal("secretary_signature_missing");
  for (const proof of signatures) {
    const mandate = mandates.get(proof?.mandateId);
    if (mandate?.verificationStatus !== "verified" || !Array.isArray(mandate.authorities) ||
        !mandate.authorities.includes(record.authority)) return refusal("signature_invalid");
  }
  const decision = evaluateInstitutionalApproval({
    dossier: { ...record, action }, policy, proofs, mandates, asOfDate
  });
  if (!decision.ok) return decision;
  return {
    ok: true,
    minutes: {
      id: record.id, revision: record.revision, evidenceDigest, authority: record.authority,
      decisionIds: record.decisions.map(row => row.id)
    }
  };
}
