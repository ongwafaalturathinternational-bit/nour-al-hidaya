import { validFinanceDate } from "../../finance-api/src/register-validation.mjs";

const id = value => typeof value === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(value);
const revision = value => Number.isSafeInteger(value) && value > 0;
const digest = value => typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
const areas = {
  mandates: "governance.mandates.read",
  correspondence: "governance.correspondence.read",
  meetings: "governance.meetings.read",
  decisions: "governance.decisions.read"
};

async function readDecision(read, { reference, minutesId }, authority) {
  const minutesHead = await read("governanceMeetingHeads/" + minutesId);
  if (minutesHead?.authority !== authority || !revision(minutesHead.revision)) return null;
  const minutesRevision = minutesHead.revision;
  const signed = await read("governanceQualifiedMinutes/" + minutesId + "_" + minutesRevision);
  const signedVersion = signed?.authority === authority && signed.id === minutesId &&
    signed.revision === minutesRevision && digest(signed.evidenceDigest) &&
    Array.isArray(signed.decisionIds) && signed.decisionIds.includes(reference);
  const head = await read("governanceDecisionHeads/" + reference);
  const suffix = revision(head?.revision) ? reference + "_" + head.revision : null;
  const act = suffix ? await read("governanceDecisionAuthorizations/" + suffix) : null;
  const linked = signedVersion && act?.authority === authority && act.id === reference && act.revision === head?.revision &&
    act.minutesId === minutesId && act.minutesRevision === minutesRevision && act.minutesDigest === signed?.evidenceDigest;
  if (!signedVersion && !linked) return null;
  const authorization = linked && act.status === "withdrawn" ? "withdrawn" : linked && signedVersion && act.status === "executable" &&
    id(act.adoptionId) && revision(act.adoptionRevision) && digest(act.adoptionDigest) ? "recorded" : "pending";
  const logged = linked && suffix ? await read("governanceDecisionExecutions/" + suffix) : null;
  const execution = logged?.decisionId === reference && logged.revision === head?.revision &&
    logged.minutesId === minutesId && logged.minutesRevision === minutesRevision ? "recorded" : "pending";
  return {
    reference, minutesRevision, decisionRevision: linked ? head.revision : null,
    minutes: signedVersion ? "signed" : "pending", authorization, execution,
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
  return async uid => {
    if (!id(uid)) return null;
    return db.runTransaction(async transaction => {
      const date = currentDate();
      if (!validFinanceDate(date)) throw new Error("Date serveur indisponible.");
      const read = path => transaction.get(db.doc(path)).then(snapshot => snapshot.exists ? snapshot.data() : null);
      const [staff, access] = await Promise.all([
        read("staffAccess/" + uid), read("governancePortalGrants/" + uid)
      ]);
      if (staff?.active !== true || !Array.isArray(staff.scopes) || access?.active !== true ||
          !Array.isArray(access.authorities) || access.authorities.length > 10) return null;

      const available = new Set();
      const decisions = new Map();
      for (const grant of access.authorities) {
        if (!id(grant?.authority) || !Array.isArray(grant.scopes) || !validFinanceDate(grant.startsOn) ||
            !validFinanceDate(grant.endsOn) || grant.startsOn > date || grant.endsOn < date ||
            (grant.revokedOn != null && (!validFinanceDate(grant.revokedOn) || grant.revokedOn <= date))) continue;
        for (const [area, scope] of Object.entries(areas)) {
          if (!grant.scopes.includes(scope) || !staff.scopes.includes(scope)) continue;
          available.add(area);
          if (area !== "decisions" || !Array.isArray(grant.decisionRefs) || grant.decisionRefs.length > 20) continue;
          for (const entry of grant.decisionRefs) {
            if (!id(entry?.reference) || !id(entry?.minutesId) || decisions.has(entry.reference)) continue;
            const decision = await readDecision(read, entry, grant.authority);
            if (decision) decisions.set(entry.reference, decision);
          }
        }
      }
      if (!available.size) return null;
      return { areas: [...available].sort(), decisions: [...decisions.values()] };
    }, { readOnly: true });
  };
}
