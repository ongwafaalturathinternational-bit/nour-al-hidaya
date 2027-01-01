import assert from "node:assert/strict";
import {restitution} from "./restitution158.mjs";
const end=Date.now()+60000,root=process.argv[2];
const g={approved:true,testOnly:true,active:true,revoked:false,teacher:"T",learner:"L",enrollment:"E",group:"G",lesson:"1",mandate:"M",start:0,end,permissions:{apprenant:["liste"]}};
const origin="https://wat-connect-staging.ongwafaalturathinternational.workers.dev";
const key=JSON.stringify(["recette","G","E","1","T","L","M"]);
let calls=0,after=()=>{},disabled=false;
const run=await restitution(root,{
 proof:{attest:async()=>true,identity:async()=>({uid:"L",emailVerified:true,claims:{auth_time:10,exp:Math.floor(end/1000)}}),
 account:async uid=>({uid,emailVerified:true,validSince:1,disabled})},
 readMandates:async()=>[g],
 trial:{keys:new Set([key]),enter:async()=>{},mutate:async()=>{},end,target:k=>k},
 namespace:{get:()=>({fetch:async()=>{calls++;after();return Response.json({items:[{id:"fictif"}]})}})}
});
const read=async()=>run(new Request(origin+"/api/learning/homework/session",{method:"POST",headers:{origin,"content-type":"application/json",authorization:"Bearer fictif","x-firebase-appcheck":"fictif"},body:JSON.stringify({role:"apprenant"})}));
assert.equal((await read()).status,200);
for(const change of [()=>{g.revoked=true},()=>{disabled=true},()=>{g.group="B"}]){
 after=change;const r=await read();assert.equal(r.status,403);assert.deepEqual(await r.json(),{});
 g.revoked=false;disabled=false;g.group="G";
}
assert.equal(calls,4);
console.log("R06 · refus après retrait ou changement pendant la restitution, sans rejeu OK");
