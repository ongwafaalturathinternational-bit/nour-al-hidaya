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
