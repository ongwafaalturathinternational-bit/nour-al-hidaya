import {test} from "node:test";
import assert from "node:assert/strict";
// Ce drapeau satisfait la garde locale du module réel. AUCUN émulateur ou serveur
// n'est contacté : getFirestore est injecté et renvoie uniquement un objet mémoire.
process.env.FIRESTORE_EMULATOR_HOST="127.0.0.1:9999";
const {fixture,command,digest}=await import("./campaign-memory-fixtures.mjs");
const {createCampaignReceipt}=await import("../workers/field-api/src/campaign-receipt.mjs");
const call=(f,extra={})=>f.receive({...command,...extra});
const reject=async(f,extra={})=>{
  const before=f.snapshot(), commits=f.commits();
  const result=await call(f,extra);
  assert.equal(result.ok,false);
  assert.deepEqual(f.snapshot(),before);
  assert.equal(f.commits(),commits);
};
test("01 réception légitime crée exactement lot, index et reçu",async()=>{
 const f=fixture();const before=f.snapshot();
 assert.deepEqual(await call(f),{ok:true,lotId:"LOT-1",units:12,replayed:false});
 assert.equal(f.commits(),1);
 assert.equal(f.data.size,Object.keys(before).length+3);
 assert.equal(f.data.get("fieldStockLots/LOT-1").remaining,12);
 assert.equal(f.data.get("fieldPurchaseReceipts/ACHAT-1").actorUid,"AGENT-A");
 assert.equal(f.data.get("fieldReceiptDigests/"+digest).purchaseId,"ACHAT-1");
});
test("02 rejeu même acteur, aucun nouveau débit et aucun nouveau reçu",async()=>{
 const f=fixture();await call(f);
 f.data.get("fieldStockLots/LOT-1").remaining=7;
 const before=f.snapshot();
 assert.deepEqual(await call(f),{ok:true,lotId:"LOT-1",units:12,replayed:true});
 assert.deepEqual(f.snapshot(),before);assert.equal(f.commits(),1);
});
test("03 acteur B pourtant mandaté ne peut reprendre le reçu de A",async()=>{
 const f=fixture();await call(f);await reject(f,{actorUid:"AGENT-B"});
});
test("04 contrôleur de la preuve distinct de l'opérateur de réception",async()=>{
 const f=fixture();f.data.get("fieldReceivingEvidence/PREUVE-1").verifiedBy="AGENT-A";
 await reject(f);
});
test("05 mandat absent, révoqué ou campagne croisée",async()=>{
 const f=fixture();await reject(f,{actorUid:"INCONNU"});
 await reject(f,{actorUid:"AGENT-T"});f.data.get("testMandates/AGENT-A").active=false;await reject(f);
});
test("06 mandat révoqué entre lecture et validation transactionnelle",async()=>{
 const f=fixture();f.hook=async()=>{f.data.get("testMandates/AGENT-A").active=false};
 const before=f.data.size;assert.equal((await call(f)).ok,false);
 assert.equal(f.data.size,before);assert.equal(f.commits(),0);
});
test("07 budget ou révision changés entre lecture et écriture",async()=>{
 const f=fixture();f.hook=async()=>{f.data.get("fieldBudgetReservations/BUDGET-1").revision=2};
 assert.equal((await call(f)).ok,false);assert.equal(f.commits(),0);
 assert.equal(f.data.has("fieldStockLots/LOT-1"),false);
});
test("08 preuve retirée, hash incorrect, octets manquants",async()=>{
 const a=fixture();a.data.get("fieldReceivingEvidence/PREUVE-1").status="withdrawn";await reject(a);
 const b=fixture();b.bytes=()=>new Uint8Array([1,2]);await reject(b);
 const c=fixture();c.bytes=()=>new Uint8Array();await reject(c);
});
test("09 rejeu après retrait ou révocation toujours refusé",async()=>{
 const a=fixture();await call(a);a.data.get("fieldReceivingEvidence/PREUVE-1").status="withdrawn";await reject(a);
 const b=fixture();await call(b);b.data.get("testMandates/AGENT-A").active=false;await reject(b);
});
test("10 collision lot ou empreinte, aucun écrasement",async()=>{
 const a=fixture();a.data.set("fieldStockLots/LOT-1",{remaining:99});await reject(a);
 const b=fixture();b.data.set("fieldReceiptDigests/"+digest,{purchaseId:"AUTRE"});await reject(b);
});
test("11 deux appareils, même acteur, une écriture",async()=>{
 const f=fixture();const r=await Promise.all([call(f),call(f)]);
 assert.equal(r.filter(x=>x.ok&&!x.replayed).length,1);
 assert.equal(r.filter(x=>x.ok&&x.replayed).length,1);assert.equal(f.commits(),1);
});
test("12 deux acteurs mandatés en concurrence, seul l'auteur réussit",async()=>{
 const f=fixture();const r=await Promise.all([call(f),call(f,{actorUid:"AGENT-B"})]);
 assert.equal(r.filter(x=>x.ok).length,1);assert.equal(f.commits(),1);
});
test("13 garde projet et garde sans lecteur privé ni émulateur intactes",()=>{
 const f=fixture();assert.throws(()=>createCampaignReceipt({...f.deps,app:{options:{projectId:"production"}}}));
 const old=process.env.FIRESTORE_EMULATOR_HOST;delete process.env.FIRESTORE_EMULATOR_HOST;
 try{assert.throws(()=>createCampaignReceipt(f.deps))}finally{process.env.FIRESTORE_EMULATOR_HOST=old}
});
test("14 requêtes invalides et approbation non indépendante",async()=>{
 const f=fixture();await reject(f,{expectedRevision:true});await reject(f,{purchaseId:"../invalid"});
 f.data.get("fieldApprovedPurchases/ACHAT-1").approvedBy="PREP";await reject(f);
});
