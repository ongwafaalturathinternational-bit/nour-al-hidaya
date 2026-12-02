const periodCounters = ["validatedTransactionCount", "transferCount", "reconciliationCount", "accountCount", "budgetCount"];
const ledgerCounters = {
  financeTransactions: "validatedTransactionCount",
  financeTransfers: "transferCount",
  financeReconciliations: "reconciliationCount"
};
const count = value => Number.isSafeInteger(value) && value >= 0;

function periodContribution(id, collection, entry) {
  if (collection === "financeBudgets") return entry.year === Number(id) ? ["budgetCount", 1] : null;
  if (collection === "financeAccounts") return entry.openingDate <= id + "-12-31" ? ["accountCount", 1] : null;
  if (!Object.hasOwn(ledgerCounters, collection) || entry.fiscalYear !== id) return null;
  if (entry.status === "soumise") return ["pendingCount", 1];
  return entry.status === "validee" ? [ledgerCounters[collection], 1] : null;
}

function accountContribution(id, asOfDate, collection, entry) {
  const matches = collection === "financeTransfers"
    ? Number(entry.sourceAccountId === id) + Number(entry.destinationAccountId === id)
    : Object.hasOwn(ledgerCounters, collection) && entry.accountId === id ? 1 : 0;
  if (!matches) return null;
  if (entry.status === "soumise") return ["pendingCount", matches];
  if (entry.status === "validee" && collection !== "financeReconciliations" && entry.date > asOfDate) {
    return ["futureCount", matches];
  }
  return null;
}

export function compareRegisterCounters({ kind, id, asOfDate, monetaryMode, baseline, projection, writes }) {
  const values = { pendingCount: projection.pendingCount };
  if (kind === "account") values.futureCount = projection.futureCount;
  else for (const field of periodCounters) values[field] = projection.totals?.[field];
  const fields = Object.keys(values);
  if (!fields.every(field => count(values[field]))) return null;
  if (monetaryMode !== "incremental" || baseline?.counts == null) {
    return { format: 1, mode: baseline ? "reconstructed" : "initialized", values };
  }
  const previous = baseline.counts;
  if (previous.format !== 1 || !fields.every(field => count(previous.values?.[field]))) return null;
  const next = Object.fromEntries(fields.map(field => [field, BigInt(previous.values[field])]));
  for (const { collection, previous: before, next: after } of writes) {
    for (const [entry, sign] of [[before, -1n], [after, 1n]]) {
      if (!entry) continue;
      const contribution = kind === "account" ? accountContribution(id, asOfDate, collection, entry)
        : periodContribution(id, collection, entry);
      if (contribution) next[contribution[0]] += sign * BigInt(contribution[1]);
    }
  }
  if (!fields.every(field => next[field] === BigInt(values[field]))) return null;
  return { format: 1, mode: "incremental", values };
}
