import {liensPrives} from "./devoirs160.mjs";
import {mkdtempSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
const path=join(mkdtempSync(join(tmpdir(),"devoirs-")),"decision");
const start=Date.now()-1000,end=start+60000;
const flags={start,end,testOnly:true,approved:true,active:true,revoked:false};
const links=["A","B"].map(k=>({...flags,teacher:"T",learner:k,group:"G"+k,enrollment:"E"+k,mandate:"M"+k,
 beneficiary:"B"+k,program:"P",period:"X",structure:"S",assignment:"R",lesson:"1",privateDraft:"NE PAS SORTIR",
 permissions:{apprenant:["liste","remettre"],formateur:["liste","attribuer"]}}));
let live=true;
function fixture(){
 const bytes=JSON.stringify({...flags,links,environment:"wat-connect-staging",purpose:"homework"});
 writeFileSync(path,bytes,{mode:0o600});
 return liensPrives({path,digest:createHash("sha256").update(bytes).digest("hex"),approved:()=>live});
}
const port=fixture();
assert.equal((await port.approvedLinks("T")).length,2);
const rows=await port.approvedLinks("A");
assert.equal(rows.length,1);assert.equal(rows[0].group,"GA");assert(!("privateDraft" in rows[0]));
await assert.rejects(port.approvedLinks("inconnu"));
live=false;await assert.rejects(port.approvedLinks("T"));live=true;
links[1].beneficiary=links[0].beneficiary;assert.throws(fixture);
links[1].beneficiary="BB";links[0].permissions.apprenant.push("publier");assert.throws(fixture);
console.log("Mandats privés · périmètre individuel, retrait, données minimales, collision et rôle interdit OK");
