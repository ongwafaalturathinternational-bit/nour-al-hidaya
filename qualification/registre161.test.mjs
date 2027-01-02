import assert from "node:assert/strict";
import {confronter} from "./attestations160.mjs";
const until=Date.now()+50000,roles=["prepare","validate","control"];
const sessions=roles.map((role,i)=>({uid:"F"+i,key:"K",role,until,current:()=>true,credentials:()=>({identity:"F"+i})}));
const providers={attest:()=>true,identity:uid=>({uid,emailVerified:true,claims:{auth_time:1,exp:Math.floor(until/1000)}}),
 account:uid=>({uid,emailVerified:true,validSince:0,disabled:false}),
 readStaff:(uid,scope)=>({uid,scope,role:sessions.find(s=>s.uid===uid).role,active:true,testOnly:true,start:1,stop:until,
 scopes:[["finance.manage"],["finance.validate"],["finance.control.read","finance.control.observe"]][+uid[1]]})};
let changed=false;
const check=()=>confronter(sessions,{...providers,readStaff:(uid,k)=>{
 const g=providers.readStaff(uid,k);
 if(uid==="F2")changed=true;
 return changed&&uid==="F0"?{...g,stop:until-5000}:g;
}});
await assert.rejects(check());
assert.equal((await confronter(sessions,providers)).autorisation,false);
console.log("R01/02 · réduction de durée pendant le prévol détectée");
