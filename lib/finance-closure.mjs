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

// L’adaptateur doit lire les droits, le reçu et l’état de contrôle dans la même transaction.
// createClosure enregistre ensemble l'état clos, l'instantané, le reçu et l'audit.
export async function executeFinanceClosure({ command, actorUid, businessDate, runTransaction }) {
  if (typeof actorUid !== "string" || !actorUid.trim() ||
      !["account", "period"].includes(command?.kind) ||
      typeof command.id !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(command.id) ||
      typeof command.operationId !== "string" || !/^[A-Za-z0-9_-]{16,128}$/.test(command.operationId) ||
      !nonNegative(command.expectedRevision)) {
    return { ok: false, reason: "invalid_command" };
  }
  const { kind, id, operationId, expectedRevision } = command;
  const request = { kind, id, operationId, expectedRevision, actorUid };
  return runTransaction(async transaction => {
    if (await transaction.canClose(request) !== true) {
      return { ok: false, reason: "permission_denied" };
    }
    const receipt = await transaction.readReceipt(operationId);
    if (receipt !== null) {
      if (!receipt || !Object.keys(request).every(key => receipt[key] === request[key])) {
        return { ok: false, reason: "operation_conflict" };
      }
      return { ok: true, receipt };
    }
    const control = await transaction.readControl({ kind, id });
    const decision = evaluateFinanceClosure({ command: request, control, businessDate });
    if (!decision.ok) return decision;
    if (typeof transaction.verifyRegister !== "function") return { ok: false, reason: "unverified_control" };
    const registerCheck = await transaction.verifyRegister(request, control);
    if (registerCheck?.ok !== true) return { ok: false, reason: registerCheck?.reason ?? "unverified_control" };
    const completed = { ...request, snapshot: decision.snapshot };
    await transaction.createClosure(completed);
    return { ok: true, receipt: completed };
  });
}
