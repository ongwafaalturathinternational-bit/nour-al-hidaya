import { isRegistrationOperationId } from "../../learning-api/src/registration-idempotency.js";
import { mandateCovers } from "../../finance-api/src/institutional-approval.mjs";
import { validFinanceDate } from "../../finance-api/src/register-validation.mjs";
import { readVerifiedGovernanceOriginal } from "./meeting-firestore.mjs";

const identifier = value => typeof value === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(value);
const refuse = reason => ({ ok: false, reason });
const sameEvidence = (left, right) => Array.isArray(left) && Array.isArray(right) &&
  left.length === right.length && left.every((proof, index) =>
    proof.id === right[index]?.id && proof.revision === right[index]?.revision && proof.digest === right[index]?.digest);
const transitions = {
  review: ["authority", "draft", "reviewed"],
  activate: ["administrator", "reviewed", "active"],
  revoke: ["authority", "active", "revoked"],
  recuse: ["holder", "active", "active"]
};

export function createStagingMandateRegister({
  app, getFirestore, namespace, authority, meetingId, dossierId, holders, acts, scopes, limits, currentDate, serverTimestamp
}) {
  if (app?.options?.projectId !== "wat-connect-staging" ||
      !/^(127\.0\.0\.1|localhost|\[::1\]):\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST ?? "") ||
      ![namespace, authority, meetingId, dossierId].every(identifier)) {
    throw new Error("Registre des mandats réservé à une recette fictive sur l’émulateur local.");
  }
  const db = getFirestore(app);
  const root = "governanceMandateWorkspaces/" + namespace;
  const register = root + "/dossiers";
  const profiles = new Set(["secretary", "authority", "administrator", "holder"]);
  const canRead = (profile, record) => profiles.has(profile) && (profile !== "holder" || record.holder === "president");
  const read = (transaction, path) => transaction.get(db.doc(path)).then(snapshot => snapshot.exists ? snapshot.data() : null);

  function isCandidate(draft) {
    return draft && ["president", "secretary"].includes(draft.holder) && ["direct", "delegated"].includes(draft.type) &&
      (draft.type === "direct" || draft.holder === "president") &&
      validFinanceDate(draft.startsOn) && validFinanceDate(draft.endsOn) && draft.startsOn <= draft.endsOn &&
      draft.startsOn >= limits.startsOn && draft.endsOn <= limits.endsOn &&
      scopes.includes(draft.scope) && (draft.type !== "delegated" || draft.scope === limits.delegatedScope) &&
      (draft.exclusion === null || scopes.includes(draft.exclusion));
  }

  function proofRefs(record) {
    return [[acts[record.holder], "mandate"], ...(record.type === "delegated" ?
      [[acts.delegation, "delegation"], [acts.issuer, "mandate"]] : [])];
  }

  async function getEvidence(transaction, record) {
    const evidence = await Promise.all(proofRefs(record).map(([ref, kind]) => readVerifiedGovernanceOriginal(
      path => read(transaction, path), ref, { kind, authority, meetingId }
    )));
    return evidence.every(Boolean) ? evidence : null;
  }

  function effectiveMandate(record, { uid, role }, [act, delegation, issuer]) {
    return {
      holderUid: uid, function: role, authorityActId: act.id, authorityActRevision: act.revision, authorityActDigest: act.digest,
      startsOn: record.startsOn, endsOn: record.endsOn, scopes: [record.scope],
      exclusions: record.exclusion === null ? [] : [record.exclusion], authorities: [authority],
      recused: false, recusedDossiers: record.recused ? [dossierId] : [], revokedOn: record.revokedOn,
      verificationStatus: "verified",
      ...(delegation ? { delegation: {
        actId: delegation.id, actRevision: delegation.revision, actDigest: delegation.digest,
        issuerAuthorityActId: issuer.id, issuerAuthorityActRevision: issuer.revision, issuerAuthorityActDigest: issuer.digest,
        issuerUid: holders.issuer.uid, startsOn: record.startsOn, endsOn: record.endsOn, scopes: [record.scope]
      } } : {})
    };
  }

  function summarize(record, date, proofCurrent) {
    const badge = record.status === "active" && date > record.endsOn ? "expired" : record.status;
    const soon = Date.parse(record.endsOn) - Date.parse(date);
    const holder = holders[record.holder];
    const mandate = record.evidence && effectiveMandate(record, holder, record.evidence);
    return {
      id: record.id, revision: record.revision, holder: holder.label, type: record.type, authority: "Assemblée fictive",
      function: holder.role, scope: record.scope, exclusion: record.exclusion, startsOn: record.startsOn, endsOn: record.endsOn,
      status: badge, recused: record.recused, revokedOn: record.revokedOn,
      expiryNotice: badge === "active" && soon >= 0 && soon <= 30 * 86400000 ? { reference: record.id, dueOn: record.endsOn } : null,
      usable: badge === "active" && proofCurrent &&
        mandateCovers(mandate, { actorUid: holder.uid, function: holder.role, recordedOn: date },
          { id: dossierId, action: record.scope, actDate: date }, date)
    };
  }

  return {
    async list(profile) {
      if (!profiles.has(profile)) return refuse("permission_denied");
      return db.runTransaction(async transaction => {
        const date = currentDate();
        if (!validFinanceDate(date)) return refuse("verification_date_unavailable");
        const snapshot = await transaction.get(db.collection(register));
        const records = snapshot.docs.map(doc => doc.data()).filter(record => canRead(profile, record));
        const dossiers = await Promise.all(records.map(async record => {
          const evidence = record.status === "active" ? await getEvidence(transaction, record) : null;
          return summarize(record, date, sameEvidence(evidence, record.evidence));
        }));
        return { ok: true, dossiers };
      }, { readOnly: true });
    },
    async change(profile, command) {
      const operation = command?.operation;
      const prepare = operation === "prepare";
      const rule = Object.hasOwn(transitions, operation) ? transitions[operation] : null;
      if (prepare ? profile !== "secretary" : !rule || rule[0] !== profile) return refuse("permission_denied");
      if (prepare ? !isCandidate(command.draft) || !isRegistrationOperationId(command.operationId) : !identifier(command.id) ||
        !Number.isSafeInteger(command.revision) || command.revision < 1) return refuse("invalid_request");
      const id = prepare ? "prep-" + command.operationId.toLowerCase() : command.id;
      return db.runTransaction(async transaction => {
        const date = currentDate();
        if (!validFinanceDate(date)) return refuse("verification_date_unavailable");
        const path = register + "/" + id;
        let next;
        if (prepare) {
          const { holder, type, startsOn, endsOn, scope, exclusion } = command.draft;
          const draft = { holder, type, startsOn, endsOn, scope, exclusion };
          const existing = await read(transaction, path);
          if (existing) {
            if (Object.entries(draft).some(([field, value]) => existing[field] !== value)) {
              return refuse("operation_conflict");
            }
            const evidence = existing.status === "active" ? await getEvidence(transaction, existing) : null;
            return { ok: true, dossier: summarize(existing, date, sameEvidence(evidence, existing.evidence)), replayed: true };
          }
          next = {
            id, ...draft, revision: 1, status: "draft", recused: false,
            revokedOn: null, evidence: null
          };
        } else {
          const previous = await read(transaction, path);
          if (!previous || !canRead(profile, previous)) return refuse("permission_denied");
          if (previous.revision !== command.revision || previous.revision >= Number.MAX_SAFE_INTEGER) return refuse("revision_conflict");
          if (previous.status !== rule[1] || (operation === "recuse" && previous.recused)) return refuse("invalid_transition");
          next = { ...previous, revision: previous.revision + 1, status: rule[2] };
          if (operation === "review" || operation === "activate") {
            if (date > next.endsOn || (operation === "activate" && date < next.startsOn)) return refuse("mandate_date_invalid");
            const evidence = await getEvidence(transaction, next);
            if (!evidence || (operation === "activate" && !sameEvidence(evidence, previous.evidence))) {
              return refuse("mandate_evidence_changed");
            }
            next.evidence = evidence;
          }
          if (operation === "revoke") next.revokedOn = date;
          if (operation === "recuse") next.recused = true;
        }
        if (prepare) transaction.create(db.doc(path), next);
        else transaction.set(db.doc(path), next);
        transaction.create(db.doc(root + "/historique/" + id + "_" + next.revision),
          { ...next, profile, operation, recordedOn: date, recordedAt: serverTimestamp() });
        if (["activate", "revoke", "recuse"].includes(operation)) {
          transaction.set(db.doc("governanceMandates/" + namespace + "-" + id),
            effectiveMandate(next, holders[next.holder], next.evidence));
        }
        return { ok: true, dossier: summarize(next, date, ["activate", "revoke", "recuse"].includes(operation)) };
      });
    }
  };
}
