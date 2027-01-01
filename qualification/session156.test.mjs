import {sessionPort} from './session156.mjs';
import {liaison} from './liaison-finance.mjs';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
const path=join(mkdtempSync(join(tmpdir(),"session156-")),"work.db");
const key="TEST",uid="TEST-A",role="prepare",until=Date.now()+60000;
const providers={attest:async x=>x===true,identity:async value=>({uid:value,emailVerified:true,claims:{auth_time:1,exp:Math.floor(until/1000)}}),
 account:async uid=>({uid,disabled:false,emailVerified:true,validSince:0}),
 readStaff:async uid=>({uid,scope:key,role,testOnly:true,active:true,start:0,stop:until,scopes:["finance.manage"]})};
let identity=uid,application=true;
const open=()=>liaison(path,providers),a=open(),b=open(),db=new DatabaseSync(path);
db.prepare("INSERT INTO mandates VALUES(?,?,?,0,?,1)").run(uid,key,role,until);
const bind=(r,opts={})=>sessionPort(r,{uid,key,role,until,current:()=>true,credentials:async()=>({identity,application}),...opts});
const bytes=Buffer.concat([Buffer.from("WATB1"),Buffer.alloc(60)]);
const first=await bind(a).commit({id:randomUUID(),base:"",bytes});
const device=bind(b);
assert.equal((await device.pull()).id,first.id);
identity="TEST-B";await assert.rejects(device.list());assert(!device.live());identity=uid;
application=false;await assert.rejects(bind(a).pull());application=true;
await assert.rejects(bind(a,{until:1}).list());
assert.equal(bind(a,{role:"control"}).pull,undefined);
const pending=bind(b);db.prepare("UPDATE mandates SET active=0").run();
await assert.rejects(pending.commit({id:randomUUID(),base:first.id,bytes}));
assert(!pending.live());assert.equal(db.prepare("SELECT count(*) n FROM revisions").get().n,1);
db.close();a.close();b.close();console.log("V156 · deux connexions SQLite, identité liée, attestation, expiration et retrait OK");
