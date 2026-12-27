// Répétition locale uniquement. Ne pas inclure dans les workflows GitHub.
import {networkInterfaces} from 'node:os';
import {randomBytes} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {initializeApp} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
import {getFirestore,FieldValue} from 'firebase-admin/firestore';
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {command,fixture} from "./campaign-memory-fixtures.mjs";
import {createCampaignReceipt} from "../workers/field-api/src/campaign-receipt.mjs";
import {campaignSources} from "../workers/field-api/src/campaign-staging-store.mjs";
import {campaignAuthority} from "../workers/field-api/src/campaign-service.mjs";


const project='demo-c8-tx-01';
assert.equal(process.env.WAT_LOCAL_REHEARSAL,project);
assert(!process.env.GITHUB_ACTIONS && !process.env.GOOGLE_APPLICATION_CREDENTIALS);
assert.equal(process.env.GCLOUD_PROJECT,project);
assert.equal(process.env.FIRESTORE_EMULATOR_HOST,'127.0.0.1:8080');
assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST,'127.0.0.1:9099');
assert.deepEqual(Object.keys(networkInterfaces()),['lo']);
assert.notEqual(process.getuid(),0);
assert.equal(readFileSync('/proc/net/route','utf8').trim().split('\n').length,1);
const clock=()=>Date.parse("2026-12-21T09:00:00+01:00");
const {actorUid,projectId}=command;
const path="projects/"+projectId+"/campaignMandates/"+actorUid;
const original="governanceOriginalVersions/ACT_1";
const mandate="governanceMandates/ACT";
const proof="fieldReceivingEvidence/PREUVE-1";
function registers(){
  const f=fixture(), role="gestionnaire", scopes=["campaign.receive"], authority="WAT", meetingId="AG-TEST";
  const digest=createHash("sha256").update("ACTE FICTIF").digest("hex");
  const {data}=f;
  data.delete("testMandates/AGENT-A");
  data.set("projects/"+projectId,{programId:"TEST"});
  data.set("staffAccess/"+actorUid,{active:true,role,scopes});
  data.set(path,{active:true,actorUid,projectId,programId:"TEST",mandateId:"ACT",role,authority,meetingId,
    actRevision:1,actDigest:digest,startsAt:clock()-1000,endsAt:clock()+1000,actions:["receive"]});
  data.set(mandate,{holderUid:actorUid,function:role,verificationStatus:"verified",authorities:[authority],
    authorityActId:"ACT",authorityActRevision:1,authorityActDigest:digest,scopes,
    startsOn:"2026-12-20",endsOn:"2026-12-22",recused:false,exclusions:[],revokedOn:null});
  data.set("governanceOriginalHeads/ACT",{revision:1});
  data.set(original,{id:"ACT",revision:1,authority,meetingId,digest,kind:"mandate",submittedBy:"SG"});
  data.set("governanceOriginalContentChecks/ACT_1",{digest,verifiedBy:"TIERS"});
  const sources=campaignSources({clock,originals:{get:async key=>{
    assert.equal(key,"campaigns/RAMADAN-TEST/receiving/PREUVE-1/1");
    await f.hook();
    return {key,size:f.bytes().length,arrayBuffer:async()=>f.bytes().buffer};
  }}});
  const rights=campaignAuthority({...f.deps,clock,...sources});
  f.receive=createCampaignReceipt({...f.deps,...sources,...rights});
  return f;
}

  const f=registers(), records=f.data;
  const tab={...command,projectId:"TABASKI-TEST",purchaseId:"ACHAT-T",actorUid:"AGENT-T"};
  const bytes=new TextEncoder().encode("Bon fictif Tabaski");
  const originals=new Map([
    ["campaigns/RAMADAN-TEST/receiving/PREUVE-1/1",f.bytes()],
    ["campaigns/TABASKI-TEST/receiving/PREUVE-T/1",bytes]
  ]);
  const copy=(from,to,changes)=>records.set(to,{...structuredClone(records.get(from)),...changes});
  records.set("projects/TABASKI-TEST",{programId:"PROGRAMME-T"});
  copy("staffAccess/AGENT-A","staffAccess/AGENT-T",{});
  copy(path,"projects/TABASKI-TEST/campaignMandates/AGENT-T",{
    projectId:tab.projectId,actorUid:tab.actorUid,programId:"PROGRAMME-T",mandateId:"MANDAT-T"
  });
  copy(mandate,"governanceMandates/MANDAT-T",{holderUid:tab.actorUid,authorityActId:"ACT-T",
    authorityActDigest:createHash("sha256").update("Acte fictif Tabaski").digest("hex")});
  const digest=records.get("governanceMandates/MANDAT-T").authorityActDigest;
  records.get("projects/TABASKI-TEST/campaignMandates/AGENT-T").actDigest=digest;
  copy(original,"governanceOriginalVersions/ACT-T_1",{id:"ACT-T",digest});
  records.set("governanceOriginalHeads/ACT-T",{revision:1});
  records.set("governanceOriginalContentChecks/ACT-T_1",{digest,verifiedBy:"TIERS-T"});
  copy("fieldApprovedPurchases/ACHAT-1","fieldApprovedPurchases/ACHAT-T",{
    projectId:tab.projectId,lotId:"LOT-T",budgetId:"BUDGET-T",evidenceRef:"PREUVE-T"});
  const link={projectId:tab.projectId,purchaseId:tab.purchaseId};
  copy("fieldBudgetReservations/BUDGET-1","fieldBudgetReservations/BUDGET-T",link);
  copy(proof,"fieldReceivingEvidence/PREUVE-T",{...link,digest:createHash("sha256").update(bytes).digest("hex")});

for(const k of records.keys())if(k.startsWith('testMandates/'))records.delete(k);
const local=initializeApp({projectId:project}),auth=getAuth(local),db=getFirestore(local);
assert.equal((await auth.listUsers(1)).users.length,0);
assert.equal((await db.listCollections()).length,0);
const sessions={};
for(const uid of ['AGENT-A','AGENT-T','AGENT-B']){
  const email=uid.toLowerCase()+'@example.invalid',password=randomBytes(28).toString('hex');
  await auth.createUser({uid,email,emailVerified:true,password});
  sessions[uid]=await Promise.all([1,2].map(async()=>{
    const r=await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo',{
      method:'POST',redirect:'error',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({email,password,returnSecureToken:true})});
    assert(r.ok);const {idToken}=await r.json();
    assert.equal((await auth.verifyIdToken(idToken)).uid,uid);
    return idToken;
  }));
}
const batch=db.batch();
for(const [p,row] of records)batch.create(db.doc(p),row);
await batch.commit();
let mutate=null;
const deps={app:{options:{projectId:'wat-connect-staging'}},clock,getFirestore:()=>db,
  serverTimestamp:()=>FieldValue.serverTimestamp(),
  ...campaignSources({clock,originals:{get:async key=>{
    let file=originals.get(key)?.slice();
    if(mutate)await mutate(file);
    return file&&{key,size:file.length,arrayBuffer:async()=>file.buffer};
  }}})};
const receive=createCampaignReceipt({...deps,...campaignAuthority(deps)});
async function send(token,body){
  if(!token||Object.keys(body).sort().join()!=='expectedRevision,projectId,purchaseId')return {ok:false,reason:'invalid_request'};
  const verified=await auth.verifyIdToken(token);
  assert(verified.email_verified);
  return receive({...body,actorUid:verified.uid});
}
const outputs=['fieldStockLots','fieldPurchaseReceipts','fieldReceiptDigests'];
const state=()=>Promise.all(outputs.map(async c=>(await db.collection(c).get()).docs.map(d=>[d.id,d.data()])));
async function reject(token,body,reason){
  const before=await state(),v=await send(token,body);
  assert.equal(v.reason,reason);
  assert.deepEqual(await state(),before);
}
for(const [cmd,other] of [[command,tab],[tab,command]]){
  const {actorUid:uid,...body}=cmd,[one,two]=sessions[uid];
  await reject(null,body,'invalid_request');
  await reject(one,cmd,'invalid_request');
  await reject(sessions[other.actorUid][0],body,'permission_denied');
  await reject(one,{...body,projectId:other.projectId},'permission_denied');
  await reject(one,{...body,purchaseId:other.purchaseId},'approval_required');
  if(uid==='AGENT-A'){
    for(const [p,change,why] of [[mandate,{revokedOn:'2026-12-21'},'permission_denied'],[proof,{status:'withdrawn'},'proof_unverified'],[proof,{revision:2},'proof_unverified']]){
      mutate=async()=>db.doc(p).update(change);
      try{await reject(one,body,why)}finally{mutate=null;await db.doc(p).set(records.get(p))}
    }
    mutate=async file=>{file[0]^=1};
    await reject(one,body,'proof_changed');mutate=null;
  }
  const pair=await Promise.all([send(one,body),send(two,body)]);
  assert.deepEqual(pair.map(v=>v.replayed).sort(),[false,true]);
  assert.equal(pair[0].lotId,pair[1].lotId);
  for(const token of [one,two]){
    const seen=await send(token,body);
    assert(seen.replayed && seen.units===12 && seen.lotId===pair[0].lotId);
  }
  if(uid==='AGENT-A'){
    const alt=db.batch();
    alt.create(db.doc('staffAccess/AGENT-B'),records.get('staffAccess/AGENT-A'));
    alt.create(db.doc(path.replace('AGENT-A','AGENT-B')),{...records.get(path),actorUid:'AGENT-B',mandateId:'ACT-B'});
    alt.create(db.doc('governanceMandates/ACT-B'),{...records.get(mandate),holderUid:'AGENT-B'});
    await alt.commit();
    await reject(sessions['AGENT-B'][0],body,'receipt_conflict');
  }
}
const result=await state();
assert.deepEqual(result.map(rows=>rows.length),[2,2,2]);
for(const [,lot] of result[0])assert(lot.received===12 && lot.remaining===12);
for(const [p,row] of records)assert.deepEqual((await db.doc(p).get()).data(),row);
await db.terminate();
console.log('PASS répétition locale • deux reçus, deux empreintes, deux lots de douze');
