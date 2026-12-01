const format = 1;
const periodFields = ["receiptsCash", "receiptsInKind", "expenses"];

function valuesFromProjection(kind, projection) {
  if (kind === "account") return { balance: projection.balance };
  return Object.fromEntries(periodFields.map(field => [field, projection.totals?.[field]]));
}

function contribution({ kind, id, asOfDate }, collection, entry) {
  if (!entry) return null;
  if (kind === "period") {
    if (collection !== "financeTransactions" || entry.status !== "validee" || entry.fiscalYear !== id) return null;
    if (entry.type === "depense") return ["expenses", entry.amount];
    return [entry.paymentMethod === "nature" ? "receiptsInKind" : "receiptsCash", entry.amount];
  }
  if (collection === "financeAccounts") return entry.openingDate <= asOfDate ? ["balance", entry.openingBalance] : null;
  if (entry.status !== "validee" || entry.date > asOfDate) return null;
  if (collection === "financeTransactions" && entry.accountId === id) {
    return ["balance", entry.type === "depense" ? -entry.amount : entry.amount];
  }
  if (collection === "financeTransfers") {
    const direction = Number(entry.destinationAccountId === id) - Number(entry.sourceAccountId === id);
    if (direction) return ["balance", direction * entry.amount];
  }
  return null;
}

function available(baseline, { kind, id, asOfDate, revision }) {
  return baseline?.format === format && baseline.kind === kind && baseline.id === id &&
    baseline.revision === revision && baseline.asOfDate === (kind === "account" ? asOfDate : null);
}

export function inspectMonetaryProjection({ baseline, kind, id, asOfDate, revision, projection }) {
  if (!baseline) return { state: "missing", differences: [] };
  if (!available(baseline, { kind, id, asOfDate, revision })) return { state: "stale", differences: [] };
  const values = valuesFromProjection(kind, projection);
  const differences = Object.keys(values).filter(field => baseline.values?.[field] !== values[field]);
  return { state: differences.length ? "diverged" : "matches", differences };
}

// Le résultat incrémental doit correspondre au recalcul indépendant avant toute écriture.
export function prepareMonetaryProjection({ kind, id, asOfDate, previousRevision, revision, baseline, projection, writes }) {
  const canonical = valuesFromProjection(kind, projection);
  if (!Object.values(canonical).every(Number.isSafeInteger)) return null;
  const context = { kind, id, asOfDate };
  let mode = baseline ? "reconstructed" : "initialized";
  if (available(baseline, { ...context, revision: previousRevision })) {
    const fields = Object.keys(canonical);
    if (!fields.every(field => Number.isSafeInteger(baseline.values?.[field]))) return null;
    const next = Object.fromEntries(fields.map(field => [field, BigInt(baseline.values[field])]));
    for (const write of writes) {
      if (write.collection === "financeAccounts" && write.id !== id) continue;
      for (const [entry, sign] of [[write.previous, -1n], [write.next, 1n]]) {
        const change = contribution(context, write.collection, entry);
        if (!change) continue;
        const [field, amount] = change;
        if (!Number.isSafeInteger(amount)) return null;
        next[field] += sign * BigInt(amount);
      }
    }
    if (!fields.every(field => next[field] === BigInt(canonical[field]))) return null;
    mode = "incremental";
  }
  return { format, kind, id, revision, asOfDate: kind === "account" ? asOfDate : null, mode, values: canonical };
}
