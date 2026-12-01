export const maxAmount = 1_000_000_000_000;
const cashTypes = ["caisse", "banque", "mobile_money"];
const payments = ["especes", "mobile_money", "virement", "cheque", "nature"];
const categories = {
  recette: ["don", "cotisation", "subvention", "collecte", "vente", "autre"],
  depense: ["fonctionnement", "education", "humanitaire", "social", "logistique", "communication", "transport", "equipement", "autre"]
};
const budgetCategories = ["fonctionnement", "education", "humanitaire", "social", "projet", "autre"];
const text = (value, min, max) => typeof value === "string" && [...value].length >= min && [...value].length <= max;
export const amountBetween = (value, min = 0) => Number.isSafeInteger(value) && value >= min && value <= maxAmount;
const ref = value => typeof value === "string" && /^[A-Za-z0-9_-]{1,100}$/.test(value);
const object = value => value && typeof value === "object" && !Array.isArray(value);
const optional = (data, key, max) => !Object.hasOwn(data, key) || text(data[key], 0, max);

export function validFinanceDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + "T00:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

const createFields = {
  financeAccounts: ["name", "type", "institution", "reference", "openingBalance", "openingDate", "openingReference"],
  financeTransactions: ["type", "category", "amount", "date", "counterparty", "paymentMethod", "reference", "description", "projectId", "evidenceRef", "accountId"],
  financeTransfers: ["sourceAccountId", "destinationAccountId", "amount", "date", "reference", "description"],
  financeReconciliations: ["accountId", "date", "statementBalance", "reference", "note"],
  financeBudgets: ["name", "year", "amount", "category", "note", "projectId"]
};

const only = (data, fields) => object(data) && fields && Object.keys(data).every(key => fields.includes(key));

async function activeAccount(readDocument, id, date) {
  if (!ref(id)) return null;
  const account = await readDocument("financeAccounts/" + id);
  return account?.status === "actif" && validFinanceDate(account.openingDate) && date >= account.openingDate &&
    text(account.name, 2, 100) ? account : null;
}

async function projectFields(readDocument, data) {
  if (!Object.hasOwn(data, "projectId")) return {};
  if (!ref(data.projectId)) return null;
  const project = await readDocument("projects/" + data.projectId);
  return text(project?.name, 0, 140) ? { projectName: project.name } : null;
}

async function validBudget(readDocument, data) {
  return text(data.name, 2, 120) && Number.isInteger(data.year) && data.year >= 2020 && data.year <= 2100 &&
    amountBetween(data.amount, 1) && budgetCategories.includes(data.category) && optional(data, "note", 500) &&
    await projectFields(readDocument, data);
}

// Les identités, dates de traitement et champs dérivés proviennent exclusivement du serveur.
export function createFinanceMutationPlanner({ serverTimestamp, accountBalance }) {
  return async ({ actorUid, action, collection, previous, payload, readDocument, readLedger }) => {
    if (action === "create") {
      if (!only(payload, createFields[collection])) return null;
      const metadata = { createdAt: serverTimestamp(), createdBy: actorUid, updatedAt: serverTimestamp(), updatedBy: actorUid };
      if (collection === "financeAccounts") {
        if (!text(payload.name, 2, 100) || !cashTypes.includes(payload.type) ||
            !optional(payload, "institution", 120) || !optional(payload, "reference", 4) ||
            !text(payload.openingReference, 0, 120) || !amountBetween(payload.openingBalance) ||
            !validFinanceDate(payload.openingDate)) return null;
        return { ...payload, currency: "XOF", status: "actif", openingFiscalYear: payload.openingDate.slice(0, 4), ...metadata };
      }
      if (collection === "financeBudgets") {
        const project = await validBudget(readDocument, payload);
        return project ? { ...payload, ...project, status: "actif", ...metadata } : null;
      }
      if (!validFinanceDate(payload.date)) return null;
      const common = { ...payload, fiscalYear: payload.date.slice(0, 4), status: "soumise", ...metadata };
      if (collection === "financeTransactions") {
        if (!Object.hasOwn(categories, payload.type) || !categories[payload.type].includes(payload.category) ||
            !amountBetween(payload.amount, 1) || !payments.includes(payload.paymentMethod) ||
            (payload.type === "depense" && payload.paymentMethod === "nature") ||
            !text(payload.counterparty, 0, 140) || !text(payload.reference, 0, 100) ||
            !text(payload.description, 3, 1200) || !optional(payload, "evidenceRef", 180)) return null;
        const project = await projectFields(readDocument, payload);
        if (!project) return null;
        if (!Object.hasOwn(payload, "accountId")) return { ...common, ...project };
        const account = await activeAccount(readDocument, payload.accountId, payload.date);
        const expectedType = payload.paymentMethod === "especes" ? "caisse"
          : payload.paymentMethod === "mobile_money" ? "mobile_money" : "banque";
        return account?.type === expectedType && payload.paymentMethod !== "nature"
          ? { ...common, ...project, accountName: account.name } : null;
      }
      if (collection === "financeTransfers") {
        if (payload.sourceAccountId === payload.destinationAccountId || !amountBetween(payload.amount, 1) ||
            !text(payload.reference, 0, 100) || !text(payload.description, 3, 500)) return null;
        const source = await activeAccount(readDocument, payload.sourceAccountId, payload.date);
        const destination = await activeAccount(readDocument, payload.destinationAccountId, payload.date);
        return source && destination ? { ...common, sourceName: source.name, destinationName: destination.name } : null;
      }
      if (!amountBetween(payload.statementBalance) || !text(payload.reference, 0, 120) || !text(payload.note, 5, 800)) return null;
      const account = await activeAccount(readDocument, payload.accountId, payload.date);
      if (!account) return null;
      const accountControl = await readDocument("financeClosureControls/account_" + payload.accountId);
      if (!Number.isSafeInteger(accountControl?.revision) || accountControl.revision >= Number.MAX_SAFE_INTEGER) return null;
      const snapshot = await accountBalance({ readLedger, id: payload.accountId, account, asOfDate: payload.date });
      if (!snapshot || !amountBetween(snapshot.balance, -maxAmount)) return null;
      const difference = payload.statementBalance - snapshot.balance;
      return amountBetween(difference, -maxAmount) ? {
        ...common, accountName: account.name, systemBalanceSnapshot: snapshot.balance, difference,
        baseAccountRevision: accountControl.revision + 1
      } : null;
    }

    const metadata = { updatedAt: serverTimestamp(), updatedBy: actorUid };
    if (action === "modify" && collection === "financeBudgets" && previous?.status === "actif" &&
        only(payload, []) && await validBudget(readDocument, previous)) return { ...metadata, status: "clos" };
    if (!["financeTransactions", "financeTransfers", "financeReconciliations"].includes(collection) ||
        previous?.status !== "soumise" || previous.createdBy === actorUid) return null;
    if (action === "validate" && only(payload, []) &&
        !["rejectedAt", "rejectedBy", "rejectionReason"].some(key => Object.hasOwn(previous, key))) {
      if (collection === "financeReconciliations") {
        if (!ref(previous.accountId)) return null;
        const control = await readDocument("financeClosureControls/account_" + previous.accountId);
        if (!Number.isSafeInteger(previous.baseAccountRevision) || control?.revision !== previous.baseAccountRevision) return null;
        const account = await activeAccount(readDocument, previous.accountId, previous.date);
        const balance = await accountBalance({ readLedger, id: previous.accountId, account, asOfDate: previous.date });
        if (balance?.balance !== previous.systemBalanceSnapshot) return null;
      }
      return { ...metadata, status: "validee", validatedBy: actorUid, validatedAt: serverTimestamp() };
    }
    if (action === "cancel" && only(payload, ["reason"]) && text(payload.reason?.trim?.(), 5, 500) &&
        !["validatedAt", "validatedBy"].some(key => Object.hasOwn(previous, key))) {
      return { ...metadata, status: "rejetee", rejectionReason: payload.reason.trim(), rejectedBy: actorUid, rejectedAt: serverTimestamp() };
    }
    return null;
  };
}
