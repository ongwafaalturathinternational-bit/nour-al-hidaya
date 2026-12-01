export function isFinanceApprovalRef(value) {
  return value && typeof value === "object" && Object.keys(value).length === 3 &&
    typeof value.dossierId === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(value.dossierId) &&
    Number.isSafeInteger(value.revision) && value.revision >= 0 &&
    typeof value.evidenceDigest === "string" && /^[a-f0-9]{64}$/.test(value.evidenceDigest);
}

export async function hashInstitutionalCommand({ collection, action, id, payload, expectedVersion }) {
  const fields = Object.keys(payload).sort().map(key => [key, payload[key]]);
  const version = expectedVersion ? [expectedVersion.seconds, expectedVersion.nanoseconds] : null;
  const bytes = new TextEncoder().encode(JSON.stringify(["finance-mutation-v1", collection, action, id, fields, version]));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), value => value.toString(16).padStart(2, "0")).join("");
}

// Le fournisseur reçoit seulement les références et l’empreinte, et non les champs du formulaire.
export async function bindFinanceApproval(command, lookup) {
  if (typeof lookup !== "function") return null;
  const mutationDigest = await hashInstitutionalCommand(command);
  const dossier = await lookup({ collection: command.collection, action: command.action, id: command.id, mutationDigest });
  if (!dossier || dossier.mutationDigest !== mutationDigest) return null;
  const { dossierId, revision, evidenceDigest } = dossier;
  const approval = { dossierId, revision, evidenceDigest };
  return isFinanceApprovalRef(approval) ? { ...command, approval } : null;
}
