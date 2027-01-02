import assert from "node:assert/strict";
import {confronter} from "./attestations160.mjs";
const until=Date.now()+50000,roles=["prepare","validate","control"];
const sessions=roles.map((role,i)=>({uid:"F"+i,key:"K",role,until,current:()=>true,credentials:()=>({identity:"F"+i})}));
const providers={attest:()=>true,identity:uid=>({uid,emailVerified:true,claims:{auth_time:1,exp:Math.floor(until/1000)}}),
 account:uid=>({uid,emailVerified:true,validSince:0,disabled:false}),
 readStaff:(uid,scope)=>({uid,scope,role:sessions.find(s=>s.uid===uid).role,active:true,testOnly:true,start:1,stop:until,
 scopes:[["finance.manage"],["finance.validate"],["finance.control.read","finance.control.observe"]][+uid[1]]})};
const r=await confronter(sessions,providers);
assert.deepEqual(Object.keys(r),["roles","instant","autorisation"]);assert.equal(r.autorisation,false);
for(const change of [{key:"K2"},{role:"control"},{uid:"F2"}])await assert.rejects(confronter([{...sessions[0],...change},...sessions.slice(1)],providers));
await assert.rejects(confronter(sessions,{...providers,readStaff:(uid,k)=>{
 if(uid==="F2")sessions[0].current=()=>false;
 return providers.readStaff(uid,k);
}}));
console.log("Prévol sans écritures · refus du cumul de rôles, périmètre divergent et retrait pendant le contrôle OK");
