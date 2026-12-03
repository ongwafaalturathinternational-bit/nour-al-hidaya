import { amountBetween, validFinanceDate } from "./register-validation.mjs";

const active = rows => rows.filter(row => row.status === "validee");
const pending = rows => rows.filter(row => row.status === "soumise").length;
const sum = rows => rows.reduce((total, row) => total + row.amount, 0);
const postedMovement = row => validFinanceDate(row.date) && amountBetween(row.amount, 1);
const statusesValid = rows => rows.every(row => ["soumise", "validee", "rejetee"].includes(row.status));

export async function calculateFinanceAccount({ readLedger, id, account, asOfDate }) {
  if (!account || !validFinanceDate(account.openingDate) || !amountBetween(account.openingBalance) || !validFinanceDate(asOfDate)) return null;
  const rows = await Promise.all([
    readLedger("financeTransactions", "accountId", "==", id),
    readLedger("financeTransfers", "sourceAccountId", "==", id),
    readLedger("financeTransfers", "destinationAccountId", "==", id),
    readLedger("financeReconciliations", "accountId", "==", id)
  ]);
  if (rows.some(group => !group || !statusesValid(group))) return null;
  const [entries, out, incoming, reconciliations] = rows;
  const movements = active(entries);
  const incomingValidated = active(incoming);
  const outValidated = active(out);
  if (![...movements, ...incomingValidated, ...outValidated].every(postedMovement) ||
      !movements.every(row => ["recette", "depense"].includes(row.type) && row.paymentMethod !== "nature")) return null;
  const included = row => row.date <= asOfDate;
  const opening = account.openingDate <= asOfDate ? account.openingBalance : 0;
  const credits = movements.filter(row => included(row) && row.type === "recette").concat(incomingValidated.filter(included));
  const debits = movements.filter(row => included(row) && row.type === "depense").concat(outValidated.filter(included));
  const totalCredits = opening + sum(credits);
  const totalDebits = sum(debits);
  if (![totalCredits, totalDebits].every(Number.isSafeInteger)) return null;
  return {
    asOfDate,
    balance: totalCredits - totalDebits,
    futureCount: [...movements, ...incomingValidated, ...outValidated].filter(row => !included(row)).length,
    pendingCount: pending(entries) + pending(incoming) + pending(out) + pending(reconciliations)
  };
}

async function calculatePeriod(readLedger, countLedger, year) {
  const [entries, transfers, reconciliations, budgetCount, accountCount] = await Promise.all([
    readLedger("financeTransactions", "fiscalYear", "==", year),
    readLedger("financeTransfers", "fiscalYear", "==", year),
    readLedger("financeReconciliations", "fiscalYear", "==", year),
    countLedger("financeBudgets", "year", "==", Number(year)),
    countLedger("financeAccounts", "openingDate", "<=", year + "-12-31")
  ]);
  if ([entries, transfers, reconciliations].some(group => !group || !statusesValid(group)) ||
      accountCount === null || budgetCount === null) return null;
  const movements = active(entries);
  if (!movements.every(row => postedMovement(row) && row.date.slice(0, 4) === year &&
      ["recette", "depense"].includes(row.type) && !(row.type === "depense" && row.paymentMethod === "nature"))) return null;
  const receiptsCash = sum(movements.filter(row => row.type === "recette" && row.paymentMethod !== "nature"));
  const receiptsInKind = sum(movements.filter(row => row.type === "recette" && row.paymentMethod === "nature"));
  const expenses = sum(movements.filter(row => row.type === "depense"));
  if (![receiptsCash, receiptsInKind, expenses].every(Number.isSafeInteger)) return null;
  return {
    pendingCount: pending(entries) + pending(transfers) + pending(reconciliations),
    totals: {
      receiptsCash, receiptsInKind, expenses,
      validatedTransactionCount: movements.length,
      transferCount: active(transfers).length,
      reconciliationCount: active(reconciliations).length,
      accountCount,
      budgetCount
    }
  };
}

export async function recalculateFinanceControl({ kind, id, readDocument, readLedger, countLedger, asOfDate }) {
  if (kind === "period") return calculatePeriod(readLedger, countLedger, id);
  const account = await readDocument("financeAccounts/" + id);
  return calculateFinanceAccount({ readLedger, id, account, asOfDate });
}

export function compareFinanceControl(control, projection) {
  const differences = Object.entries(projection)
    .filter(([key, value]) => key !== "totals" && control[key] !== value)
    .map(([key]) => key);
  for (const [key, value] of Object.entries(projection.totals ?? {})) {
    if (control.totals?.[key] !== value) differences.push("totals." + key);
  }
  return differences;
}
