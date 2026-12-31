import {liaison} from './liaison-finance.mjs';
import {mkdtempSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {DatabaseSync} from 'node:sqlite';
import {randomUUID,createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const path=join(mkdtempSync(join(tmpdir(),"liaison-")),"registre.db");
const key="TEST",now=Math.floor(Date.now()/1000);
const grants={A:["finance.manage"],V:["finance.validate"],C:["finance.control.read"]};
let validSince=now-1;
const providers={
 attest:async proof=>proof===true,
 identity:uid=>({uid,emailVerified:true,claims:{auth_time:now,exp:now+120}}),
 account:uid=>({uid,emailVerified:true,disabled:false,validSince}),
 readStaff:uid=>({uid,scope:key,start:0,stop:Date.now()+60000,testOnly:true,active:true,scopes:grants[uid]})
};
const open=()=>liaison(path,providers),session=identity=>({identity,application:true});
let app=open();
const db=new DatabaseSync(path);
for(const [id,role] of [["A","prepare"],["V","validate"],["C","control"]])db.prepare("INSERT INTO mandates VALUES(?,?,?,0,?,1)").run(id,key,role,Date.now()+60000);
const row=await app.commit(session("A"),{key,id:randomUUID(),base:"",bytes:Buffer.concat([Buffer.from("WATB1"),Buffer.alloc(50)])});
await app.review(session("V"),row,"validate");
const obs={code:"piece",proof:createHash("sha256").update("annexe fictive").digest("hex")};
await assert.rejects(app.review(session("C"),row,"control",obs),/denied/);
grants.C.push("finance.control.observe");
validSince=now+1;
await assert.rejects(app.review(session("C"),row,"control",obs),/denied/);
validSince=now;
await app.review(session("C"),row,"control",obs);
app.close();app=open();
const summary=await app.read(session("V"),key,"validate");
assert.equal(summary.observation.code,obs.code);
assert.equal(summary.observation.proof,obs.proof);
assert.equal(summary.bytes,undefined);
await assert.rejects(app.review(session("C"),row,"control",{...obs,code:"solde"}),/collision/);
assert.equal(db.prepare("SELECT count(*) n FROM observations").get().n,1);
app.close();db.close();
console.log("OK • observation durable, portée de contrôle, ancienneté de session et refus de substitution");
