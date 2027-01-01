// Adaptateur pour le stockage transactionnel d’un Durable Object. Préparé, non lié et non déployé.
export function durableStore(storage){
  return { transaction:fn=>storage.transaction(txn=>fn({
    get:k=>txn.get(k), has:async k=>(await txn.get(k))!==undefined, set:(k,v)=>txn.put(k,v)
  })) };
}
