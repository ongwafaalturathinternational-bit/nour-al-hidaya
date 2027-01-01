import {test} from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {command,fixture} from "./campaign-memory-fixtures.mjs";
import {createCampaignReceipt} from "../workers/field-api/src/campaign-receipt.mjs";
import {campaignSources,inspectCampaignReview} from "../workers/field-api/src/campaign-staging-store.mjs";
import {campaignAuthority} from "../workers/field-api/src/campaign-service.mjs";

process.env.FIRESTORE_EMULATOR_HOST="127.0.0.1:9999";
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
test("Mandat direct et pièce privée, deux appareils et un seul lot",async()=>{
  const f=registers();
  const results=await Promise.all([f.receive(command),f.receive(command)]);
  assert.deepEqual(results.map(r=>r.replayed).sort(),[false,true]);
  assert.equal(f.commits(),1);
  f.data.set("governanceOriginalWithdrawals/ACT_1",{withdrawn:true});
  assert.equal((await f.receive(command)).reason,"permission_denied");
  assert.equal(f.commits(),1);
});
for(const [label,change] of Object.entries({
  "mandat révoqué":d=>d.get(mandate).revokedOn="2026-12-21",
  "affectation retirée":d=>d.delete(path),
  "habilitation retirée":d=>d.get("staffAccess/"+actorUid).active=false,
  "contrôle retiré":d=>d.delete("governanceOriginalContentChecks/ACT_1"),
  "acte remplacé":d=>d.get("governanceOriginalHeads/ACT").revision++,
  "acte retiré":d=>d.set("governanceOriginalWithdrawals/ACT_1",{withdrawn:true}),
  "pièce retirée":d=>d.get(proof).status="withdrawn",
  "opérateur devenu contrôleur":d=>d.get(proof).verifiedBy=actorUid
})){
  test("Entre lecture et écriture, "+label,async()=>{
    const f=registers();
    let changed=false;
    f.hook=async()=>{change(f.data);changed=true};
    assert.equal((await f.receive(command)).ok,false);
    assert.equal(changed,true);
    assert.equal(f.commits(),0);
  });
}

import {inspectCampaignSources} from "../scripts/check-campaign-sources.mjs";
test("Diagnostic isolé, sources réelles du code, aucune écriture ni identité dans le rapport",async()=>{
  const f=registers(),records=f.data,originals=new Map(),before=f.snapshot();
  const inspect=()=>inspectCampaignSources({records,originals,command,now:clock()});
  assert.deepEqual((await inspect()).missing,["campaigns/receiving"]);
  originals.set("campaigns/RAMADAN-TEST/receiving/PREUVE-1/1",f.bytes());
  assert.deepEqual(await inspect(),{simulation:true,activation:false,outcome:"would_create",missing:[],
    planned:["fieldPurchaseReceipts","fieldReceiptDigests","fieldStockLots"]});
  assert.deepEqual(f.snapshot(),before);
  for(const key of [path,mandate,original,proof,"fieldBudgetReservations/BUDGET-1","governanceOriginalContentChecks/ACT_1"]){
    const saved=records.get(key);
    records.delete(key);
    const report=await inspect();
    assert.deepEqual(report.planned,[]);
    assert.ok(report.missing.includes(key.split("/").at(-2)));
    assert.ok(!JSON.stringify(report).includes(actorUid));
    records.set(key,saved);
  }
});

test("Ramadan et Tabaski • deux dossiers distincts, refus des croisements et des doubles réceptions",async()=>{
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
  const sources=campaignSources({clock,originals:{get:async key=>{
    const file=originals.get(key);
    return file && {key,size:file.length,arrayBuffer:async()=>file.slice().buffer};
  }}});
  const deps={...f.deps,clock,...sources};
  const receive=createCampaignReceipt({...deps,...campaignAuthority(deps)});
  for(const [cmd,other] of [[tab,command],[command,tab]]){
    const before=f.snapshot();
    assert.equal((await receive({...cmd,actorUid:other.actorUid})).reason,"permission_denied");
    assert.equal((await receive({...cmd,purchaseId:other.purchaseId})).reason,"approval_required");
    assert.equal((await inspectCampaignSources({records,originals,command:cmd,now:clock()})).outcome,"would_create");
    assert.deepEqual(f.snapshot(),before);
    const pair=await Promise.all([receive(cmd),receive(cmd)]);
    assert.deepEqual(pair.map(r=>r.replayed).sort(),[false,true]);
    assert.equal(records.get("fieldStockLots/"+pair[0].lotId).projectId,cmd.projectId);
  }
  assert.equal(f.commits(),2);
  for(const collection of ["fieldStockLots","fieldPurchaseReceipts","fieldReceiptDigests"])
    assert.equal([...records.keys()].filter(k=>k.startsWith(collection+"/")).length,2);
});
test("V152 · mandat et acte par lot, séparation et retrait sans validation",async()=>{
 const {data}=registers(),root="projects/"+projectId,key="A".repeat(20);
 data.get(root).status="en_cours";
 const scopes=["campaign.report"],lotCode="DOSSIER-"+key;
 for(const uid of [actorUid,"OTHER"]){
  data.set(root+"/campaignMandates/"+uid,{...data.get(path),actorUid:uid,mandateId:uid,actions:["report"],lots:[lotCode]});
  data.set("staffAccess/"+uid,{...data.get("staffAccess/"+actorUid),scopes});
  data.set("governanceMandates/"+uid,{...data.get(mandate),holderUid:uid,scopes});
 }
 const date="2026-12-21",source="SHA256 "+"a".repeat(64),hash="SHA256 "+"b".repeat(64);
 const objective=[lotCode,date,source,"SUIVI-"+key,date].join(" / ");
 const [lotId,replyId,proofId,reviewId]=["DOSSIER","SUIVI","PREUVE","AVIS"].map((k,i)=>{
  const code=k+"-"+key,id=date+"_"+code;
  data.set(root+"/milestones/"+id,{code,date,source:[source,source,hash,"REF PV"][i],objective:i===3?objective+" / "+date+" / "+hash:objective,
    target:1,actual:i?1:0,createdBy:i===3?"OTHER":actorUid,createdAt:{toMillis:clock},response:"Action"});
  return id;
 });
 const check=()=>inspectCampaignReview({read:async k=>data.get(k),projectId,clock,lotId,replyId,proofId,reviewId,
   ...campaignSources({clock,originals:{get:async()=>null}})});
 assert.deepEqual(await check(),{mandates:true,institutional:false});
 const grant=data.get(path);
 for(const change of [{lots:[]},{revoked:true},{endsAt:clock()},{startsAt:clock()+1}]){
  data.set(path,{...grant,...change});assert.equal((await check()).mandates,false);
 }
 data.set(path,grant);data.get(root+"/milestones/"+reviewId).createdBy=actorUid;
 assert.equal((await check()).mandates,false);
});
