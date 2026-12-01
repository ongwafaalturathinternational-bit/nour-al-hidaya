export const financeRegisterLimits = Object.freeze({
  rowsPerQuery: 500, rowsPerCalculation: 2500, controls: 32, mutations: 32
});

export function createFinanceLedgerReader(db, transaction) {
  const documents = new Map();
  const queries = new Map();
  let readRows = 0;
  let capacityExceeded = false;
  async function readQuery(kind, collection, field, operator, value) {
    if (capacityExceeded) return null;
    const key = JSON.stringify([kind, collection, field, operator, value]);
    if (!queries.has(key)) {
      const query = db.collection(collection).where(field, operator, value).limit(financeRegisterLimits.rowsPerQuery + 1);
      queries.set(key, transaction.get(kind === "count" ? query.count() : query).then(results => {
        const size = kind === "count" ? results.data().count : results.size;
        if (!Number.isSafeInteger(size) || size < 0) throw new Error("Taille du registre Finance invalide.");
        readRows += size;
        if (size > financeRegisterLimits.rowsPerQuery || readRows > financeRegisterLimits.rowsPerCalculation) {
          capacityExceeded = true;
          return null;
        }
        return kind === "count" ? size : new Map(results.docs.map(doc => [doc.id, doc.data()]));
      }));
    }
    return queries.get(key);
  }
  return {
    get capacityExceeded() { return capacityExceeded; },
    readDocument(path) {
      if (!documents.has(path)) {
        documents.set(path, transaction.get(db.doc(path)).then(record => record.exists ? record.data() : null));
      }
      return documents.get(path);
    },
    readLedger: (...query) => readQuery("documents", ...query),
    countLedger: (...query) => readQuery("count", ...query)
  };
}
