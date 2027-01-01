import assert from "node:assert/strict";
import {calendrierSousMandat} from "./accompagnement157.mjs";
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
const encode=v=>v===null?{nullValue:null}:typeof v==="boolean"?{booleanValue:v}:typeof v==="string"?{stringValue:v}:Array.isArray(v)?{arrayValue:{values:v.map(encode)}}:{mapValue:{fields:Object.fromEntries(Object.entries(v).map(([k,x])=>[k,encode(x)]))}};
let live=true;
const store={getDocument:async(c,k)=>({name:"projects/wat-connect-staging/databases/(default)/documents/"+c+"/"+k,...encode(docs[c+"/"+k]).mapValue})};
const calendar=await calendrierSousMandat(process.argv[2],async()=>({uid:"M",store,link:g,consent,expires:clock()+60000,attested:true,verified:true,current:()=>live}),clock);
const dates=["2027-01-16","2027-01-22","2027-02-11","2027-01-16"];
for(const role of ["parrain","marraine"]){
 docs["staffAccess/M"].role=g.role=role;
 assert.deepEqual(await calendar(dates),["2027-01-16"]);
}
for(const [obj,k,v] of [[consent,"revoked",true],[consent,"learner","Y"],[assignment,"groupIds",["Q"]],[g,"period","X"],[assignment,"validUntil","2027-01-01T00:00:00Z"]]){
 const before=obj[k];obj[k]=v;await assert.rejects(calendar(dates),/indisponible/);obj[k]=before;
}
live=false;await assert.rejects(calendar(dates),/indisponible/);
console.log("Calendrier privé · rôles, mandat, période, consentement, changement de groupe et retrait OK");
