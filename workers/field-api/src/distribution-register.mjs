import { isRegistrationOperationId, registrationOperation } from "../../learning-api/src/registration-idempotency.js";

const id = value => typeof value === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(value);
const count = value => Number.isSafeInteger(value) && value >= 0;
const refuse = reason => ({ ok: false, reason });

// Le UID et l’autorisation proviennent du serveur de recette. Aucune route distante n’est ouverte.
export function createStagingDistributionRegister({ app, getFirestore, authorize, serverTimestamp, receiptKey }) {
  if (app?.options?.projectId !== "wat-connect-staging" ||
      !/^(127\.0\.0\.1|localhost|\[::1\]):\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST ?? "")) {
    throw new Error("Distribution réservée à l’émulateur local staging.");
  }
  if (typeof authorize !== "function" || typeof serverTimestamp !== "function" || !receiptKey) {
    throw new TypeError("Les dépendances de recette et la clé de reçu sont requises.");
  }
  const db = getFirestore(app);
  return async ({ actorUid, lotId, units, trackingRef, expectedRevision, operationId }) => {
    if (![actorUid, lotId, trackingRef].every(id) || !isRegistrationOperationId(operationId) ||
        !count(units) || units === 0 || !count(expectedRevision)) return refuse("invalid_distribution");
    const identity = await registrationOperation({
      namespace: "field-distribution:" + actorUid, operationId, key: receiptKey, payload: { lotId, units, trackingRef }
    });
    return db.runTransaction(async transaction => {
      const read = path => transaction.get(db.doc(path)).then(snapshot => snapshot.exists ? snapshot.data() : null);
      const lotPath = "fieldStockLots/" + lotId;
      const lot = await read(lotPath);
      if (!id(lot?.projectId) || await authorize({ actorUid, projectId: lot.projectId, lotId, trackingRef, read }) !== true) {
        return refuse("permission_denied");
      }
      const receiptPath = "fieldDistributionReceipts/" + identity.receiptId;
      const previous = await read(receiptPath);
      if (previous) {
        if (previous.fingerprint !== identity.fingerprint) return refuse("operation_conflict");
        if (previous.lotId !== lotId || previous.units !== units || !count(previous.remaining) || !count(previous.revision)) {
          return refuse("invalid_receipt");
        }
        return { ok: true, receiptReference: identity.receiptId, units, remaining: previous.remaining,
          revision: previous.revision, replayed: true };
      }
      if (lot.status !== "open" || !count(lot.received) || !count(lot.remaining) || lot.remaining > lot.received ||
          !count(lot.revision) || lot.revision >= Number.MAX_SAFE_INTEGER) return refuse("stock_unavailable");
      if (lot.revision !== expectedRevision) return refuse("revision_conflict");
      if (units > lot.remaining) return refuse("stock_insufficient");
      const remaining = lot.remaining - units;
      const revision = lot.revision + 1;
      const at = serverTimestamp();
      transaction.update(db.doc(lotPath), { remaining, revision, updatedAt: at });
      transaction.create(db.doc(receiptPath), { fingerprint: identity.fingerprint, lotId, units, remaining, revision, at });
      transaction.create(db.doc("fieldStockMovements/" + identity.receiptId), {
        type: "distribution", projectId: lot.projectId, lotId, units, remaining, revision, actorUid, at
      });
      return { ok: true, receiptReference: identity.receiptId, units, remaining, revision, replayed: false };
    });
  };
}
