import { prepareMeetingRevision, qualifyMeetingMinutes } from "./meeting-minutes.mjs";

const id = value => typeof value === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(value);
const digest = value => typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
const version = value => Number.isSafeInteger(value) && value >= 1;
const refusal = reason => ({ ok: false, reason });
const key = (name, revision) => name + "_" + revision;
const originalKinds = new Set(["notice", "quorum", "proxy", "vote", "document", "mandate", "delegation", "policy", "signature"]);

export function createStagingMeetingCircuits({ app, getFirestore, authorize, serverTimestamp }) {
  if (app?.options?.projectId !== "wat-connect-staging" ||
      !/^(127\.0\.0\.1|localhost|\[::1\]):\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST ?? "")) {
    throw new Error("Circuits du Secrétariat réservés à l’émulateur local.");
  }
  if (typeof authorize !== "function" || typeof serverTimestamp !== "function") throw new TypeError("Politique de recette requise.");
  const db = getFirestore(app);

  function run(actorUid, handler) {
    if (!id(actorUid)) return Promise.resolve(refusal("permission_denied"));
    return db.runTransaction(async transaction => {
      const reads = new Map();
      const readDocument = path => {
        if (!reads.has(path)) reads.set(path, transaction.get(db.doc(path)).then(row => row.exists ? row.data() : null));
        return reads.get(path);
      };
      const allowed = (action, authority, meetingId, kind) => authorize({ actorUid, action, authority, meetingId, kind, readDocument });
      const write = (path, data) => transaction.create(db.doc(path), data);

      async function original(name, revision) {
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

      async function checked(name, { kind, authority, meetingId, revision } = {}) {
        const source = await original(name, revision);
        if (!source || source.kind !== kind || source.authority !== authority ||
            (meetingId !== undefined && source.meetingId !== meetingId)) return null;
        const receipt = await readDocument("governanceOriginalChecks/" + key(name, source.revision));
        return receipt?.digest === source.digest && id(receipt.verifiedBy) && receipt.verifiedBy !== source.submittedBy
          ? { id: name, revision: source.revision, digest: source.digest }
          : null;
      }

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

      return handler({ readDocument, allowed, write, original, matchesOriginal, bindMeetingOriginals, transaction });
    });
  }

  return {
    verifyOriginal({ actorUid, id: name, revision, inspectedDigest }) {
      if (!version(revision) || !digest(inspectedDigest)) return Promise.resolve(refusal("original_invalid"));
      return run(actorUid, async ({ readDocument, allowed, write, original }) => {
        const source = await original(name, revision);
        if (!source || source.digest !== inspectedDigest) return refusal("original_changed");
        if (source.submittedBy === actorUid ||
            await allowed("verifyOriginal", source.authority, source.meetingId, source.kind) !== true) return refusal("permission_denied");
        const path = "governanceOriginalChecks/" + key(name, revision);
        const previous = await readDocument(path);
        if (previous) return previous.digest === source.digest && id(previous.verifiedBy) && previous.verifiedBy !== source.submittedBy
          ? { ok: true, replayed: true } : refusal("original_changed");
        write(path, { digest: source.digest, verifiedBy: actorUid, verifiedAt: serverTimestamp() });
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

    qualifyMinutes({ actorUid, id: name, revision, asOfDate, signatureIds }) {
      if (!id(name) || !version(revision) || !Array.isArray(signatureIds) || signatureIds.length !== 2 ||
          !signatureIds.every(id) || signatureIds[0] === signatureIds[1]) return Promise.resolve(refusal("invalid_meeting"));
      return run(actorUid, async ({ readDocument, allowed, write, matchesOriginal, bindMeetingOriginals }) => {
        const head = await readDocument("governanceMeetingHeads/" + name);
        const suffix = key(name, revision);
        const record = await readDocument("governanceMeetingVersions/" + suffix);
        if (head?.revision !== revision || record?.id !== name ||
            record.revision !== revision || head.authority !== record.authority) return refusal("revision_conflict");
        if (await allowed("qualifyMinutes", record.authority, record.meetingId) !== true) return refusal("permission_denied");
        const originals = await bindMeetingOriginals(record);
        if (!originals || !Array.isArray(record.originals) || originals.length !== record.originals.length ||
            originals.some((row, i) => row.id !== record.originals[i].id || row.revision !== record.originals[i].revision ||
              row.digest !== record.originals[i].digest)) return refusal("original_changed");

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
        write(path, { ...result.minutes, qualifiedBy: actorUid, qualifiedAt: serverTimestamp(), signatureIds });
        return { ...result, replayed: false };
      });
    }
  };
}
