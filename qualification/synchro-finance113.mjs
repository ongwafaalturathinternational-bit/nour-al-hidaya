// Banc de recette sans réseau. Node 22+, chemin du paquet Web V113 en argument.
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {createHash,randomUUID} from "node:crypto";
const hash=bytes=>createHash("sha256").update(bytes).digest("hex");
const html=execFileSync("unzip",["-p",process.argv[2],"finance.html"],{maxBuffer:4*1024*1024});
assert.equal(hash(html),"5d8d4f73197079fbe593aa8738cbbf8acc2bb0a5bc14b0e0073f0a144bb839d9");
const source=html.toString();
const block=(first,last)=>source.slice(source.indexOf(first),source.indexOf(last,source.indexOf(first)));
const vault=Function(block("async function bookFile(","function restoreBook(")+
 block("async function revisionVault(","function revisionMessage(")+";return revisionVault")();

// Le serveur fictif identifie le titulaire depuis la session, jamais depuis le dossier.
const records=new Map(),events=[],receipts=new Map();
function transport(session){
 function authorize(key){
  if(!session.active||!session.attested||session.context!==key)throw Error("denied");
  return JSON.stringify([session.owner,key]);
 }
 return {
  read(key){return structuredClone(records.get(authorize(key))||[])},
  commit({key,base,id,bytes}){
   const scope=authorize(key);
   if(!session.write)throw Error("denied");
   if(!(bytes instanceof Uint8Array)||bytes.length<49||bytes.length>1048576||
     Buffer.from(bytes.slice(0,5)).toString()!=="WATB1"||!/^[-a-f0-9]{36}$/.test(id))throw Error("format");
   const rows=records.get(scope)||[],receiptKey=JSON.stringify([scope,id]);
   const stamp=JSON.stringify([base,hash(bytes)]);
   if(receipts.has(receiptKey)){
    if(receipts.get(receiptKey)!==stamp)throw Error("collision");
    if(rows[0]?.id!==id)throw Error("stale");
    return structuredClone(rows);
   }
   if((rows[0]?.id||"")!==base)throw Error("stale");
   const number=(rows[0]?.number||0)+1;
   // Section synchrone indivisible dans ce banc. À porter dans une transaction serveur.
   records.set(scope,[{id,number,bytes:bytes.slice()},...rows.slice(0,2)]);
   receipts.set(receiptKey,stamp);
   events.push({author:session.owner,number,base,id,at:Date.now(),kind:"draft"});
   return structuredClone(records.get(scope));
  }
 };
}
function client(api,queue){
 return async(key,valid,change)=>{
  if(!valid())throw Error("closed");
  const rows=api.read(key);
  if(!change)return rows;
  const next=change(rows);
  if(next===rows)return rows;
  const {id,bytes}=next[0];
  const request={key,base:rows[0]?.id||"",id,bytes};
  if(queue.has(key))throw Error("pending");
  queue.set(key,request);
  const result=api.commit(request);
  queue.delete(key);
  return result;
 };
}
const aad=new TextEncoder().encode("recette-fictive-113");
const key=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",aad))).join(".");
const account={active:true,attested:true,context:key,owner:"fictif",write:true};
const api=transport(account),queue=new Map(),stateA={},stateB={},phrase=randomUUID();
const run=(state,store,op,data)=>vault(aad,phrase,state,()=>true,op,data,store);
const A=client(api,queue),B=client(transport({...account}),new Map());
const sample={items:[{ref:"essai-113",amount:40}],choices:[],commitments:[]};
await run(stateA,A,"save",sample);
const loaded=await run(stateB,B,"latest");
assert.deepEqual(loaded.data,sample);stateB.localBase=loaded.base;
const offline=client({...api,commit:r=>{api.commit(r);throw Error("lost")}},queue);
await assert.rejects(run(stateA,offline,"save",{...sample,items:[]}),/lost/);
const pending=structuredClone(queue.get(key));
assert(!Buffer.from(pending.bytes).includes("essai-113"));
assert.throws(()=>transport({...account,active:false}).commit(pending),/denied/);
const ack=api.commit(pending);
stateA.localBase=ack[0].id;queue.delete(key);
assert.equal(events.length,2);
assert.throws(()=>api.commit({...pending,base:"other"}),/collision/);
await assert.rejects(run(stateB,B,"save",sample),/stale/);
assert.deepEqual((await run(stateB,B,"latest")).data.items,[]);
assert.deepEqual((await run(stateB,B,"previous")).data,sample);
assert.throws(()=>transport({...account,write:false}).commit(pending),/denied/);
assert.throws(()=>transport({...account,attested:false}).read(key),/denied/);
assert.deepEqual(transport({...account,owner:"tiers"}).read(key),[]);
assert.equal(events.length,2);
console.log("OK · deux clients fictifs, perte de réponse, reprise unique, conflits et isolement");
