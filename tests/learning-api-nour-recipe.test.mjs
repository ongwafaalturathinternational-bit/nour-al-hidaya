import test from "node:test";
import assert from "node:assert/strict";
import {recipeAgent,recipeReviewer,recipePrefix,recipeEnrollmentId,recipeWriteAllowed,recipeSubjectAllowed,authorizeLearningGroup} from "../workers/learning-api/src/learning-authorization.js";
import {captureLearningConsent,verifyLearningConsent} from "../workers/learning-api/src/consent-workflow.js";
import {submitAssistedIntake} from "../workers/learning-api/src/registration-service.js";
import {createIntakeConsentReader} from "../workers/learning-api/src/intake-consent.js";
import {decideLearningAdmission} from "../workers/learning-api/src/admission-service.js";
const groupId=recipePrefix+"-GROUPE", programId=recipePrefix+"-PROGRAMME", structureId=recipePrefix+"-STRUCTURE",periodId=recipePrefix+"-PERIODE";
const perimeter={groupId,programId,structureId,periodId};
const now=new Date();
const config={environment:"staging",firebaseProjectId:"wat-connect-staging"};
const agentScopes=["learning.beneficiaries.create","learning.beneficiaries.consent.capture"];
const reviewerScopes=["learning.beneficiaries.consent.verify","learning.enrollments.decide"];
function encode(v) {
  if(v instanceof Date)return {timestampValue:v.toISOString()};
  if(v===null)return {nullValue:null};
  if(typeof v==="string")return {stringValue:v};
  if(typeof v==="boolean")return {booleanValue:v};
  if(typeof v==="number")return {integerValue:String(v)};
  if(Array.isArray(v))return {arrayValue:{values:v.map(encode)}};
  return {mapValue:{fields:Object.fromEntries(Object.entries(v).map(([k,x])=>[k,encode(x)]))}};
}
const doc=fields=>({...encode(fields).mapValue,updateTime:new Date().toISOString()});
test("recipe restriction rejects wrong actor, scope, group, period and real email",()=>{
  assert.ok(recipeWriteAllowed(recipeAgent,agentScopes[0],perimeter));
  assert.ok(recipeWriteAllowed(recipeReviewer,reviewerScopes[1],perimeter));
  for(const wrong of [{groupId:"other"},{programId:"other"},{structureId:"other"},{periodId:"other"},{siteId:"other"}])assert.equal(recipeWriteAllowed(recipeAgent,agentScopes[0],{...perimeter,...wrong}),false);
  assert.equal(recipeWriteAllowed(recipeReviewer,agentScopes[0],perimeter),false);
  assert.equal(recipeWriteAllowed("other",reviewerScopes[1],perimeter),false);
  assert.equal(recipeWriteAllowed(recipeAgent,"learning.sessions.manage",perimeter),true);
  assert.equal(recipeWriteAllowed(recipeReviewer,"learning.sessions.manage",perimeter),false);
  assert.equal(recipeWriteAllowed(recipeAgent,"learning.attendance.manage",perimeter),false);
  assert.equal(recipeWriteAllowed(recipeAgent,"learning.attendance.manage",{...perimeter,enrollmentId:recipeEnrollmentId}),true);
  assert.equal(recipeWriteAllowed(recipeReviewer,"learning.attendance.manage",{...perimeter,enrollmentId:recipeEnrollmentId}),false);
  assert.equal(recipeWriteAllowed(recipeAgent,"learning.attendance.manage",{...perimeter,enrollmentId:"other"}),false);
  assert.equal(recipeWriteAllowed(recipeAgent,"learning.sessions.manage",{...perimeter,groupId:"other"}),false);
  assert.ok(recipeSubjectAllowed({displayName:"RECETTE NOUR A",email:"a@example.invalid"}));
  assert.equal(recipeSubjectAllowed({displayName:"RECETTE NOUR A",email:"a@gmail.com"}),false);
  assert.equal(recipeSubjectAllowed({displayName:"Nom réel"}),false);
});
test("consent → assisted intake → independent admission and replay with synthetic scope",async()=>{
  const docs=new Map();
  const put=(c,id,fields)=>docs.set(c+"/"+id,doc(fields));
  put("learningGroups",groupId,{name:"Groupe fictif",programId,structureId,periodId,status:"active"});
  put("programs",programId,{status:"active"});
  put("learningStructures",structureId,{name:"Structure fictive",type:"other",status:"active"});
  for(const [actor,scopes] of [[recipeAgent,agentScopes],[recipeReviewer,reviewerScopes]]){
    put("learningStaffAssignments",actor,{active:true,assignments:[{assignmentId:"fixture",active:true,scopeGrants:scopes,structureIds:[structureId],programIds:[programId],groupIds:[groupId],validFrom:new Date(now-60000).toISOString(),validUntil:new Date(+now+86400000).toISOString()}]});
  }
  const db={async getDocument(c,id){const d=docs.get(c+"/"+id);if(!d)throw Error("firestore_document_not_found");return d;},
    async commitDocuments(writes){for(const w of writes){const k=w.collection+"/"+w.id;if(w.operation==="create"){assert.ok(!docs.has(k));docs.set(k,doc(w.fields));}else{assert.ok(docs.has(k));docs.set(k,{...docs.get(k),fields:{...docs.get(k).fields,...doc(w.fields).fields}});}}},
    async runRegistrationTransaction(fn){return fn(db);}};
  const key=await crypto.subtle.importKey("raw",new Uint8Array(32).fill(7),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  const opts=uid=>({recipeWrite:true,firestore:db,registrationKey:key,now,assistedIntakeEnabled:true,resolveIntakeConsent:createIntakeConsentReader(key),
    authorizeStaff:async()=>({ok:true,principal:{uid}})});
  const request=new Request("https://example.invalid");
  const operationId=crypto.randomUUID(),displayName="RECETTE NOUR A";
  const captured=await captureLearningConsent(request,config,{groupId,displayName,operationId,evidenceId:recipePrefix+"-PREUVE-01"},opts(recipeAgent));
  assert.equal(captured.ok,true,JSON.stringify(captured));
  const intake={groupId,displayName,operationId,consentRef:captured.reference};
  assert.equal((await submitAssistedIntake(request,config,intake,opts(recipeAgent))).ok,false);
  const verify={groupId,displayName,reference:captured.reference,expiresAt:new Date(+now+3600000).toISOString()};
  assert.equal((await verifyLearningConsent(request,config,verify,opts(recipeAgent))).status,403);
  const verified=await verifyLearningConsent(request,config,verify,opts(recipeReviewer));
  assert.equal(verified.ok,true,JSON.stringify(verified));
  const inserted=await submitAssistedIntake(request,config,intake,opts(recipeAgent));
  assert.equal(inserted.ok,true,JSON.stringify(inserted));
  assert.equal((await submitAssistedIntake(request,config,intake,opts(recipeAgent))).enrollmentId,inserted.enrollmentId);
  assert.equal((await decideLearningAdmission(request,config,inserted.enrollmentId,{decision:"admit"},opts(recipeAgent))).status,403);
  const admitted=await decideLearningAdmission(request,config,inserted.enrollmentId,{decision:"admit"},opts(recipeReviewer));
  assert.equal(admitted.status,"active",JSON.stringify(admitted));
  assert.equal((await decideLearningAdmission(request,config,inserted.enrollmentId,{decision:"admit"},opts(recipeReviewer))).replayed,true);
  assert.equal((await decideLearningAdmission(request,config,inserted.enrollmentId,{decision:"reject"},opts(recipeReviewer))).status,409);
  const outside=await authorizeLearningGroup(request,config,agentScopes[0],groupId,{...opts(recipeAgent),resolveGroup:async()=>({...perimeter,periodId:"real"})});
  assert.equal(outside.error,"recipe_perimeter_denied");
});

test("pedagogical recipe rejects invalid input before any database write", async () => {
  const {scheduleLearningSession,recordLearningAttendance}=await import("../workers/learning-api/src/teaching-service.js");
  const request=new Request("https://example.invalid");
  const options={recipeWrite:true};
  const session={groupId,lesson:"RECETTE NOUR Coran",sessionDate:"2026-12-18",operationId:crypto.randomUUID()};
  assert.equal((await scheduleLearningSession(request,config,{...session,lesson:"Cours réel"},options)).status,400);
  assert.equal((await scheduleLearningSession(request,config,{...session,sessionDate:"2026-02-30"},options)).status,400);
  assert.equal((await scheduleLearningSession(request,config,{...session,operationId:"invalid"},options)).status,400);
  assert.equal((await recordLearningAttendance(request,config,"session",{enrollmentId:recipeEnrollmentId,operationId:crypto.randomUUID(),status:"unknown"},options)).status,400);
  assert.equal((await scheduleLearningSession(request,{...config,environment:"production"},session,options)).status,503);
});

test("pedagogical receipt, replay, duplicate protection and bounded history",async()=>{
  const {scheduleLearningSession,recordLearningAttendance,listLearningAttendance}=await import("../workers/learning-api/src/teaching-service.js");
  const docs=new Map();
  const scopeGrants=["learning.sessions.manage","learning.attendance.manage"];
  for(const actor of [recipeAgent,recipeReviewer])docs.set("learningStaffAssignments/"+actor,doc({active:true,assignments:[{assignmentId:"fixture",active:true,scopeGrants,structureIds:[structureId],programIds:[programId],groupIds:[groupId],validFrom:new Date(+now-60000).toISOString(),validUntil:new Date(+now+86400000).toISOString()}]}));
  const db={
    async getDocument(c,id){const d=docs.get(c+"/"+id);if(!d)throw Error("firestore_document_not_found");return d;},
    async commitDocuments(writes){for(const w of writes){const k=w.collection+"/"+w.id;assert.ok(!docs.has(k));docs.set(k,doc(w.fields));}},
    async runRegistrationTransaction(fn){return fn(db);},
    async listEnrollmentAttendance(id,cursor,limit){assert.equal(id,recipeEnrollmentId);assert.equal(cursor,null);assert.equal(limit,41);return [...docs].filter(([k])=>k.startsWith("learningAttendance/")).map(([k,v])=>({id:k.split("/")[1],fields:v.fields}));}
  };
  const key=await crypto.subtle.importKey("raw",new Uint8Array(32).fill(7),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  const opts=uid=>({recipeWrite:true,firestore:db,registrationKey:key,now,authorizeStaff:async()=>({ok:true,principal:{uid}}),
    resolveGroup:async()=>({...perimeter,siteId:null}),resolveEnrollment:async(_,id)=>({...perimeter,siteId:null,enrollmentId:id})});
  const request=new Request("https://example.invalid");
  const input={groupId,lesson:"RECETTE NOUR Coran",sessionDate:new Date(+now-86400000).toISOString().slice(0,10),operationId:crypto.randomUUID()};
  assert.equal((await scheduleLearningSession(request,config,input,opts(recipeReviewer))).status,403);
  const session=await scheduleLearningSession(request,config,input,opts(recipeAgent));
  assert.equal(session.ok,true,JSON.stringify(session));
  assert.equal((await scheduleLearningSession(request,config,input,opts(recipeAgent))).replayed,true);
  const attendance={enrollmentId:recipeEnrollmentId,operationId:crypto.randomUUID(),status:"present"};
  assert.equal((await recordLearningAttendance(request,config,session.id,{...attendance,enrollmentId:"other"},opts(recipeAgent))).status,403);
  assert.equal((await recordLearningAttendance(request,config,session.id,attendance,opts(recipeReviewer))).status,403);
  const recorded=await recordLearningAttendance(request,config,session.id,attendance,opts(recipeAgent));
  assert.equal(recorded.ok,true,JSON.stringify(recorded));
  assert.equal((await recordLearningAttendance(request,config,session.id,attendance,opts(recipeAgent))).replayed,true);
  assert.equal((await recordLearningAttendance(request,config,session.id,{...attendance,operationId:crypto.randomUUID()},opts(recipeAgent))).status,409);
  const history=await listLearningAttendance(request,config,recipeEnrollmentId,opts(recipeAgent));
  assert.deepEqual(history,{ok:true,records:[{sessionId:session.id,sessionDate:input.sessionDate,status:"present"}],after:null});
  assert.equal((await listLearningAttendance(request,config,recipeEnrollmentId,opts(recipeReviewer))).status,403);
  assert.equal((await listLearningAttendance(request,config,"other",opts(recipeAgent))).status,403);
  assert.equal((await listLearningAttendance(new Request("https://example.invalid?after=bad"),config,recipeEnrollmentId,opts(recipeAgent))).status,400);
  const keyPath="learningAttendance/"+recorded.id;
  const bad=docs.get(keyPath);bad.fields.groupId={stringValue:"outside"};
  assert.equal((await listLearningAttendance(request,config,recipeEnrollmentId,opts(recipeAgent))).status,503);
});


test("session register is paginated, read-only and protected by actual staff/recipe/assignment authorization",async()=>{
  const {listLearningSessions,scheduleLearningSession,recordLearningAttendance,listLearningAttendance}=await import("../workers/learning-api/src/teaching-service.js");
  const scopeGrants=["learning.sessions.manage","learning.attendance.manage"];
  const docs=new Map();
  const put=(c,id,fields)=>docs.set(c+"/"+id,doc(fields));
  for(const actor of [recipeAgent,recipeReviewer]){
    put("staffAccess",actor,{active:true,scopes:scopeGrants});
    put("learningStaffAssignments",actor,{active:true,assignments:[{assignmentId:"fixture",active:true,scopeGrants,structureIds:[structureId],programIds:[programId],groupIds:[groupId],validFrom:new Date(+now-60000).toISOString(),validUntil:new Date(+now+86400000).toISOString()}]});
  }
  const fields=doc({...perimeter,siteId:null,actorUid:recipeAgent,lesson:"RECETTE NOUR Coran",sessionDate:"2026-12-18",status:"scheduled"}).fields;
  const rows=Array.from({length:41},(_,i)=>({id:i.toString(16).padStart(64,"0"),fields}));
  const reads=[];
  let responseRows=rows;
  const db={
    async getDocument(c,id){const document=docs.get(c+"/"+id);if(!document)throw Error("firestore_document_not_found");return document;},
    async listGroupSessions(g,cursor,limit){reads.push({g,cursor,limit});return responseRows;},
    async runRegistrationTransaction(fn){return fn(db);},
    async commitDocuments(){assert.fail("unexpected write");},
  };
  const opts=(uid,extra={})=>({recipeWrite:true,firestore:db,now,
    verifyToken:async()=>({uid,emailVerified:true,claims:{auth_time:100}}),
    lookupAuthUser:async()=>({uid,disabled:false,emailVerified:true,validSince:0}),
    resolveGroup:async(_,id)=>({...perimeter,siteId:null,groupId:id}),
    resolveEnrollment:async(_,id)=>({...perimeter,siteId:null,enrollmentId:id,status:"active"}),...extra});
  const req=(query="",token=true)=>new Request("https://example.invalid"+query,{headers:token?{Authorization:"Bearer "+"a".repeat(30)}:{}});
  assert.equal((await listLearningSessions(req("",false),config,groupId,opts(recipeAgent))).status,401);
  assert.equal((await listLearningSessions(req(),config,groupId,opts(recipeReviewer))).status,403);
  assert.equal((await listLearningSessions(req(),config,"other",opts(recipeAgent))).status,403);
  assert.equal((await listLearningSessions(req("?after=bad"),config,groupId,opts(recipeAgent))).status,400);
  assert.equal((await listLearningSessions(req(),config,groupId,opts(recipeAgent,{recipeWrite:false}))).status,503);
  assert.equal((await listLearningSessions(req(),config,groupId,opts(recipeAgent,{lookupAuthUser:async()=>({uid:recipeAgent,disabled:false,emailVerified:true,validSince:101})}))).status,401);
  assert.equal(reads.length,0);
  const first=await listLearningSessions(req(),config,groupId,opts(recipeAgent));
  assert.equal(first.ok,true,JSON.stringify(first));
  assert.equal(first.records.length,40);
  assert.equal(first.after,rows[39].id);
  assert.deepEqual(first.attendanceLearners,[{enrollmentId:recipeEnrollmentId,status:"active"}]);
  assert.deepEqual(Object.keys(first.records[0]).sort(),["lesson","sessionDate","sessionId","status"]);
  assert.deepEqual(reads,[{g:groupId,cursor:null,limit:41}]);
  responseRows=[rows[40]];
  const next=await listLearningSessions(req("?after="+first.after),config,groupId,opts(recipeAgent));
  assert.equal(next.records.length,1); assert.equal(next.after,null); assert.equal(reads[1].cursor,first.after);
  // Grant sessions but not attendance: no learner reference is returned.
  put("staffAccess",recipeAgent,{active:true,scopes:["learning.sessions.manage"]});
  assert.deepEqual((await listLearningSessions(req(),config,groupId,opts(recipeAgent))).attendanceLearners,[]);
  put("staffAccess",recipeAgent,{active:true,scopes:scopeGrants});
  assert.deepEqual((await listLearningSessions(req(),config,groupId,opts(recipeAgent,{resolveEnrollment:async()=>{throw Error("not active");}}))).attendanceLearners,[]);
  responseRows=[{...rows[0],fields:{...fields,groupId:{stringValue:"outside"}}}];
  assert.equal((await listLearningSessions(req(),config,groupId,opts(recipeAgent))).status,503);
  responseRows=[{...rows[0],fields:{...fields,lesson:{stringValue:"real data"}}}];
  assert.equal((await listLearningSessions(req(),config,groupId,opts(recipeAgent))).status,503);
  const key=await crypto.subtle.importKey("raw",new Uint8Array(32).fill(7),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  const input={groupId,lesson:"RECETTE NOUR Coran",sessionDate:"2026-12-18",operationId:crypto.randomUUID()};
  const attendance={enrollmentId:recipeEnrollmentId,status:"present",operationId:crypto.randomUUID()};
  assert.equal((await scheduleLearningSession(req(),config,input,opts(recipeReviewer,{registrationKey:key}))).status,403);
  assert.equal((await recordLearningAttendance(req(),config,rows[0].id,attendance,opts(recipeReviewer,{registrationKey:key}))).status,403);
  assert.equal((await recordLearningAttendance(req(),config,rows[0].id,{...attendance,enrollmentId:"outside"},opts(recipeAgent,{registrationKey:key}))).status,403);
  assert.equal((await listLearningAttendance(req(),config,recipeEnrollmentId,opts(recipeReviewer))).status,403);
});
