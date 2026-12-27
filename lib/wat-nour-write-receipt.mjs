const operationPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const recordPattern = /^[A-Za-z0-9_-]{1,128}$/;

function stableData(value) {
  if (Array.isArray(value)) return value.map(stableData);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, stableData(value[key])]));
  }
  return value;
}

export async function writeNourWithReceipt({
  db, uid, collection, recordId, operationId, data, serverTimestamp, isCurrent
}) {
  if (!["progress", "learning"].includes(collection) || !recordPattern.test(recordId) ||
      !operationPattern.test(operationId)) throw new Error("Identifiant de synchronisation Nour invalide.");
  const payload = stableData(data);
  const bytes = new TextEncoder().encode(JSON.stringify([collection, recordId, operationId, payload]));
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  const fingerprint = Array.from(digest, byte => byte.toString(16).padStart(2, "0")).join("");
  const owner = db.collection("users").doc(uid);
  const target = owner.collection(collection).doc(recordId);
  const receipt = owner.collection("nourWriteReceipts").doc(operationId);
  return db.runTransaction(async transaction => {
    if (!isCurrent()) throw new Error("Session Nour modifiée.");
    const saved = await transaction.get(receipt);
    if (!isCurrent()) throw new Error("Session Nour modifiée.");
    if (saved.exists) {
      const previous = saved.data();
      if (previous.collection !== collection || previous.recordId !== recordId || previous.fingerprint !== fingerprint) {
        throw new Error("Le reçu Nour correspond à une autre saisie.");
      }
      const current = await transaction.get(target);
      if (!isCurrent()) throw new Error("Session Nour modifiée.");
      return { replayed: true, current: current.exists ? current.data() : null };
    }
    transaction.set(target, { ...payload, updatedAt: serverTimestamp() });
    transaction.set(receipt, { collection, recordId, fingerprint, createdAt: serverTimestamp() });
    return { replayed: false };
  });
}
