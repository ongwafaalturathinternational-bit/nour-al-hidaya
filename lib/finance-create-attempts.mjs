const databaseName = "wat-finance-staging";
const storeName = "createAttempts";

async function fingerprint(crypto, actorUid, collection, payload) {
  const fields = Object.keys(payload).sort().map(key => [key, payload[key]]);
  const input = new TextEncoder().encode(JSON.stringify([actorUid, collection, fields]));
  const digest = await crypto.subtle.digest("SHA-256", input);
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}

function openDatabase(indexedDB) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(storeName);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function updateAttempt(indexedDB, key, update) {
  const db = await openDatabase(indexedDB);
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, "readwrite");
      const store = transaction.objectStore(storeName);
      const request = store.get(key);
      let result;
      transaction.oncomplete = () => resolve(result);
      transaction.onabort = () => reject(transaction.error ?? new Error("Persistance Finance indisponible."));
      request.onsuccess = () => {
        const existing = request.result;
        result = update(existing);
        if (result === undefined && existing !== undefined) store.delete(key);
        if (result !== undefined && result !== existing) store.put(result, key);
      };
    });
  } finally {
    db.close();
  }
}

// Deux onglets de la même origine réservent l'identifiant dans une seule transaction.
// Le stockage ne contient que l'empreinte de la commande et son identifiant opaque.
export async function reserveFinanceCreation({ indexedDB, crypto, actorUid, collection, payload }) {
  const key = await fingerprint(crypto, actorUid, collection, payload);
  const candidateId = crypto.randomUUID();
  const id = await updateAttempt(indexedDB, key, existing => existing ?? candidateId);
  return {
    id,
    acknowledge: () => updateAttempt(indexedDB, key, current => current === id ? undefined : current)
  };
}
