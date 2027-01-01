import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import assert from "node:assert/strict";
import test from "node:test";
const s=readFileSync("lib/wat-pilotage.js","utf8");
const cut=(a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
const {gapFollowups}=runInNewContext(cut("  const campaignEntry","  function campaignSummary")+";({gapFollowups})",{ui:x=>x});
const lot={code:"DOSSIER-"+"A".repeat(20),source:"SHA256 "+"a".repeat(64),target:1,actual:0,risk:"",date:"2027-01-02"};
const follow=(date,actual,extra={})=>({code:"SUIVI-"+"A".repeat(20),source:lot.source,target:1,actual,risk:"x",response:"Responsable (fonction) : magasinier",date,...extra});
const state=(...e)=>gapFollowups([lot,...e])[0].state;
test("Écart : sans responsable, en cours, clos",()=>{
  assert.equal(state(),"unassigned");
  assert.equal(state(follow("2027-01-03",0)),"open");
  assert.equal(state(follow("2027-01-03",0),follow("2027-01-04",1)),"closed");
});
test("Un suivi antérieur ou d’une autre source ne clôt pas l’écart",()=>{
  assert.equal(state(follow("2027-01-01",1)),"unassigned");
  assert.equal(state(follow("2027-01-03",1,{source:"SHA256 "+"b".repeat(64)})),"unassigned");
  assert.equal(gapFollowups([{...lot,actual:1}]).length,0);
});
test("V150 · Pièce limitée au dernier suivi du constat, doublons et réouverture",()=>{
 const {gapEvidence,proofKey,findings}=runInNewContext(cut("  const campaignEntry","  function campaignSummary")+";({gapEvidence,proofKey,findings})",{ui:x=>x});
 const h=follow("2027-01-03",1);
 const p={code:"PREUVE-"+lot.code.slice(8),objective:proofKey(lot,h),source:"SHA256 "+"b".repeat(64),response:"PV interne",date:h.date,target:1,actual:1};
 const state=(...more)=>gapEvidence([lot,h,...more])[0];
 assert.equal(state().documented,false);
 assert.equal(state(p).documented,true);
 assert.match(findings([lot,h,p]),/unique .*1 \/ 0 · Avis distincts .* 0$/);
 assert.equal(state({...p,date:"2027-01-01"}).documented,false);
 assert.equal(state({...p,objective:"autre constat"}).documented,false);
 assert.equal(state(p,{...p,code:"PREUVE-"+"B".repeat(20)}).documented,false);
 const again=state(p,follow("2027-01-04",0));
 assert.equal(again.documented,false);assert.equal(again.history.length,2);
 assert.equal(state(p,follow("2027-01-04",1)).documented,false);
});
test("V152 · avis indépendant lié au constat et à sa preuve, invalidé après réouverture",()=>{
 const {gapReviews,proofKey}=runInNewContext(cut("  const campaignEntry","  function campaignSummary")+";({gapReviews,proofKey})",{ui:x=>x});
 const l={...lot,createdBy:"terrain"},h=follow("2027-01-03",1,{createdBy:"a"});
 const p={...h,createdBy:"b",code:"PREUVE-"+l.code.slice(8),objective:proofKey(l,h),source:"SHA256 "+"c".repeat(64)};
 const r={...p,code:"AVIS-"+l.code.slice(8),createdBy:"c",source:"REF TEST",objective:gapReviews([l,h,p])[0].cases[0].objective};
 const n=(v,...more)=>gapReviews([l,h,p,v,...more])[0].cases[0]?.history.length||0;
 assert.equal(n(r),1);
 for(const createdBy of ["terrain","a","b",null])assert.equal(n({...r,createdBy}),0);
 assert.equal(n({...r,objective:"autre"}),0);
 assert.equal(n(r,follow("2027-01-04",0)),0);
});
test("V155 · dernier état uniquement, y compris après remplacement de la preuve",async()=>{
 const {currentCampaignChain}=await import("../workers/field-api/src/campaign-staging-store.mjs");
 const {gapReviews,proofKey,currentReview,reviewRequest}=runInNewContext(cut("  const campaignEntry","  function campaignSummary")+";({gapReviews,proofKey,currentReview,reviewRequest})",{ui:x=>x});
 const l={...lot,createdBy:"t"},h=follow("2027-01-03",1,{createdBy:"r"});
 const p={...h,code:"PREUVE-"+l.code.slice(8),objective:proofKey(l,h),source:"SHA256 "+"c".repeat(64)};
 const r={...p,code:"AVIS-"+l.code.slice(8),source:"REF TEST",createdBy:"a",objective:gapReviews([l,h,p])[0].cases[0].objective};
 const rows=[l,h,p,r].map(s=>({...s,id:s.date+"_"+s.code}));
 const g=gapReviews(rows)[0],request=reviewRequest("P",g,currentReview(rows,g));
 assert.equal(request.proofId,rows[2].id);
 const check=list=>currentCampaignChain(list,rows.map(s=>s.id),p.source,r.source);
 assert(check(rows));
 for(const row of rows){
  const next=[...rows,{...row,source:"REF XX",date:"2027-01-05",id:"2027-01-05_"+row.code}];
  assert(!check(next));assert.notEqual(currentReview(next,gapReviews(next)[0])?.review,rows[3]);
 }
});

test("V157 · associer les octets du dernier constat à la dépense dans la transaction privée",async()=>{
 const {matchReviewedPurchase}=await import("../workers/field-api/src/campaign-staging-store.mjs");
 const invoiceHash="b".repeat(64);
 const bytes=Buffer.from(JSON.stringify({projectId:"P",stockHash:"a".repeat(64),expense:"D",amountXof:70,invoiceHash}));
 const source="SHA256 "+Buffer.from(await crypto.subtle.digest("SHA-256",bytes)).toString("hex");
 const purchase={projectId:"P",type:"depense",status:"validee",amount:70,evidenceRef:"SHA256:"+invoiceHash};
 const check=(change={},raw=bytes)=>matchReviewedPurchase(async path=>{
  assert.equal(path,"financeTransactions/D");return {...purchase,...change};
 },"P",{...lot,source},raw);
 assert.equal(await check(),true);
 for(const delta of [{amount:71},{projectId:"Q"},{status:"soumise"},{evidenceRef:""}])assert.equal(await check(delta),false);
 assert.equal(await check({},Buffer.concat([bytes,Buffer.from(" ")])),false);
});
