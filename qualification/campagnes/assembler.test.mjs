import assert from 'node:assert/strict';
import {test} from './pieces-fictives.mjs';
import {assembler} from './assembler.mjs';
const input=test();
for(const k of ["dossier.json","isolement","pvPurgeFictive","application","hebergeur","ci","sauvegardes"]){
 const data=JSON.parse(input.get(k));
 for(const f of ["paquet","preuves","isolement","observations","pieces"])delete data[f];
 input.set(k,Buffer.from(JSON.stringify(data)));
}
const run=()=>assembler(k=>input.get(k));
const result=run();
assert.equal(result.required.size,22);
assert.equal(result.docs.size,7);
assert.equal(JSON.parse(input.get("dossier.json")).preuves,undefined);
const pv=JSON.parse(input.get("pvPurgeFictive"));
input.set("pvPurgeFictive",Buffer.from(JSON.stringify({...pv,isolement:"0".repeat(64)})));
assert.throws(run,/contradictoire/);
input.set("pvPurgeFictive",Buffer.from(JSON.stringify(pv)));
input.delete("hebergeur-recherche");
assert.throws(run);
console.log("Assemblage hors ligne · entrées intactes, contradiction et pièce absente bloquées");
