import assert from "node:assert/strict";
import {bornerSession} from "./conservation158.mjs";
import {sessionPort} from "./session156.mjs";
const now=Date.now(),p={testOnly:true,scope:"D",role:"prepare",uid:"A",active:true,approved:true,revoked:false,revision:1,reference:"RECETTE",start:now-5000,revisionsUntil:now+80000,receiptsUntil:now+90000,auditUntil:now+85000,originalsUntil:now+60000,encryptedOriginals:true};
const host={uid:"A",role:"prepare",key:"D",until:now+120000,current:()=>true,credentials:async()=>({}),retention:()=>p};
assert.equal(bornerSession(host).until,p.originalsUntil);
for(const [k,v] of [["encryptedOriginals",false],["auditUntil",now-100],["scope","X"],["approved",false],["receiptsUntil",undefined]]){
 const old=p[k];p[k]=v;assert.throws(()=>bornerSession(host),/denied/);p[k]=old;
}
const port=sessionPort({read:async()=>{p.revision++;return {bytes:new Uint8Array([1])}}},bornerSession(host));
await assert.rejects(port.pull(),/operation_unconfirmed/);
p.revision--;assert.equal(port.live(),false);
console.log("R01/R02 · refus hors périmètre, échéance la plus courte et changement en cours de lecture OK");
