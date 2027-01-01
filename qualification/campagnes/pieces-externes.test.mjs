import assert from 'node:assert/strict';
import {comparer} from './pieces-externes.mjs';
import {test} from './pieces-fictives.mjs';
const files=test();
assert.equal(comparer(name=>files.get(name)).liens.length,19);
for(const k of ["sorties","hebergeur-nonCollecte","ci-avant","sauvegardes-restauration"]){
 assert.throws(()=>comparer(name=>name===k?Buffer.from("substitution"):files.get(name)));
}
console.log("19 pièces liées et substitutions refusées");
