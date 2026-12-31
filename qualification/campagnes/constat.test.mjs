import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {constater} from './constat.mjs';
function test(changes={},override={}){
 const files=new Map();
 const add=(k,doc)=>{
  const b=Buffer.from(JSON.stringify(doc));files.set(k,b);
  return createHash("sha256").update(b).digest("hex");
 };
 const scenario='C8-TX-01',temoin='R-003',trace='a'.repeat(64);
 const paquet=add("paquet","fictif");
 const isolement=add("isolement",{scenario,paquet,stockageDedie:true,donneesFictives:true,accesProduction:false,sortiesBloquees:true,secretsReels:false,...override});
 const observations={},retentionHeures={application:168,hebergeur:0,ci:1,sauvegardes:0};
 for(const [canal,h] of Object.entries(retentionHeures)){
  observations[canal]=add(canal,{canal,trace,isolement,restaurationPossible:false,collecte:h>0,avant:h?1:0,apres:0,debut:new Date(100).toISOString(),fin:new Date((h||1)*3600000).toISOString(),...changes[canal]});
 }
 const pvPurgeFictive=add("pvPurgeFictive",{creation:new Date(0).toISOString(),scenario,temoin,trace,isolement,observations});
 const preuves={paquet,isolement,pvPurgeFictive,mandat:add("mandat","désignation fictive"),gratuité:add("gratuité","simulation")};
 if(changes.alteration)files.set("mandat",Buffer.from("autre"));
 return constater({scenario,temoin,operateur:"R-001",valideur:"R-002",preuves,retentionHeures,fictif:true,coutFCFA:0,montantReel:0,production:false},name=>files.get(name));
}
assert.equal(test().observations.length,4);
for(const c of [{application:{fin:new Date(168*3600000+1).toISOString()}},{ci:{apres:1}},{hebergeur:{collecte:true}},{sauvegardes:{restaurationPossible:true}},{ci:{trace:"inconnue"}},{alteration:true}])assert.throws(()=>test(c));
assert.throws(()=>test({},{accesProduction:true}));
console.log("OK • constat fictif et sept refus");
