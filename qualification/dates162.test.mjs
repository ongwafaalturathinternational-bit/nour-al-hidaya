import assert from "node:assert/strict";
import {calendrierPrive} from "./source158.mjs";
const clock=()=>Date.parse("2027-01-01"),scope="learning.groups.read";
const g={testOnly:true,mentor:"M",learner:"L",role:"parrain",mandate:"A",assignment:"R",enrollment:"E",beneficiary:"B",group:"G",period:"T",program:"P",structure:"S",active:true,approved:true,revoked:false,start:clock(),end:Date.parse("2027-02-01")};
const consent={...g,purpose:"calendar",end:Date.parse("2027-01-22T12:00:00Z")};
const assignment={active:true,assignmentId:"R",scopeGrants:[scope],validFrom:null,validUntil:null,groupIds:["G"],structureIds:["S"],programIds:["P"]};
const docs={
 "learningEnrollments/E":{beneficiaryId:"B",programId:"P",structureId:"S",groupId:"G",periodId:"T",status:"active"},
 "learningStructures/S":{name:"Test",type:"mosque",status:"active"},
 "learningGroups/G":{name:"Test",status:"active",structureId:"S",periodId:"T",programId:"P"},
 "programs/P":{status:"active"},"staffAccess/M":{role:g.role,testOnly:true,active:true,scopes:[scope]},
 "learningStaffAssignments/M":{active:true,assignments:[assignment]}
};
const encode=v=>v===null?{nullValue:null}:typeof v==="number"?{integerValue:String(v)}:typeof v==="boolean"?{booleanValue:v}:typeof v==="string"?{stringValue:v}:Array.isArray(v)?{arrayValue:{values:v.map(encode)}}:{mapValue:{fields:Object.fromEntries(Object.entries(v).map(([k,x])=>[k,encode(x)]))}};
let live=true;
const store={getDocument:async(c,k)=>({name:"projects/wat-connect-staging/databases/(default)/documents/"+c+"/"+k,...encode(docs[c+"/"+k]).mapValue})};
Object.assign(g,{consentRef:"C",consentRevision:2});
docs["learningConsentProofs/C"]=Object.assign(consent,{verifiedBy:"X",status:"verified",revision:2,expiresAt:new Date(consent.end).toISOString()});
let user="M",attested=true;
const proof={attest:async()=>attested,identity:async()=>({uid:user,emailVerified:true,claims:{auth_time:1,exp:clock()/1000+60}}),account:async uid=>({uid,emailVerified:true,validSince:0,disabled:false})};
import {datesProposees} from "./depositaire159.mjs";
const slot={date:"2027-01-05",assignment:"R",group:"G",enrollment:"E",consentRevision:2,active:true,cancelled:false};
const trusted={approvedLink:()=>g,current:()=>live};
const dates=datesProposees("M",trusted,await calendrierPrive(process.argv[2],{proof,db:{runRegistrationTransaction:f=>f(store)},...trusted,credentials:()=>({})},clock));
const days=["2027-01-05","2027-01-06","2027-01-07"];
g.appointments=[slot,{...slot,date:days[1],cancelled:true}];
assert.deepEqual(await dates(days),[days[0]]);
for(const change of [{group:"X"},{enrollment:"X"},{assignment:"X"},{consentRevision:1}]){
 g.appointments=[{...slot,...change}];assert.deepEqual(await dates(days),[]);
}
g.appointments=[slot,slot];await assert.rejects(dates(days));
console.log("R06 · seules les dates proposées et compatibles avec le mandat sont restituées");
