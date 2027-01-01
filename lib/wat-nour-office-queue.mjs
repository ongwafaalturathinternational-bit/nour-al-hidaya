const name = "wat-nour-office-staging";
const storeName = "pending";
const encode = new TextEncoder();
const actions = new Set(["schedule", "attendance"]);
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;

function validEntry(value) {
  return actions.has(value?.action) && typeof value.input?.operationId === "string" && uuid.test(value.input.operationId);
}

function associatedData(uid, recordId) {
  if (typeof uid !== "string" || !uid || uid.length > 128) throw Error("queue_unavailable");
  return encode.encode(JSON.stringify([name, uid, recordId, 1]));
}

async function key(phrase, salt, usage) {
  if (typeof phrase !== "string" || phrase.trim().length < 12 || phrase.length > 1024) throw Error("queue_phrase");
  const base = await crypto.subtle.importKey("raw", encode.encode(phrase), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: 600000, hash: "SHA-256" },
    base, { name: "AES-GCM", length: 256 }, false, [usage]);
}

export async function sealNourOfficeEntry(uid, entry, phrase) {
  if (!validEntry(entry)) throw Error("queue_unavailable");
  const payload = encode.encode(JSON.stringify({ action: entry.action, input: entry.input }));
  if (payload.length > 4096) throw Error("queue_unavailable");
  const recordId = crypto.randomUUID();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: associatedData(uid, recordId) },
    await key(phrase, salt, "encrypt"), payload);
  return { recordId, salt, iv, encrypted };
}

export async function openNourOfficeEntry(uid, record, phrase) {
  if (!record || !uuid.test(record.recordId) || record.salt?.byteLength !== 16 ||
      record.iv?.byteLength !== 12 || !(record.encrypted instanceof ArrayBuffer) ||
      record.encrypted.byteLength < 16 || record.encrypted.byteLength > 4112) throw Error("queue_unavailable");
  const payload = await crypto.subtle.decrypt({
    name: "AES-GCM", iv: record.iv, additionalData: associatedData(uid, record.recordId),
  }, await key(phrase, record.salt, "decrypt"), record.encrypted);
  const entry = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(payload));
  if (!validEntry(entry)) throw Error("queue_unavailable");
  return entry;
}

async function transact(mode, use, indexedDB, database) {
  const db = await new Promise((resolve, reject) => {
    const request = indexedDB.open(database, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(storeName);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, mode);
      let data;
      tx.oncomplete = () => resolve(data);
      tx.onabort = () => reject(tx.error ?? Error("queue_unavailable"));
      const entries = tx.objectStore(storeName);
      use(entries, value => { data = value; });
    });
  } finally {
    db.close();
  }
}

export function createNourOfficeQueue(indexedDB = globalThis.indexedDB, database=name) {
  return {
    add(uid, record) {
      return transact("readwrite", entries => entries.add(record, uid), indexedDB, database);
    },
    read(uid) {
      return transact("readonly", (entries, accept) => {
        const request = entries.get(uid);
        request.onsuccess = () => accept(request.result);
      }, indexedDB, database);
    },
    acknowledge(uid, recordId) {
      return transact("readwrite", entries => {
        const request = entries.get(uid);
        request.onsuccess = () => {
          if (request.result?.recordId === recordId) entries.delete(uid);
        };
      }, indexedDB, database);
    },
  };
}

// Isolated from the registration queue. One unacknowledged action per account and context.
async function draftOwner(uid,role){
  const hash=await crypto.subtle.digest("SHA-256",encode.encode(JSON.stringify(["draft154",location.origin,uid,role])));
  return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,"0")).join("");
}
// Transaction unique. Aucun contenu déchiffré, aucune commande de remise supprimée.
export async function purgeHomeworkDrafts(uid,role,current,indexedDB=globalThis.indexedDB){
  if(!current()||typeof uid!=="string"||!uid||!["formateur","apprenant"].includes(role))throw Error("session");
  const owner=await draftOwner(uid,role),now=Date.now();
  const expired=r=>r?.draftOwner===owner&&uuid.test(r.recordId)&&Number.isSafeInteger(r.savedAt)&&
    r.savedAt>0&&r.expires===r.savedAt+86400000&&r.expires<=now;
  await transact("readwrite",store=>{
    const req=store.openCursor();
    req.onsuccess=()=>{
      if(!current()){store.transaction.abort();return}
      const c=req.result;
      if(!c)return;
      const r=c.value;
      if(r?.draftOwner===owner){
        const history=Array.isArray(r.history)?r.history:[];
        const keep=history.filter(h=>!expired(h));
        if(expired(r)&&!keep.length)c.delete();
        else if(keep.length!==history.length)c.update({...r,history:keep});
      }
      c.continue();
    };
  },indexedDB,"wat-nour-homework-v1");
}
export async function homeworkVault(uid, context, current, indexedDB=globalThis.indexedDB) {
  if (!uid || !current() || typeof uid!=="string" || uid.length>128) throw Error("session");
  const scope=["nour-138",location.origin,uid,context.role,context.group,context.enrollment,context.lesson];
  const privateItem=Array.isArray(context.privateItem);
  if(privateItem)scope.push("private-151",context.privateItem);
  const bytes=encode.encode(JSON.stringify(scope));
  const slot=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),n=>n.toString(16).padStart(2,"0")).join("");
  const queue=createNourOfficeQueue(indexedDB,"wat-nour-homework-v1");
  const guard=()=>{if(!current())throw Error("session")};
  const owner=await draftOwner(uid,context.role);
  function aad(record){
    const fields=[slot,record.recordId,record.expires];
    if(record.draftOwner!==undefined)fields.push(record.draftOwner,record.savedAt);
    return encode.encode(JSON.stringify(fields));
  }
  async function read(phrase){
    guard();
    const r=await queue.read(slot);guard();
    if(r?.history?.some(x=>x.expires<=Date.now())){
      await transact("readwrite",entries=>{
        const req=entries.get(slot);
        req.onsuccess=()=>{
          const saved=req.result;
          if(!current()||saved?.recordId!==r.recordId)return;
          r.history=saved.history.filter(x=>x.expires>Date.now());
          entries.put({...saved,history:r.history},slot);
        };
      },indexedDB,"wat-nour-homework-v1");guard();
    }
    if(r&&r.expires<=Date.now()){
      if(r.draftOwner===undefined&&Number.isSafeInteger(r.expires)){
        // Ancienne enveloppe sans marque de type. Ne jamais restituer le contenu expiré.
        const raw=await crypto.subtle.decrypt({name:"AES-GCM",iv:r.iv,additionalData:aad(r)},await key(phrase,r.salt,"decrypt"),r.encrypted);
        guard();
        const old=JSON.parse(new TextDecoder().decode(raw));
        if(old.op!=="draft"||old.cle!==r.recordId)throw Error("expired_pending");
        await queue.acknowledge(slot,r.recordId);guard();return null;
      }
      if(r.draftOwner!==owner||!Number.isSafeInteger(r.savedAt)||r.savedAt+86400000!==r.expires)throw Error("expired_pending");
      await purgeHomeworkDrafts(uid,context.role,current,indexedDB);guard();
      return null;
    }
    return r;
  }
  async function open(r,phrase){
    if(!r||!uuid.test(r.recordId)||r.encrypted?.byteLength>24592||!Number.isSafeInteger(r.expires))throw Error("record");
    const clear=await crypto.subtle.decrypt({name:"AES-GCM",iv:r.iv,additionalData:aad(r)},await key(phrase,r.salt,"decrypt"),r.encrypted);
    guard();
    const c=JSON.parse(new TextDecoder().decode(clear));
    if(c.cle!==r.recordId||r.expires<=Date.now())throw Error("expired");
    return c;
  }
  async function save(c,phrase,prior){
    if(privateItem&&(c.op!=="draft"||typeof c.consigne!=="string"||!c.consigne.trim()||
       c.consigne.length>(context.role==="formateur"?2000:4000)))throw Error("private");
    let history;
    if(prior!==undefined){
      const previous=await read(phrase);
      const old=await open(previous,phrase);
      if(!privateItem&&c.op==="draft"){
        const {history:older=[],...last}=previous;
        history=[last,...older].filter(x=>x.expires>Date.now()).slice(0,2);
      }
      if((!privateItem&&context.role!=="formateur")||old.op!=="draft"||old.cle!==prior||prior===c.cle||
         !["draft","attribuer"].includes(c.op)||typeof c.consigne!=="string"||!c.consigne.trim()||(!privateItem&&c.consigne.length>1000)||
         c.op==="attribuer"&&(c.groupe!==context.group||c.eleve!==context.enrollment||c.lecon!==context.lesson))throw Error("draft_conflict");
    }else await read(phrase);
    guard();
    const data=encode.encode(JSON.stringify(c));
    if(!uuid.test(c.cle)||data.length>24576)throw Error("command");
    const r={recordId:c.cle,expires:Date.now()+86400000,salt:crypto.getRandomValues(new Uint8Array(16)),iv:crypto.getRandomValues(new Uint8Array(12))};
    if(c.op==="draft"){r.draftOwner=owner;r.savedAt=r.expires-86400000}
    if(history)r.history=history;
    r.encrypted=await crypto.subtle.encrypt({name:"AES-GCM",iv:r.iv,additionalData:aad(r)},await key(phrase,r.salt,"encrypt"),data);
    guard();
    if(prior===undefined)await queue.add(slot,r);
    else await transact("readwrite",entries=>{
      const request=entries.get(slot);
      request.onsuccess=()=>{
        if(!current()||request.result?.recordId!==prior||request.result.expires<=Date.now()){
          entries.transaction.abort();return;
        }
        entries.put(r,slot);
      };
    },indexedDB,"wat-nour-homework-v1");
    guard();
  }
  return {
    save,
    async restore(phrase,version=0){
      const row=await read(phrase),latest=await open(row,phrase);
      if(version===0)return latest;
      if(context.role!=="formateur"||latest.op!=="draft"||![1,2].includes(version))throw Error("private");
      const prior=await open(row.history?.[version-1],phrase);
      if(prior.op!=="draft")throw Error("private");
      return {op:"draft",cle:latest.cle,consigne:prior.consigne};
    },
    async forget(id){guard();await queue.acknowledge(slot,id)},
    async send(c,phrase,transport,prior){
      if(privateItem||c.op==="draft")throw Error("private");
      if(prior!==undefined){
        if(c.op!=="attribuer")throw Error("operation");
        await save(c,phrase,prior);
      }
      const record=await read(phrase);
      if(record){
        const pending=await open(record,phrase);
        if(JSON.stringify(pending)!==JSON.stringify(c))throw Error("pending");
      }else await save(c,phrase);
      guard();
      const receipt=await transport.send(context,c);
      guard();
      if(receipt?.cle!==c.cle||receipt.id!==(c.id||c.cle))throw Error("receipt");
      await queue.acknowledge(slot,c.cle);
      return receipt;
    }
  };
}
