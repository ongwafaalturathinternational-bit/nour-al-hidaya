const amountFields = ["receiptsCash", "receiptsInKind", "expenses"];
const countFields = [
  "validatedTransactionCount", "transferCount", "reconciliationCount", "accountCount", "budgetCount"
];
const nonNegative = value => Number.isSafeInteger(value) && value >= 0;

// Ce contrôle utilise un état relu dans la transaction de clôture.
// L’autorisation, la coordination des écritures et la persistance relèvent du service appelant.
export function evaluateFinanceClosure({ command, control, businessDate }) {
  if (!["account", "period"].includes(command?.kind) ||
      typeof command.id !== "string" || !command.id.trim() ||
      !nonNegative(command.expectedRevision)) {
    return { ok: false, reason: "invalid_command" };
  }
  if (!control || control.kind !== command.kind || control.id !== command.id ||
      control.reconciled !== true || !nonNegative(control.revision) ||
      !nonNegative(control.pendingCount)) {
    return { ok: false, reason: "unverified_control" };
  }
  if (control.status !== "open") return { ok: false, reason: "not_open" };
  if (control.revision !== command.expectedRevision) return { ok: false, reason: "revision_changed" };
  if (control.pendingCount > 0) return { ok: false, reason: "pending_entries" };

  if (typeof businessDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(businessDate)) {
    return { ok: false, reason: "invalid_business_date" };
  }
  const parsedDate = new Date(businessDate + "T00:00:00Z");
  if (!Number.isFinite(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== businessDate) {
    return { ok: false, reason: "invalid_business_date" };
  }

  if (command.kind === "account") {
    if (control.asOfDate !== businessDate ||
        !Number.isSafeInteger(control.balance) || !nonNegative(control.futureCount)) {
      return { ok: false, reason: "unverified_control" };
    }
    if (control.balance !== 0) return { ok: false, reason: "nonzero_balance" };
    if (control.futureCount > 0) return { ok: false, reason: "future_entries" };
    return { ok: true, snapshot: { balance: 0, asOfDate: businessDate } };
  }

  if (!/^\d{4}$/.test(command.id) || command.id >= businessDate.slice(0, 4)) {
    return { ok: false, reason: "period_not_ended" };
  }
  const { totals } = control;
  if (!totals || ![...amountFields, ...countFields].every(field => nonNegative(totals[field]))) {
    return { ok: false, reason: "unverified_control" };
  }
  const snapshot = Object.fromEntries([...amountFields, ...countFields].map(field => [field, totals[field]]));
  snapshot.netCash = snapshot.receiptsCash - snapshot.expenses;
  return { ok: true, snapshot };
}
