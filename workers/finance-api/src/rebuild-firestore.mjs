import { createFinanceLedgerReader } from "./register-ledger.mjs";
import { recalculateFinanceControl } from "./register-balances.mjs";
import { validFinanceDate } from "./register-validation.mjs";
import { inspectMonetaryProjection } from "./monetary-projections.mjs";

const validId = value => typeof value === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(value);
const failure = reason => ({ ok: false, reason });

function compareProjection(control, projection) {
  const differences = Object.entries(projection)
    .filter(([key, value]) => key !== "totals" && control[key] !== value)
    .map(([key]) => key);
  for (const [key, value] of Object.entries(projection.totals ?? {})) {
    if (control.totals?.[key] !== value) differences.push("totals." + key);
  }
  return differences;
}

// Cet outil de recette produit un rapport. Il ne rend jamais un contrôle apte à clôturer.
export function createFinanceRebuild({ app, getFirestore, authorizeRebuild, serverTimestamp }) {
  if (app?.options?.projectId !== "wat-connect-staging" ||
      !/^(127\.0\.0\.1|localhost|\[::1\]):\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST ?? "")) {
    throw new Error("Reconstruction Finance réservée à l’émulateur local.");
  }
  if (typeof authorizeRebuild !== "function" || typeof serverTimestamp !== "function") {
    throw new TypeError("Politique et horodatage de reconstruction requis.");
  }
  const db = getFirestore(app);
  return async ({ actorUid, kind, id, expectedRevision, asOfDate }) => {
    if (!validId(actorUid) || !["account", "period"].includes(kind) ||
        !(kind === "account" ? validId(id) : typeof id === "string" && /^\d{4}$/.test(id)) ||
        !Number.isSafeInteger(expectedRevision) || expectedRevision < 0 || !validFinanceDate(asOfDate)) {
      return failure("invalid_rebuild");
    }
    return db.runTransaction(async transaction => {
      const ledger = createFinanceLedgerReader(db, transaction);
      const { readDocument, readLedger } = ledger;
      if (await authorizeRebuild({ actorUid, kind, id, readDocument }) !== true) return failure("permission_denied");
      const control = await readDocument("financeClosureControls/" + kind + "_" + id);
      if (!control || control.kind !== kind || control.id !== id || control.status !== "open") return failure("unverified_control");
      if (control.revision !== expectedRevision) return failure("revision_changed");
      const projection = await recalculateFinanceControl({
        kind, id, asOfDate, readDocument, countLedger: ledger.countLedger,
        readLedger: async (...query) => {
          const rows = await readLedger(...query);
          return rows && [...rows.values()];
        }
      });
      if (ledger.capacityExceeded) return failure("register_capacity");
      if (!projection) return failure("unverified_control");
      const differences = compareProjection(control, projection);
      const baseline = await readDocument("financeMonetaryProjections/" + kind + "_" + id);
      const monetary = inspectMonetaryProjection({ baseline, kind, id, asOfDate, revision: expectedRevision, projection });
      const report = { kind, id, revision: expectedRevision, asOfDate, differences, projection, monetary };
      const reportRef = db.collection("financeRegisterRebuilds").doc();
      transaction.create(reportRef, { ...report, actorUid, recordedAt: serverTimestamp() });
      return { ok: true, reportId: reportRef.id, ...report };
    });
  };
}
