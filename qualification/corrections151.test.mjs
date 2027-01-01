import {openRegister} from "./registre121.mjs";
import {DatabaseSync} from "node:sqlite";
import {randomUUID} from "node:crypto";
import {mkdtempSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import assert from "node:assert/strict";
const path=join(mkdtempSync(join(tmpdir(),"corrections-")),"test.db");
const register=openRegister(path,async uid=>({uid,attested:true,verified:true,testOnly:true,until:Date.now()+60000}));
const db=new DatabaseSync(path),key="TEST";
for(const uid of ["prepare","validate","control","other"])db.prepare("INSERT INTO mandates VALUES(?,?,?,0,?,1)").run(uid,key,uid==="other"?"prepare":uid,Date.now()+60000);
let top;
async function push(uid){
 top=await register.commit(uid,{key,base:top?.id||"",id:randomUUID(),bytes:Buffer.concat([Buffer.from("WATB1"),Buffer.alloc(55,1)])});
}
for(let i=0;i<22;i++){
 await push(i?"prepare":"other");
 await register.review("validate",top,"validate");
 await register.review("control",top,"control",{code:"piece",proof:"a".repeat(64)});
}
const read=cursor=>register.corrections("prepare",key,cursor);
const first=await read();assert.equal(first.items.length,20);
assert.equal(first.items[0].canAnswer,false);
assert.deepEqual((await read(first.cursor)).items.map(x=>x.seq),[2]);
assert.doesNotMatch(JSON.stringify(first),/actor|bytes|proof|aaaaa{20}/);
for(const uid of ["other","control","validate"])await assert.rejects(register.corrections(uid,key));
await push("prepare");
await assert.rejects(read(first.cursor),/stale/);
const {items,revision}=await read();
assert(items[0].canAnswer);
await register.respond("prepare",revision,items[0].id,"b".repeat(64),"answered");
const after=await read();assert.equal(after.items[0].state,"answered");assert.equal(after.items[0].canAnswer,false);
await register.review("validate",top,"validate");
assert.equal((await read()).items[1].canAnswer,false);
register.close();db.close();
console.log("File de réponse · auteur, pagination, révision, état et séparation OK");
