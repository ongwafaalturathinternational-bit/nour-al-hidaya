import {sourceMentor,sourcePrivee} from "./depositaire159.mjs";
import {bornerSession} from "./conservation158.mjs";
import {mkdtempSync,writeFileSync,chmodSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
const path=join(mkdtempSync(join(tmpdir(),"preuve159-")),"decision");
const base={active:true,approved:true,revoked:false,environment:"wat-connect-staging",testOnly:true,start:Date.now()-5000};
let active=true;
function pin(fields){
 const bytes=JSON.stringify({...base,...fields});
 writeFileSync(path,bytes,{mode:0o600});
 return {path,digest:createHash("sha256").update(bytes).digest("hex"),approved:()=>active};
}
const host={uid:"M",current:()=>true},until=Date.now()+60000;
const source=pin({mentor:"M",learner:"L",role:"marraine",purpose:"calendar",consentRevision:1,end:until});
const reader=sourceMentor(host,source);
assert.equal(reader.approvedLink("M").learner,"L");assert.throws(()=>reader.approvedLink("X"));
assert.throws(()=>sourcePrivee(source,"finance")());
pin({purpose:"calendar",mentor:"M",learner:"Y"});assert(!reader.current());
const finance=pin({uid:"M",scope:"D",role:"control",purpose:"finance",reference:"REC",revision:2,
 revisionsUntil:until,originalsUntil:until,auditUntil:until,receiptsUntil:until});
const session=bornerSession({...host,until,key:"D",role:"control",retention:sourcePrivee(finance,"finance")});
assert(session.current());active=false;assert(!session.current());active=true;assert(!session.current());
chmodSync(path,0o644);assert.throws(()=>sourcePrivee(finance,"finance")());
console.log("Décision locale liée au périmètre, remplacement, retrait et permissions OK");
