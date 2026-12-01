const documentId = value => typeof value === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(value);
const validYear = value => typeof value === "string" && /^\d{4}$/.test(value);
const collections = new Set([
  "financeAccounts", "financeTransactions", "financeTransfers", "financeReconciliations", "financeBudgets"
]);
const actions = new Set(["create", "modify", "validate", "cancel", "import", "rectify"]);
const reviewers = new Set(["financeTransactions", "financeTransfers", "financeReconciliations"]);

// L’UID provient d’une identité vérifiée par l’appelant serveur, jamais du corps HTTP.
export async function authorizeStaffFinanceMutation({ actorUid, action, collection, id, readDocument }) {
  if (!documentId(actorUid) || !collections.has(collection) || !documentId(id)) return false;
  let scope;
  const review = reviewers.has(collection) && (action === "validate" || action === "cancel");
  if (action === "create") {
    scope = collection === "financeAccounts" ? "finance.accounts.manage"
      : collection === "financeBudgets" ? "finance.budgets.manage"
      : "finance.manage";
  } else if (review) {
    scope = "finance.validate";
  } else if (collection === "financeBudgets" && action === "modify") {
    scope = "finance.budgets.manage";
  } else return false;

  const staff = await readDocument("staffAccess/" + actorUid);
  if (staff?.active !== true || !Array.isArray(staff.scopes) ||
      !staff.scopes.includes(scope) || staff.scopes.includes("finance.control.observe")) return false;
  if (action === "create") return true;
  const previous = await readDocument(collection + "/" + id);
  if (!review) return previous?.status === "actif";
  return previous?.status === "soumise" && documentId(previous.createdBy) && previous.createdBy !== actorUid;
}

function addScopes(scopes, collection, id, data) {
  const year = collection === "financeAccounts" ? data.openingFiscalYear
    : collection === "financeBudgets" ? String(data.year) : data.fiscalYear;
  if (!validYear(year)) return false;
  if (collection !== "financeBudgets") {
    const date = collection === "financeAccounts" ? data.openingDate : data.date;
    if (typeof date !== "string" || date.slice(0, 4) !== year) return false;
  }
  scopes.add("period_" + year);
  const accounts = collection === "financeAccounts" ? [id]
    : collection === "financeTransfers" ? [data.sourceAccountId, data.destinationAccountId]
    : collection === "financeReconciliations" ? [data.accountId]
    : collection === "financeTransactions" && Object.hasOwn(data, "accountId") ? [data.accountId] : [];
  if (!accounts.every(documentId)) return false;
  for (const account of accounts) scopes.add("account_" + account);
  return true;
}

// L'appelant serveur vérifie l'identité. prepareMutation applique le schéma et les transitions métier.
// Sans rapprochement ultérieur, une révision modifiée rend la clôture inéligible.
export function createStagingFinanceRegister({
  app, getFirestore, authorizeMutation = authorizeStaffFinanceMutation, prepareMutation
}) {
  if (app?.options?.projectId !== "wat-connect-staging") throw new Error("Projet Finance hors staging.");
  if (typeof authorizeMutation !== "function" || typeof prepareMutation !== "function") {
    throw new TypeError("Politique et validation des mutations Finance requises.");
  }
  const db = getFirestore(app);

  return async ({ actorUid, action, mutations }) => {
    if (!documentId(actorUid) || !actions.has(action) ||
        !Array.isArray(mutations) || !mutations.length ||
        (!["import", "rectify"].includes(action) && mutations.length !== 1) ||
        mutations.some(item => !collections.has(item?.collection) || !documentId(item?.id))) {
      return { ok: false, reason: "invalid_mutation" };
    }
    const paths = mutations.map(({ collection, id }) => collection + "/" + id);
    if (new Set(paths).size !== paths.length) return { ok: false, reason: "invalid_mutation" };
    const create = ["create", "import", "rectify"].includes(action);

    return db.runTransaction(async transaction => {
      const readDocument = async path => {
        const record = await transaction.get(db.doc(path));
        return record.exists ? record.data() : null;
      };
      if ((await readDocument("financeClosureConfig/activation"))?.registerMutationsEnabled !== true) {
        return { ok: false, reason: "register_disabled" };
      }
      const scopes = new Set();
      const writes = [];
      const newAccounts = new Map();
      for (const item of mutations) {
        const { collection, id, payload, rectifiesId } = item;
        const path = collection + "/" + id;
        const request = { actorUid, action, collection, id, readDocument };
        if (await authorizeMutation(request) !== true) return { ok: false, reason: "permission_denied" };
        const previous = await readDocument(path);
        if (create ? previous !== null : previous === null) return { ok: false, reason: "register_conflict" };
        let source = null;
        if (action === "rectify") {
          if (collection === "financeAccounts" || !documentId(rectifiesId) || rectifiesId === id) {
            return { ok: false, reason: "invalid_mutation" };
          }
          source = await readDocument(collection + "/" + rectifiesId);
          if (!source) return { ok: false, reason: "register_conflict" };
        }
        const proposal = await prepareMutation({ ...request, previous, payload, source, rectifiesId });
        if (!proposal || typeof proposal !== "object" || Array.isArray(proposal) ||
            Object.hasOwn(proposal, "rectifiesId")) return { ok: false, reason: "invalid_mutation" };
        const patch = source ? { ...proposal, rectifiesId } : proposal;
        const next = { ...previous, ...patch };
        if ((previous && !addScopes(scopes, collection, id, previous)) ||
            !addScopes(scopes, collection, id, next)) return { ok: false, reason: "invalid_scope" };
        if (collection === "financeAccounts") {
          if (!create) return { ok: false, reason: "invalid_mutation" };
          newAccounts.set("account_" + id, next.openingFiscalYear);
        }
        writes.push({ path, patch });
      }

      if (newAccounts.size) {
        const firstOpeningYear = [...newAccounts.values()].sort()[0];
        const sealed = await transaction.get(db.collection("financePeriods")
          .where("year", ">=", firstOpeningYear).limit(1));
        if (!sealed.empty) return { ok: false, reason: "register_closed" };
        const periods = await transaction.get(db.collection("financeClosureControls").where("kind", "==", "period"));
        for (const period of periods.docs) {
          const { id: year } = period.data();
          if (!validYear(year)) return { ok: false, reason: "invalid_scope" };
          if ([...newAccounts.values()].some(openingYear => openingYear <= year)) scopes.add("period_" + year);
        }
      }
      const controls = [];
      for (const scope of scopes) {
        const path = "financeClosureControls/" + scope;
        const control = await readDocument(path);
        if (newAccounts.has(scope)) {
          if (control !== null) return { ok: false, reason: "register_conflict" };
          controls.push({ path, data: { kind: "account", id: scope.slice(8), status: "open", revision: 0, reconciled: false }, create: true });
        } else {
          if (!control || control.kind + "_" + control.id !== scope || control.status !== "open" ||
              !Number.isSafeInteger(control.revision) || control.revision < 0 || control.revision >= Number.MAX_SAFE_INTEGER) {
            return { ok: false, reason: "unverified_control" };
          }
          if (control.kind === "period" ? await readDocument("financePeriods/" + control.id) !== null
            : (await readDocument("financeAccounts/" + control.id))?.status !== "actif") {
            return { ok: false, reason: "register_closed" };
          }
          controls.push({ path, data: { revision: control.revision + 1, reconciled: false }, create: false });
        }
      }

      for (const { path, patch } of writes) {
        if (create) transaction.create(db.doc(path), patch);
        else transaction.update(db.doc(path), patch);
      }
      for (const item of controls) {
        if (item.create) transaction.create(db.doc(item.path), item.data);
        else transaction.update(db.doc(item.path), item.data);
      }
      return { ok: true };
    });
  };
}
