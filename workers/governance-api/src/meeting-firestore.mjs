import { prepareMeetingRevision, qualifyMeetingMinutes } from "./meeting-minutes.mjs";
import { validFinanceDate } from "../../finance-api/src/register-validation.mjs";

const id = value => typeof value === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(value);
const digest = value => typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
const version = value => Number.isSafeInteger(value) && value >= 1;
const refusal = reason => ({ ok: false, reason });
const key = (name, revision) => name + "_" + revision;
const originalKinds = new Set([
  "notice", "quorum", "proxy", "vote", "document", "mandate", "delegation", "policy", "signature", "decision", "execution"
]);

const originalCheckPath = (name, revision) => "governanceOriginalContentChecks/" + key(name, revision);

function sameOriginal(current, inspected) {
  return current && current.id === inspected.id && current.revision === inspected.revision &&
    current.digest === inspected.digest && current.kind === inspected.kind &&
    current.authority === inspected.authority && current.meetingId === inspected.meetingId &&
    current.submittedBy === inspected.submittedBy && current.decisionId === inspected.decisionId;
}

function sameOriginals(current, previous) {
  return Array.isArray(current) && Array.isArray(previous) && current.length === previous.length &&
    current.every((row, i) => row.id === previous[i]?.id && row.revision === previous[i]?.revision && row.digest === previous[i]?.digest);
}

async function readCurrentOriginal(readDocument, name, revision) {
  if (!id(name) || (revision !== undefined && !version(revision))) return null;
  const head = await readDocument("governanceOriginalHeads/" + name);
  if (!version(head?.revision) || (revision !== undefined && head.revision !== revision)) return null;
  const suffix = key(name, head.revision);
  const source = await readDocument("governanceOriginalVersions/" + suffix);
  if (source?.id !== name || source.revision !== head.revision || !originalKinds.has(source.kind) ||
      !id(source.authority) || !id(source.meetingId) || !id(source.submittedBy) || !digest(source.digest)) return null;
  if (await readDocument("governanceOriginalWithdrawals/" + suffix)) return null;
  return source;
}

export async function readVerifiedGovernanceOriginal(readDocument, name, { kind, authority, meetingId, revision, decisionId }) {
  const source = await readCurrentOriginal(readDocument, name, revision);
  if (!source || source.kind !== kind || source.authority !== authority ||
      (meetingId !== undefined && source.meetingId !== meetingId) ||
      (decisionId !== undefined && source.decisionId !== decisionId)) return null;
  const receipt = await readDocument(originalCheckPath(name, source.revision));
  return receipt?.digest === source.digest && id(receipt.verifiedBy) && receipt.verifiedBy !== source.submittedBy
    ? { id: name, revision: source.revision, digest: source.digest }
    : null;
}

export function createStagingMeetingCircuits({
  app, getFirestore, authorize, serverTimestamp, readOriginalContent, currentDate
}) {
  if (app?.options?.projectId !== "wat-connect-staging" ||
      !/^(127\.0\.0\.1|localhost|\[::1\]):\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST ?? "")) {
    throw new Error("Circuits du Secrétariat réservés à l’émulateur local.");
  }
  if (typeof authorize !== "function" || typeof serverTimestamp !== "function" ||
      typeof readOriginalContent !== "function" || typeof currentDate !== "function") {
    throw new TypeError("Politique, lecteur privé et date serveur de recette requis.");
  }
  const db = getFirestore(app);

  function run(actorUid, handler) {
    if (!id(actorUid)) return Promise.resolve(refusal("permission_denied"));
    return db.runTransaction(async transaction => {
      const asOfDate = currentDate();
      if (!validFinanceDate(asOfDate)) return refusal("verification_date_unavailable");
      const reads = new Map();
      const readDocument = path => {
        if (!reads.has(path)) reads.set(path, transaction.get(db.doc(path)).then(row => row.exists ? row.data() : null));
        return reads.get(path);
      };
      const allowed = (action, authority, meetingId, kind) =>
        authorize({ actorUid, action, authority, meetingId, kind, asOfDate, readDocument });
      const write = (path, data) => transaction.create(db.doc(path), data);

      const original = (name, revision) => readCurrentOriginal(readDocument, name, revision);
      const checked = (name, scope) => readVerifiedGovernanceOriginal(readDocument, name, scope);

      async function matchesOriginal({ name, revision, expectedDigest, ...scope }) {
        if (!version(revision) || !digest(expectedDigest)) return false;
        return (await checked(name, { ...scope, revision }))?.digest === expectedDigest;
      }

      async function bindMeetingOriginals(record) {
        const refs = [
          { id: record.noticeId, kind: "notice" }, { id: record.quorumProofId, kind: "quorum" },
          ...record.represented.map(row => ({ id: row.proxyProofId, kind: "proxy" })),
          ...record.decisions.map(row => ({ id: row.voteProofId, kind: "vote" })),
          ...record.documents.map(row => ({ ...row, kind: "document" }))
        ];
        const pinned = await Promise.all(refs.map(ref => checked(ref.id, {
          kind: ref.kind, authority: record.authority, meetingId: record.meetingId, revision: ref.revision
        })));
        return pinned.every(Boolean) ? pinned : null;
      }

      return handler({ readDocument, allowed, write, original, matchesOriginal, bindMeetingOriginals, transaction, asOfDate });
    });
  }

  return {
    async verifyOriginal({ actorUid, id: name, revision }) {
      if (!id(name) || !version(revision)) return refusal("original_invalid");
      const access = await run(actorUid, async ({ original, allowed }) => {
        const source = await original(name, revision);
        if (!source) return refusal("original_changed");
        if (source.submittedBy === actorUid ||
            await allowed("verifyOriginal", source.authority, source.meetingId, source.kind) !== true) return refusal("permission_denied");
        return { ok: true, source };
      });
      if (!access.ok) return access;

      const inspected = access.source;
      let bytes;
      try {
        bytes = await readOriginalContent({
          id: name, revision, digest: inspected.digest, kind: inspected.kind,
          authority: inspected.authority, meetingId: inspected.meetingId
        });
      } catch {
        return refusal("original_unavailable");
      }
      if (!(bytes instanceof Uint8Array) || bytes.byteLength === 0) return refusal("original_unavailable");
      const hash = await crypto.subtle.digest("SHA-256", bytes);
      const actual = Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, "0")).join("");
      if (actual !== inspected.digest) return refusal("original_changed");

      return run(actorUid, async ({ readDocument, allowed, write, original, asOfDate }) => {
        const source = await original(name, revision);
        if (!sameOriginal(source, inspected)) return refusal("original_changed");
        if (source.submittedBy === actorUid ||
            await allowed("verifyOriginal", source.authority, source.meetingId, source.kind) !== true) return refusal("permission_denied");
        const path = originalCheckPath(name, revision);
        const previous = await readDocument(path);
        if (previous) return previous.digest === source.digest && id(previous.verifiedBy) && previous.verifiedBy !== source.submittedBy
          ? { ok: true, replayed: true } : refusal("original_changed");
        write(path, { digest: source.digest, verifiedBy: actorUid, verifiedOn: asOfDate, verifiedAt: serverTimestamp() });
        return { ok: true, replayed: false };
      });
    },

    prepareMinutes({ actorUid, draft, expectedRevision }) {
      if (!id(draft?.id) || !id(draft?.authority) || !id(draft?.meetingId) ||
          !(expectedRevision === 0 || version(expectedRevision))) return Promise.resolve(refusal("invalid_meeting"));
      return run(actorUid, async ({ readDocument, allowed, write, bindMeetingOriginals, transaction }) => {
        if (draft.authorUid !== actorUid || await allowed("prepareMinutes", draft.authority, draft.meetingId) !== true) {
          return refusal("permission_denied");
        }
        const headPath = "governanceMeetingHeads/" + draft.id;
        const head = await readDocument(headPath);
        if ((head?.revision ?? 0) !== expectedRevision) return refusal("revision_conflict");
        const previous = head ? await readDocument("governanceMeetingVersions/" + key(draft.id, expectedRevision)) : null;
        if (head && !previous) return refusal("revision_conflict");
        const prepared = await prepareMeetingRevision(draft, previous);
        if (!prepared.ok) return prepared;
        const originals = await bindMeetingOriginals(prepared.record);
        if (!originals) return refusal("original_unverified");
        const { record } = await prepareMeetingRevision(draft, previous, originals);
        write("governanceMeetingVersions/" + key(draft.id, record.revision), record);
        transaction.set(db.doc(headPath), { revision: record.revision, authority: record.authority });
        return { ok: true, record };
      });
    },

    qualifyMinutes({ actorUid, id: name, revision, signatureIds }) {
      if (!id(name) || !version(revision) || !Array.isArray(signatureIds) || signatureIds.length !== 2 ||
          !signatureIds.every(id) || signatureIds[0] === signatureIds[1]) return Promise.resolve(refusal("invalid_meeting"));
      return run(actorUid, async ({ readDocument, allowed, write, matchesOriginal, bindMeetingOriginals, asOfDate }) => {
        const head = await readDocument("governanceMeetingHeads/" + name);
        const suffix = key(name, revision);
        const record = await readDocument("governanceMeetingVersions/" + suffix);
        if (head?.revision !== revision || record?.id !== name ||
            record.revision !== revision || head.authority !== record.authority) return refusal("revision_conflict");
        if (await allowed("qualifyMinutes", record.authority, record.meetingId) !== true) return refusal("permission_denied");
        const originals = await bindMeetingOriginals(record);
        if (!sameOriginals(originals, record.originals)) return refusal("original_changed");

        const authority = record.authority;
        const policy = await readDocument("governanceMeetingPolicies/" + authority);
        if (policy?.status !== "effective" || !await matchesOriginal({
          name: policy.adoptionActId, revision: policy.adoptionActRevision, expectedDigest: policy.adoptionActDigest, kind: "policy", authority
        })) {
          return refusal("policy_pending");
        }
        const mandates = new Map();
        const signatures = [];
        for (const signatureId of signatureIds) {
          const proof = await readDocument("governanceMeetingSignatures/" + signatureId);
          if (proof?.proofId !== signatureId || !id(proof.mandateId) || !await matchesOriginal({
            name: proof.originalId, revision: proof.originalRevision, expectedDigest: proof.originalDigest,
            kind: "signature", authority, meetingId: record.meetingId
          })) {
            return refusal("signature_invalid");
          }
          const mandate = await readDocument("governanceMandates/" + proof.mandateId);
          if (!mandate || !await matchesOriginal({
            name: mandate.authorityActId, revision: mandate.authorityActRevision,
            expectedDigest: mandate.authorityActDigest, kind: "mandate", authority
          })) return refusal("signature_invalid");
          const delegation = mandate.delegation;
          if (delegation && (!await matchesOriginal({
            name: delegation.actId, revision: delegation.actRevision, expectedDigest: delegation.actDigest, kind: "delegation", authority
          }) || !await matchesOriginal({
            name: delegation.issuerAuthorityActId, revision: delegation.issuerAuthorityActRevision,
            expectedDigest: delegation.issuerAuthorityActDigest, kind: "mandate", authority
          }))) return refusal("signature_invalid");
          mandates.set(proof.mandateId, mandate);
          signatures.push(proof);
        }
        const result = await qualifyMeetingMinutes({ record, policy, proofs: { signatures }, mandates, asOfDate });
        if (!result.ok) return result;
        const path = "governanceQualifiedMinutes/" + suffix;
        const existing = await readDocument(path);
        if (existing) return existing.evidenceDigest === result.minutes.evidenceDigest
          ? { ...result, replayed: true }
          : refusal("revision_conflict");
        write(path, { ...result.minutes, qualifiedBy: actorUid, qualifiedOn: asOfDate, qualifiedAt: serverTimestamp(), signatureIds });
        return { ...result, replayed: false };
      });
    },

    recordDecisionExecution({ actorUid, decisionId, revision, proof }) {
      if (!id(decisionId) || !version(revision) || !id(proof?.id) ||
          !version(proof.revision) || !digest(proof.digest)) return Promise.resolve(refusal("execution_invalid"));
      return run(actorUid, async ({ readDocument, allowed, write, matchesOriginal, bindMeetingOriginals, asOfDate }) => {
        const suffix = key(decisionId, revision);
        const head = await readDocument("governanceDecisionHeads/" + decisionId);
        const decision = await readDocument("governanceDecisionAuthorizations/" + suffix);
        if (head?.revision !== revision || decision?.id !== decisionId || decision.revision !== revision ||
            decision.status !== "executable" || !id(decision.authority) || !id(decision.meetingId) ||
            !id(decision.minutesId) || !version(decision.minutesRevision) || !digest(decision.minutesDigest) ||
            !validFinanceDate(decision.effectiveOn) || !validFinanceDate(decision.expiresOn) ||
            asOfDate < decision.effectiveOn || asOfDate > decision.expiresOn) return refusal("decision_not_executable");
        if (decision.responsibleUid !== actorUid ||
            await allowed("recordDecisionExecution", decision.authority, decision.meetingId) !== true) return refusal("permission_denied");

        const scope = { authority: decision.authority, meetingId: decision.meetingId, decisionId };
        if (!await matchesOriginal({
          ...scope, kind: "decision", name: decision.adoptionId,
          revision: decision.adoptionRevision, expectedDigest: decision.adoptionDigest
        })) return refusal("decision_not_executable");
        const minutesSuffix = key(decision.minutesId, decision.minutesRevision);
        const minutesHead = await readDocument("governanceMeetingHeads/" + decision.minutesId);
        const minutes = await readDocument("governanceMeetingVersions/" + minutesSuffix);
        const signed = await readDocument("governanceQualifiedMinutes/" + minutesSuffix);
        if (minutesHead?.revision !== decision.minutesRevision || minutes?.evidenceDigest !== decision.minutesDigest ||
            signed?.evidenceDigest !== decision.minutesDigest || minutes.authority !== decision.authority ||
            minutes.meetingId !== decision.meetingId || !Array.isArray(minutes.decisions) ||
            !minutes.decisions.some(row => row.id === decisionId && row.responsibleUid === actorUid)) return refusal("minutes_changed");
        const originals = await bindMeetingOriginals(minutes);
        if (!sameOriginals(originals, minutes.originals)) return refusal("minutes_changed");

        if (!await matchesOriginal({ ...scope, kind: "execution", name: proof.id, revision: proof.revision, expectedDigest: proof.digest })) {
          return refusal("execution_unverified");
        }
        const path = "governanceDecisionExecutions/" + suffix;
        const previous = await readDocument(path);
        if (previous) return previous.proof?.id === proof.id && previous.proof.revision === proof.revision && previous.proof.digest === proof.digest
          ? { ok: true, replayed: true }
          : refusal("execution_conflict");
        write(path, { decisionId, revision, minutesId: decision.minutesId, minutesRevision: decision.minutesRevision,
          actorUid, proof: { id: proof.id, revision: proof.revision, digest: proof.digest },
          recordedOn: asOfDate, recordedAt: serverTimestamp() });
        return { ok: true, replayed: false };
      });
    }
  };
}
