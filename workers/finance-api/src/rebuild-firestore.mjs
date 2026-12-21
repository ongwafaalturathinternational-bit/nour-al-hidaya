import { createFinanceLedgerReader } from "./register-ledger.mjs";
import { compareFinanceControl, recalculateFinanceControl } from "./register-balances.mjs";
import { validFinanceDate } from "./register-validation.mjs";
import { inspectMonetaryProjection } from "./monetary-projections.mjs";

const validId = value => typeof value === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(value);
const failure = reason => ({ ok: false, reason });

function compareValue(expected, observed, reason) {
  if (reason) return { expected, observed: null, difference: null, reason };
  if (!Number.isSafeInteger(observed)) return { expected, observed: null, difference: null, reason: "value_unavailable" };
  return { expected, observed, difference: (BigInt(observed) - BigInt(expected)).toString(),
    reason: observed === expected ? "matches" : "value_mismatch" };
}

function summarizeParity(rows, unit, source) {
  const relevant = rows.filter(row => row.unit === unit);
  if (relevant.some(row => row[source].reason === "value_mismatch")) return "diverged";
  if (relevant.length && relevant.every(row => row[source].reason === "matches")) return "matches";
  return "incomplete";
}

function describeDiscrepancies({ kind, id, asOfDate, control, baseline, projection, monetary, supportType }) {
  const values = Object.entries(projection)
    .filter(([, value]) => Number.isSafeInteger(value))
    .map(([field, expected]) => ({ field, expected, controlValue: control[field], monetaryValue: baseline?.values?.[field] }));
  for (const [field, expected] of Object.entries(projection.totals ?? {})) {
    if (Number.isSafeInteger(expected)) {
      values.push({ field: "totals." + field, expected, controlValue: control.totals?.[field], monetaryValue: baseline?.values?.[field] });
    }
  }
  const monetaryFields = new Set(kind === "account" ? ["balance"] : ["totals.receiptsCash", "totals.receiptsInKind", "totals.expenses"]);
  const controlReason = kind === "account" && control.asOfDate !== asOfDate ? "date_mismatch" : null;
  const monetaryReason = ["missing", "stale"].includes(monetary.state) ? "projection_" + monetary.state : null;
  const rows = values.map(({ field, expected, controlValue, monetaryValue }) => {
    const amount = monetaryFields.has(field);
    const count = baseline?.counts?.format === 1 ? baseline.counts.values?.[field.replace(/^totals\./, "")] : undefined;
    return {
      field, unit: amount ? "XOF" : "count",
      control: compareValue(expected, controlValue, controlReason),
      incremental: amount ? compareValue(expected, monetaryValue, monetaryReason) :
        compareValue(expected, count, monetaryReason ?? (baseline?.counts?.format === 1 ? null : "not_covered"))
    };
  });
  return {
    kind, supportId: kind === "account" ? id : null, supportType: supportType ?? null,
    period: kind === "account" ? asOfDate.slice(0, 4) : id, asOfDate, revision: control.revision,
    sources: { control: kind + "_" + id, projection: kind + "_" + id },
    review: Object.fromEntries(["control","incremental"].map(source=>[source,{
      mismatched:rows.filter(row=>row[source].reason==="value_mismatch").map(row=>row.field),
      unavailable:rows.filter(row=>row[source].difference===null).map(row=>row.field)
    }])),
    parity: Object.fromEntries(["control", "incremental"].map(source => [source, {
      amounts: summarizeParity(rows, "XOF", source),
      counts: summarizeParity(rows, "count", source)
    }])),
    rows
  };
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
      const differences = compareFinanceControl(control, projection);
      const baseline = await readDocument("financeMonetaryProjections/" + kind + "_" + id);
      const monetary = inspectMonetaryProjection({ baseline, kind, id, asOfDate, revision: expectedRevision, projection });
      const account = kind === "account" ? await readDocument("financeAccounts/" + id) : null;
      const supportType = ["caisse", "banque", "mobile_money"].includes(account?.type) ? account.type : null;
      const comparison = describeDiscrepancies({ kind, id, asOfDate, control, baseline, projection, monetary, supportType });
      const report = { kind, id, revision: expectedRevision, asOfDate, differences, projection, monetary, comparison };
      const reportRef = db.collection("financeRegisterRebuilds").doc();
      transaction.create(reportRef, { ...report, actorUid, recordedAt: serverTimestamp() });
      return { ok: true, reportId: reportRef.id, ...report };
    });
  };
}
