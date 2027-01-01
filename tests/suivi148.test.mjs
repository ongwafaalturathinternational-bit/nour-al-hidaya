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
