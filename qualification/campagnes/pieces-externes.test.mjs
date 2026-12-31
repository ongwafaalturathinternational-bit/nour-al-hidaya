import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {comparer} from './pieces-externes.mjs';
function test(changes={},override={},externes=true){
 const files=new Map();
 const add=(k,doc)=>{
  const b=Buffer.from(JSON.stringify(doc));files.set(k,b);
  return createHash("sha256").update(b).digest("hex");
 };
 const scenario='C8-TX-01',temoin='R-003',trace='a'.repeat(64);
 const paquet=add("paquet","fictif");
 const pieces=(prefix,names)=>externes?Object.fromEntries(names.map(n=>[n,add(prefix+n,prefix+n)])):undefined;
 const isolement=add("isolement",{scenario,paquet,pieces:pieces("",["cloisonnement","sorties","destinations"]),stockageDedie:true,donneesFictives:true,accesProduction:false,sortiesBloquees:true,secretsReels:false,...override});
 const observations={},retentionHeures={application:168,hebergeur:0,ci:1,sauvegardes:0};
 for(const [canal,h] of Object.entries(retentionHeures)){
  observations[canal]=add(canal,{canal,trace,isolement,pieces:pieces(canal+"-",["parametres","recherche","restauration",h?"avant":"nonCollecte"]),restaurationPossible:false,collecte:h>0,avant:h?1:0,apres:0,debut:new Date(100).toISOString(),fin:new Date((h||1)*3600000).toISOString(),...changes[canal]});
 }
 const pvPurgeFictive=add("pvPurgeFictive",{creation:new Date(0).toISOString(),scenario,temoin,trace,isolement,observations});
 const preuves={paquet,isolement,pvPurgeFictive,mandat:add("mandat","désignation fictive"),gratuité:add("gratuité","simulation")};
 if(changes.alteration)files.set("mandat",Buffer.from("autre"));
 const d={scenario,temoin,operateur:"R-001",valideur:"R-002",preuves,retentionHeures,fictif:true,coutFCFA:0,montantReel:0,production:false};
 if(externes){add("dossier.json",d);return files}

}

const files=test();
assert.equal(comparer(name=>files.get(name)).liens.length,19);
for(const k of ["sorties","hebergeur-nonCollecte","ci-avant","sauvegardes-restauration"]){
 assert.throws(()=>comparer(name=>name===k?Buffer.from("substitution"):files.get(name)));
}
console.log("19 pièces liées et substitutions refusées");
