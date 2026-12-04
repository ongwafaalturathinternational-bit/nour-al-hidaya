import { createHash, randomUUID } from "node:crypto";
import { createStagingMeetingCircuits, decisionAdoptionIsCurrent, decisionAuthorizationEvidenceIsCurrent,
  decisionMinutesAreCurrent, readDecisionAdoptionRecord } from "../workers/governance-api/src/meeting-firestore.mjs";
import { createStagingMandateRegister } from "../workers/governance-api/src/mandate-register.mjs";
import { createCorrespondenceRecipe } from "./governance-correspondence-data.mjs";

const actDate = "2026-12-01";
const currentDate = "2026-12-02";
const signAction = "meeting.minutes.sign";
const refuse = reason => ({ ok: false, reason });

export async function createGovernanceRecipe({ app, getFirestore, serverTimestamp }) {
  const prefix = "recette-" + randomUUID();
  const name = part => prefix + "-" + part;
  const authority = name("assemblee");
  const meetingId = name("reunion");
  const decisionId = name("decision");
  const roles = {
    secretary: name("secretaire"),
    president: name("president"),
    verifier: name("controleur"),
    executor: name("responsable")
  };
  const pieceDefinitions = {
    notice: ["notice", "Convocation"],
    quorum: ["quorum", "Feuille de présences et constat de quorum"],
    proxy: ["proxy", "Procuration"],
    vote: ["vote", "Résultat du vote"],
    document: ["document", "Pièce GED référencée au registre du courrier"],
    policy: ["policy", "Cadre de signature simulé"],
    president: ["mandate", "Mandat de la présidence"],
    secretary: ["mandate", "Mandat du secrétariat"],
    delegation: ["delegation", "Délégation limitée à la signature"],
    issuer: ["mandate", "Mandat du délégant"],
    signaturePresident: ["signature", "Signature fictive de la présidence"],
    signatureSecretary: ["signature", "Signature fictive du secrétariat"],
    adoption: ["decision", "Acte d’adoption fictif et distinct du PV"],
    authorization: ["authorization", "Acte d’autorisation d’exécution fictif"],
    execution: ["execution", "Justificatif d’exécution fictif"]
  };
  function makeOriginal(key, minutesRevision) {
    const [kind, label] = pieceDefinitions[key];
    const id = name("piece-" + key + (minutesRevision ? "-pv-" + minutesRevision : ""));
    const bytes = Buffer.from("Donnée fictive de recette\n" + id + "\n" + label);
    const digest = createHash("sha256").update(bytes).digest("hex");
    return { id, label, kind, bytes, digest };
  }
  const initialPieces = ["notice", "quorum", "proxy", "vote", "document", "policy", "president", "secretary", "delegation", "issuer"];
  const originals = Object.fromEntries(initialPieces.map(key => [key, makeOriginal(key)]));
  const bytesByVersion = new Map();
  const circuits = createStagingMeetingCircuits({
    app, getFirestore, serverTimestamp, currentDate: () => currentDate,
    async readOriginalContent({ id, revision }) {
      return bytesByVersion.get(id + "_" + revision);
    },
    async authorize({ actorUid, action, authority: target, meetingId: meeting, readDocument }) {
      if (target !== authority || meeting !== meetingId) return false;
      const rights = await readDocument("governanceRecipeRights/" + actorUid);
      return rights?.active === true && rights.authority === authority && rights.actions.includes(action);
    }
  });
  const db = getFirestore(app);
  const write = (batch, collection, id, value) => batch.create(db.doc(collection + "/" + id), value);
  const verified = new Set();
  let documentVersion = 1;
  let minutes;
  let signaturesDeposited = 0;
  let adoptionDeposited = 0;
  let authorizationDeposited = 0;
  let signingFixturesReady = false;
  let qualified = false;
  let adopted = false;
  let authorized = false;
  let executed = false;
  const present = [roles.president, roles.secretary];
  const represented = [{ memberUid: name("membre"), representativeUid: roles.president, proxyProofId: originals.proxy.id }];
  const votes = { for: 2, against: 0, abstain: 1 };
  const subject = "Organisation d’une activité d’appui fictive";

  function deposit(batch, { id, kind, digest, bytes }) {
    bytesByVersion.set(id + "_1", bytes);
    write(batch, "governanceOriginalHeads", id, { revision: 1 });
    write(batch, "governanceOriginalVersions", id + "_1", {
      id, kind, digest, authority, meetingId, revision: 1, submittedBy: roles.secretary,
      ...(["decision", "authorization", "execution"].includes(kind) ? { decisionId } : {})
    });
  }

  const verifyOriginal = (id, revision) => circuits.verifyOriginal({ actorUid: roles.verifier, id, revision });
  async function verify(key) {
    const revision = key === "document" ? documentVersion : 1;
    const result = await verifyOriginal(originals[key].id, revision);
    if (key === "document" && revision !== documentVersion) return refuse("original_changed");
    if (result.ok) verified.add(key);
    return result;
  }

  const initial = db.batch();
  for (const key of initialPieces) deposit(initial, originals[key]);
  for (const [actor, actions] of [
    [roles.secretary, ["prepareMinutes"]],
    [roles.verifier, ["verifyOriginal", "qualifyMinutes"]],
    [roles.executor, ["recordDecisionExecution"]]
  ]) {
    write(initial, "governanceRecipeRights", actor, { authority, actions, active: true });
  }
  await initial.commit();

  const correspondence = await createCorrespondenceRecipe({
    db, namespace: prefix, authority, meetingId, document: originals.document, actors: roles,
    circuits, bytesByVersion, serverTimestamp,
    onReplacement(version) {
      if (version <= documentVersion) return;
      documentVersion = version;
      verified.delete("document");
    },
    onVerification(version) {
      if (version === documentVersion) verified.add("document");
    }
  });

  const mandates = createStagingMandateRegister({
    app, getFirestore, namespace: prefix, authority, meetingId, dossierId: name("pv"),
    currentDate: () => currentDate, serverTimestamp,
    holders: {
      president: { uid: roles.president, role: "presidence", label: "Présidence fictive" },
      secretary: { uid: roles.secretary, role: "secretariat_general", label: "Secrétariat fictif" },
      issuer: { uid: name("delegant"), role: "delegant", label: "Délégant fictif" }
    },
    acts: Object.fromEntries(["president", "secretary", "delegation", "issuer"].map(key => [key, originals[key].id])),
    scopes: [signAction, "meeting.notice.issue"],
    limits: { startsOn: "2026-01-01", endsOn: "2026-12-31", delegatedScope: signAction }
  });

  const minutesObsolete = () => Boolean(minutes && minutes.documents[0].revision !== documentVersion);

  function state() {
    return {
      subject,
      meeting: { date: actDate, present: present.length, proxies: represented.length, votes },
      pieces: initialPieces.map(key => ({ label: originals[key].label, verified: verified.has(key) })),
      minutesRevision: minutes?.revision ?? null,
      minutesObsolete: minutesObsolete(),
      qualified, adopted, authorized, executed
    };
  }

  const stages = {
    async pieces() {
      for (const key of initialPieces) {
        const result = await verify(key);
        if (!result.ok) return result;
      }
      return { ok: true };
    },
    async minutes() {
      if (minutes && !minutesObsolete()) return { ok: true, replayed: true };
      const draft = {
        id: name("pv"), meetingId, authority, authorUid: roles.secretary, actDate,
        noticeId: originals.notice.id, quorumProofId: originals.quorum.id,
        present, represented, agenda: [{ id: name("ordre"), subject }],
        decisions: [{ id: decisionId, itemId: name("ordre"), voteProofId: originals.vote.id, responsibleUid: roles.executor, votes }],
        documents: [{ id: originals.document.id, revision: documentVersion }]
      };
      const result = await circuits.prepareMinutes({
        actorUid: roles.secretary, draft, expectedRevision: minutes?.revision ?? 0
      });
      if (result.ok) {
        minutes = result.record;
        qualified = false;
        adopted = false;
        authorized = false;
        executed = false;
      }
      return result;
    },
    async signatures() {
      if (!minutes) return refuse("minutes_required");
      if (minutesObsolete()) return refuse("minutes_changed");
      const batch = db.batch();
      const signatureIds = [];
      const signatureData = [
        ["president", "presidence", makeOriginal("signaturePresident", minutes.revision)],
        ["secretary", "secretariat_general", makeOriginal("signatureSecretary", minutes.revision)]
      ];
      if (!signingFixturesReady) {
        write(batch, "governanceMeetingPolicies", authority, {
          status: "effective", adoptionActId: originals.policy.id, adoptionActRevision: 1, adoptionActDigest: originals.policy.digest,
          effectiveFrom: "2026-01-01", approvalBody: null, signatures: ["presidence", "secretariat_general"], budget: false,
          independentControl: false, technicalReview: false, action: signAction
        });
        for (const [actor, role] of signatureData) {
          const mandateId = name("pouvoir-" + actor);
          const start = "2026-01-01";
          const end = "2026-12-31";
          const mandate = {
            holderUid: roles[actor], function: role, authorityActId: originals[actor].id, authorityActRevision: 1,
            authorityActDigest: originals[actor].digest, startsOn: start, endsOn: end, scopes: [signAction],
            authorities: [authority], exclusions: [], recused: false, verificationStatus: "verified"
          };
          if (actor === "president") mandate.delegation = {
            actId: originals.delegation.id, actRevision: 1, actDigest: originals.delegation.digest,
            issuerAuthorityActId: originals.issuer.id, issuerAuthorityActRevision: 1, issuerAuthorityActDigest: originals.issuer.digest,
            issuerUid: name("delegant"), scopes: [signAction], startsOn: start, endsOn: end
          };
          write(batch, "governanceMandates", mandateId, mandate);
        }
      }
      if (signaturesDeposited !== minutes.revision) {
        for (const [actor, role, piece] of signatureData) {
          const mandateId = name("pouvoir-" + actor);
          deposit(batch, piece);
          write(batch, "governanceMeetingSignatures", piece.id, {
            proofId: piece.id, originalId: piece.id, originalRevision: 1, originalDigest: piece.digest,
            kind: "signature", function: role, actorUid: roles[actor], mandateId, dossierId: minutes.id,
            revision: minutes.revision, evidenceDigest: minutes.evidenceDigest, recordedOn: actDate
          });
        }
        await batch.commit();
        signingFixturesReady = true;
        signaturesDeposited = minutes.revision;
      }
      for (const [, , piece] of signatureData) {
        const result = await verifyOriginal(piece.id, 1);
        if (!result.ok) return result;
        signatureIds.push(piece.id);
      }
      const result = await circuits.qualifyMinutes({
        actorUid: roles.verifier, id: minutes.id, revision: minutes.revision, signatureIds
      });
      qualified = result.ok;
      return result;
    },
    async adoption() {
      if (minutesObsolete()) return refuse("minutes_changed");
      if (!qualified) return refuse("signature_required");
      if (adopted) return { ok: true, replayed: true };
      const adoption = makeOriginal("adoption", minutes.revision);
      if (adoptionDeposited !== minutes.revision) {
        const batch = db.batch();
        deposit(batch, adoption);
        await batch.commit();
        adoptionDeposited = minutes.revision;
      }
      const checked = await verifyOriginal(adoption.id, 1);
      if (!checked.ok) return checked;
      const suffix = decisionId + "_" + minutes.revision;
      const result = await db.runTransaction(async transaction => {
        const read = path => transaction.get(db.doc(path)).then(snapshot => snapshot.data());
        const existing = await readDecisionAdoptionRecord(read, decisionId, minutes.revision);
        const record = {
          id: decisionId, authority, meetingId, minutesId: minutes.id, minutesRevision: minutes.revision,
          minutesDigest: minutes.evidenceDigest, responsibleUid: roles.executor,
          adoptionId: adoption.id, adoptionRevision: 1, adoptionDigest: adoption.digest
        };
        if (!await decisionAdoptionIsCurrent(read, record)) return refuse("original_unverified");
        if (!await decisionMinutesAreCurrent(read, record)) return refuse("minutes_changed");
        if (existing && Object.keys(record).some(key => existing[key] !== record[key])) return refuse("adoption_conflict");
        if (!existing) write(transaction, "governanceDecisionAdoptions", suffix, record);
        return { ok: true, replayed: Boolean(existing) };
      });
      adopted = result.ok;
      return result;
    },
    async authorization() {
      if (minutesObsolete()) return refuse("minutes_changed");
      if (!qualified) return refuse("signature_required");
      if (!adopted) return refuse("adoption_required");
      if (authorized) return { ok: true, replayed: true };
      const authorization = makeOriginal("authorization", minutes.revision);
      if (authorizationDeposited !== minutes.revision) {
        const batch = db.batch();
        deposit(batch, authorization);
        deposit(batch, makeOriginal("execution", minutes.revision));
        await batch.commit();
        authorizationDeposited = minutes.revision;
      }
      const checked = await verifyOriginal(authorization.id, 1);
      if (!checked.ok) return checked;
      const suffix = decisionId + "_" + minutes.revision;
      const result = await db.runTransaction(async transaction => {
        const read = path => transaction.get(db.doc(path)).then(snapshot => snapshot.data());
        const adoption = await readDecisionAdoptionRecord(read, decisionId, minutes.revision);
        const active = await read("governanceDecisionAuthorizations/" + suffix);
        if (!adoption || !await decisionAdoptionIsCurrent(read, adoption)) return refuse("adoption_required");
        if (!await decisionMinutesAreCurrent(read, adoption)) return refuse("minutes_changed");
        const record = { ...adoption, revision: minutes.revision, status: "executable",
          authorizationId: authorization.id, authorizationRevision: 1, authorizationDigest: authorization.digest,
          effectiveOn: currentDate, expiresOn: "2026-12-20" };
        if (!await decisionAuthorizationEvidenceIsCurrent(read, record, adoption)) return refuse("original_unverified");
        if (active && Object.keys(record).some(key => active[key] !== record[key])) return refuse("authorization_conflict");
        if (!active) {
          transaction.set(db.doc("governanceDecisionHeads/" + decisionId), { revision: minutes.revision });
          write(transaction, "governanceDecisionAuthorizations", suffix, record);
        }
        return { ok: true, replayed: Boolean(active) };
      });
      authorized = result.ok;
      return result;
    },
    async execution() {
      if (!authorized) return refuse("decision_not_executable");
      const execution = makeOriginal("execution", minutes.revision);
      const checked = await verifyOriginal(execution.id, 1);
      if (!checked.ok) return checked;
      const result = await circuits.recordDecisionExecution({
        actorUid: roles.executor, decisionId, revision: minutes.revision,
        proof: { id: execution.id, revision: 1, digest: execution.digest }
      });
      executed = result.ok;
      return result;
    }
  };
  return {
    state,
    mandates,
    correspondence,
    async dispatch(step) {
      const result = Object.hasOwn(stages, step) ? await stages[step]() : refuse("unknown_step");
      return { ok: result.ok, ...(result.ok ? {} : { reason: result.reason }), state: state() };
    }
  };
}
