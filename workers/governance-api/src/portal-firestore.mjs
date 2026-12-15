import { validFinanceDate } from "../../finance-api/src/register-validation.mjs";
import { decisionAdoptionIsCurrent, decisionAuthorizationEvidenceIsCurrent,
  decisionAuthorizationInEffect, decisionMinutesAreCurrent, readDecisionAdoptionRecord } from "./meeting-firestore.mjs";

const id = value => typeof value === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(value);
const revision = value => Number.isSafeInteger(value) && value > 0;
const digest = value => typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
const areas = {
  mandates: "governance.mandates.read",
  correspondence: "governance.correspondence.read",
  meetings: "governance.meetings.read",
  decisions: "governance.decisions.read"
};

export function activePortalGrant(grant,date) {
  return id(grant?.authority) && Array.isArray(grant.scopes) && validFinanceDate(grant.startsOn) &&
    validFinanceDate(grant.endsOn) && grant.startsOn <= date && grant.endsOn >= date &&
    (grant.revokedOn == null || (validFinanceDate(grant.revokedOn) && grant.revokedOn > date));
}

async function readDecision(read, { reference, minutesId }, authority, date) {
  const minutesHead = await read("governanceMeetingHeads/" + minutesId);
  if (minutesHead?.authority !== authority || !revision(minutesHead.revision)) return null;
  const minutesRevision = minutesHead.revision;
  const signed = await read("governanceQualifiedMinutes/" + minutesId + "_" + minutesRevision);
  const signedVersion = signed?.authority === authority && signed.id === minutesId &&
    signed.revision === minutesRevision && digest(signed.evidenceDigest) &&
    Array.isArray(signed.decisionIds) && signed.decisionIds.includes(reference);
  if (!signedVersion) return null;
  const head = await read("governanceDecisionHeads/" + reference);
  const suffix = revision(head?.revision) ? reference + "_" + head.revision : null;
  const act = suffix ? await read("governanceDecisionAuthorizations/" + suffix) : null;
  const linked = act?.authority === authority && act.id === reference && act.revision === head?.revision &&
    act.minutesId === minutesId && act.minutesRevision === minutesRevision && act.minutesDigest === signed?.evidenceDigest;
  const adoptionRecord = await readDecisionAdoptionRecord(read, reference, minutesRevision);
  const source = adoptionRecord ?? (linked ? act : null);
  let adoption = "unverified";
  if (source?.id === reference && source.authority === authority && source.minutesId === minutesId &&
      source.minutesRevision === minutesRevision && source.minutesDigest === signed.evidenceDigest && id(source.meetingId)) {
    const minutes = await read("governanceMeetingVersions/" + minutesId + "_" + minutesRevision);
    if (minutes?.id === minutesId && minutes.authority === authority && minutes.revision === minutesRevision &&
        minutes.evidenceDigest === signed.evidenceDigest && minutes.meetingId === source.meetingId &&
        await decisionAdoptionIsCurrent(read, source)) adoption = "verified";
  }
  let authorization = "pending";
  if (linked && act.status === "withdrawn") authorization = "withdrawn";
  if (linked && adoption === "verified" &&
      decisionAuthorizationInEffect(act, act.expiresOn) && await decisionAuthorizationEvidenceIsCurrent(read, act, adoptionRecord) &&
      await decisionMinutesAreCurrent(read, act)) {
    authorization = date < act.effectiveOn ? "scheduled" : date > act.expiresOn ? "expired" : "recorded";
  }
  // Un retrait ultérieur change l’autorisation actuelle, tout en laissant visible la trace d’exécution.
  const logged = linked && suffix ? await read("governanceDecisionExecutions/" + suffix) : null;
  const execution = logged?.decisionId === reference && logged.revision === head?.revision &&
    logged.minutesId === minutesId && logged.minutesRevision === minutesRevision &&
    id(logged.actorUid) && logged.actorUid === act.responsibleUid && validFinanceDate(logged.recordedOn) &&
    id(logged.proof?.id) && revision(logged.proof.revision) && digest(logged.proof.digest) ? "recorded" : "pending";
  return {
    reference, minutesRevision, decisionRevision: linked ? head.revision : null,
    minutes: "signed", adoption, authorization, execution,
    dueOn: linked && validFinanceDate(act.expiresOn) ? act.expiresOn : null
  };
}

export function createStagingInstitutionalReader({ app, getFirestore, currentDate }) {
  if (app?.options?.projectId !== "wat-connect-staging" ||
      !/^(127\.0\.0\.1|localhost|\[::1\]):\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST ?? "") ||
      typeof currentDate !== "function") {
    throw new Error("Lecture institutionnelle réservée à l’émulateur local staging.");
  }
  const db = getFirestore(app);
  return workspaceReader(db,currentDate);
}

export function workspaceReader(db,currentDate) {
  return async uid => {
    if (!id(uid)) return null;
    return db.runTransaction(async transaction => {
      const date = currentDate();
      if (!validFinanceDate(date)) throw new Error("Date serveur indisponible.");
      const reads = new Map();
      const read = path => {
        if (!reads.has(path)) reads.set(path, transaction.get(db.doc(path)).then(snapshot => snapshot.exists ? snapshot.data() : null));
        return reads.get(path);
      };
      const [staff, access] = await Promise.all([
        read("staffAccess/" + uid), read("governancePortalGrants/" + uid)
      ]);
      if (staff?.active !== true || !Array.isArray(staff.scopes) || access?.active !== true ||
          !Array.isArray(access.authorities) || access.authorities.length > 10) return null;

      const available = new Set();
      const decisions = new Map();
      for (const grant of access.authorities) {
        if (!activePortalGrant(grant,date)) continue;
        for (const [area, scope] of Object.entries(areas)) {
          if (!grant.scopes.includes(scope) || !staff.scopes.includes(scope)) continue;
          available.add(area);
          if (area !== "decisions" || !Array.isArray(grant.decisionRefs) || grant.decisionRefs.length > 20) continue;
          for (const entry of grant.decisionRefs) {
            if (!id(entry?.reference) || !id(entry?.minutesId) || decisions.has(entry.reference)) continue;
            const decision = await readDecision(read, entry, grant.authority, date);
            if (decision) decisions.set(entry.reference, decision);
          }
        }
      }
      if (!available.size) return null;
      return { areas: [...available].sort(), decisions: [...decisions.values()] };
    }, { readOnly: true });
  };
}
