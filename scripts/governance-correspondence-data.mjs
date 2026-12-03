import { createHash } from "node:crypto";
import { readVerifiedGovernanceOriginal } from "../workers/governance-api/src/meeting-firestore.mjs";

const refuse = reason => ({ ok: false, reason });
const actions = {
  assign: { profile: "secretary", from: "received", to: "assigned" },
  verify: { profile: "verifier", from: "assigned", to: "qualified" },
  return: { profile: "verifier", from: "assigned", to: "returned" },
  archive: { profile: "secretary", from: "qualified", to: "archived" },
  replace: { profile: "secretary", to: "received" }
};

export async function createCorrespondenceRecipe({
  db, namespace, authority, meetingId, document, actors, circuits, bytesByVersion, serverTimestamp, onReplacement, onVerification
}) {
  const root = "governanceCorrespondenceRecipes/" + namespace;
  const ref = db.doc(root);
  const histories = db.collection(root + "/historique");
  await ref.create({
    version: 1, revision: 1, status: "received", classification: "interne", series: "COURRIER-RECETTE",
    reference: "C-001", assigned: false
  });

  const visible = profile => profile === "secretary" || profile === "verifier";
  const read = (tx, path) => tx.get(db.doc(path)).then(snapshot => snapshot.exists ? snapshot.data() : null);
  const verified = (tx, revision) => readVerifiedGovernanceOriginal(path => read(tx, path), document.id,
    { kind: "document", authority, meetingId, revision });
  function matchesStoredOriginal(original) {
    if (!original) return false;
    const bytes = bytesByVersion.get(original.id + "_" + original.revision);
    return bytes instanceof Uint8Array && createHash("sha256").update(bytes).digest("hex") === original.digest;
  }
  const summarize = (record, originalChecked) => ({
    version: record.version, revision: record.revision, status: record.status, classification: record.classification,
    series: record.series, reference: record.reference, assigned: record.assigned, originalChecked
  });

  return {
    async list(profile) {
      if (!visible(profile)) return refuse("permission_denied");
      return db.runTransaction(async tx => {
        const record = await read(tx, root);
        if (profile === "verifier" && !record.assigned) return { ok: true, dossier: null, versions: [] };
        const original = await verified(tx, record.version);
        const history = await tx.get(histories);
        const versions = history.docs.map(row => row.data()).filter(row => row.operation === "replace")
          .map(row => ({ version: row.fromVersion, status: row.fromStatus, classification: row.fromClassification }))
          .sort((a, b) => b.version - a.version);
        return { ok: true, dossier: summarize(record, matchesStoredOriginal(original)), versions };
      }, { readOnly: true });
    },
    async change(profile, command) {
      const operation = command?.operation;
      const policy = Object.hasOwn(actions, operation) ? actions[operation] : null;
      if (policy?.profile !== profile || !visible(profile)) return refuse("permission_denied");
      if (!Number.isSafeInteger(command.revision) || command.revision < 1) return refuse("invalid_request");
      let bytes;
      let digest;
      if (operation === "replace") {
        if (!["interne", "restreint"].includes(command.classification) || typeof command.content !== "string" ||
            !command.content.trim() || Buffer.byteLength(command.content, "utf8") > 1024) return refuse("invalid_request");
        bytes = Buffer.from(command.content, "utf8");
        digest = createHash("sha256").update(bytes).digest("hex");
      }

      if (operation === "verify") {
        const record = (await ref.get()).data();
        if (!record.assigned) return refuse("permission_denied");
        if (record.revision !== command.revision) return refuse("revision_conflict");
        if (record.status !== policy.from) return refuse("invalid_transition");
        const result = await circuits.verifyOriginal({ actorUid: actors.verifier, id: document.id, revision: record.version });
        if (!result.ok) return result;
      }
      const result = await db.runTransaction(async tx => {
        const previous = await read(tx, root);
        if (previous.revision !== command.revision || previous.revision === Number.MAX_SAFE_INTEGER) return refuse("revision_conflict");
        if (operation !== "replace" && previous.status !== policy.from) return refuse("invalid_transition");
        const original = operation === "replace" ? null : await verified(tx, previous.version);
        const checked = matchesStoredOriginal(original);
        if (["verify", "archive"].includes(operation) && !checked) return refuse("original_changed");
        const next = { ...previous, revision: previous.revision + 1, status: policy.to };
        if (operation === "assign") next.assigned = true;
        if (operation === "replace") {
          next.version += 1;
          next.classification = command.classification;
          next.assigned = false;
          tx.set(db.doc("governanceOriginalHeads/" + document.id), { revision: next.version });
          tx.create(db.doc("governanceOriginalVersions/" + document.id + "_" + next.version), {
            id: document.id, kind: "document", digest, authority, meetingId, revision: next.version, submittedBy: actors.secretary
          });
        }
        tx.set(ref, next);
        tx.create(histories.doc(String(next.revision)), {
          operation, profile, fromVersion: previous.version, fromStatus: previous.status,
          fromClassification: previous.classification, version: next.version, recordedAt: serverTimestamp(),
          ...(operation === "archive" && { original })
        });
        return { ok: true, dossier: summarize(next, checked) };
      });
      if (result.ok && bytes) {
        bytesByVersion.set(document.id + "_" + result.dossier.version, bytes);
        onReplacement(result.dossier.version);
      }
      if (result.ok && operation === "verify") onVerification(result.dossier.version);
      return result;
    }
  };
}
