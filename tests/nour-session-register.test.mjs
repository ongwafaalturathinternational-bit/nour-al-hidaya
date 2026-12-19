import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createNourOfficeClient, nourOfficeCopy } from "../lib/wat-nour-office.mjs";
import { sealNourOfficeEntry, openNourOfficeEntry } from "../lib/wat-nour-office-queue.mjs";
import { createFirestoreRestClient } from "../workers/learning-api/src/firestore-rest.js";

const origin="https://wat-connect-staging.ongwafaalturathinternational.workers.dev";
const groupId="NOUR-REC-20261218-01-GROUPE", enrollmentId="740ad1a0-6c22-4cc0-8966-0c28ae00c7bf";
const sessionId="a".repeat(64), after="b".repeat(64);
const user={uid:"synthetic-agent",emailVerified:true,getIdToken:async()=>"test-id-token"};
const state={environment:"staging",projectId:"wat-connect-staging",auth:{currentUser:user},webAppCheck:{getToken:async()=>({token:"test-app-check"})}};
const records=[{sessionId,lesson:"RECETTE NOUR Coran",sessionDate:"2026-12-18",status:"scheduled"}];
const result={records,after,attendanceLearners:[{enrollmentId,status:"active"}]};

test("register client reads a bounded authenticated page and rejects malformed responses",async()=>{
  const calls=[];
  let response=result;
  const request=createNourOfficeClient({origin,state,fetcher:async(url,init)=>{calls.push({url,init});return Response.json(response);}});
  assert.deepEqual(await request("sessionRegister",{groupId,after}),result);
  assert.equal(calls[0].url,"/api/learning/groups/"+groupId+"/sessions?after="+after);
  assert.equal(calls[0].init.method,"GET");
  assert.equal(calls[0].init.body,undefined);assert.equal(calls[0].init.cache,"no-store");
  assert.equal(calls[0].init.headers.Authorization,"Bearer test-id-token");
  assert.equal(calls[0].init.headers["X-Firebase-AppCheck"],"test-app-check");
  await assert.rejects(request("sessionRegister",{groupId:"../escape"}),/invalid/);
  await assert.rejects(request("sessionRegister",{groupId,after:"bad"}),/invalid/);
  assert.equal(calls.length,1);
  for (const invalid of [
    {...result,records:[{...records[0],sessionId:"bad"}]},
    {...result,records:[{...records[0],lesson:"real data"}]},
    {...result,records:Array(41).fill(records[0])},
    {...result,after:"bad"},
    {...result,attendanceLearners:[...result.attendanceLearners,...result.attendanceLearners]},
    {...result,attendanceLearners:[{enrollmentId,status:"pending"}]},
  ]) { response=invalid; await assert.rejects(request("sessionRegister",{groupId}),/unavailable/); }
  const noAuth=createNourOfficeClient({origin,state:{...state,auth:{currentUser:null}},fetcher:()=>assert.fail("must not fetch")});
  await assert.rejects(noAuth("sessionRegister",{groupId}),/session/);
  const refused=createNourOfficeClient({origin,state,fetcher:async()=>Response.json({error:"permission_denied"},{status:403})});
  await assert.rejects(refused("sessionRegister",{groupId}),/denied/);
});

test("session register REST query is bounded, projected, group-filtered and cursor-safe",async()=>{
  const seen=[];
  const prefix="projects/wat-connect-staging/databases/(default)/documents/learningSessions/";
  const db=createFirestoreRestClient({environment:"staging",firebaseProjectId:"wat-connect-staging"},{
    getAccessToken:async()=>({accessToken:"mock",expiresAt:Date.now()/1000+3600}),
    fetch:async(url,init)=>{seen.push({url,query:JSON.parse(init.body).structuredQuery});return Response.json([{document:{name:prefix+sessionId,fields:{lesson:{stringValue:"RECETTE NOUR Coran"}}}}]);}
  });
  assert.equal((await db.listGroupSessions(groupId,after,41))[0].id,sessionId);
  const q=seen[0].query;
  assert.ok(seen[0].url.endsWith("/documents:runQuery"));
  assert.deepEqual(q.from,[{collectionId:"learningSessions",allDescendants:false}]);
  assert.equal(q.limit,41);
  assert.deepEqual(q.where.fieldFilter,{field:{fieldPath:"groupId"},op:"EQUAL",value:{stringValue:groupId}});
  assert.deepEqual(q.startAt,{values:[{referenceValue:prefix+after}],before:false});
  assert.deepEqual(q.orderBy,[{field:{fieldPath:"__name__"},direction:"ASCENDING"}]);
  assert.ok(!q.select.fields.some(f=>["email","beneficiaryId","displayName"].includes(f.fieldPath)));
  await assert.rejects(db.listGroupSessions(groupId,null,42),/page_invalid/);
  await assert.rejects(db.listGroupSessions("../bad",null,41),/document_id_invalid/);
  assert.equal(seen.length,1);
});

test("FR EN AR register labels and existing operation labels are complete",async()=>{
  const html=await readFile(new URL("../nour-admissions.html",import.meta.url),"utf8");
  const markupKeys=[...html.matchAll(/data-copy="([^"]+)"/g)].map(m=>m[1]);
  const keys=new Set([...markupKeys,"sessionPage","sessionEmpty","scheduled","selectSession","selectLearner","recipeLearner","sessionSelected","learnerSelected","queued"]);
  for(const key of keys){
    const entry=nourOfficeCopy[key];assert.ok(entry,key);assert.equal(entry.length,3,key);
    for(const translation of entry)assert.ok(typeof translation==="string"&&translation.trim(),key);
    assert.match(entry[2],/[\u0600-\u06FF]|^WAT Connect$/u,key);
  }
  assert.match(html,/data-action="sessionRegister"/);
  assert.match(html,/id="office-session-register" class="panel" hidden/);
});

test("offline entry encryption binds account and operation, replay retains exact request",async()=>{
  const phrase="Fictitious phrase for test only";
  const entry={action:"attendance",input:{sessionId,enrollmentId,status:"excused",operationId:crypto.randomUUID()}};
  const sealed=await sealNourOfficeEntry(user.uid,entry,phrase);
  assert.equal(JSON.stringify(sealed).includes(enrollmentId),false);
  await assert.rejects(openNourOfficeEntry("different-user",sealed,phrase));
  await assert.rejects(openNourOfficeEntry(user.uid,sealed,"Incorrect test passphrase"));
  assert.deepEqual(await openNourOfficeEntry(user.uid,sealed,phrase),entry);
  let calls=0;
  const bodies=[];
  const req=createNourOfficeClient({origin,state,fetcher:async(url,init)=>{
    assert.equal(url,"/api/learning/sessions/"+sessionId+"/attendance");
    bodies.push(init.body);if(++calls===1)throw Error("offline");
    return Response.json({id:"c".repeat(64),replayed:true});
  }});
  await assert.rejects(req(entry.action,entry.input),/network/);
  const restored=await openNourOfficeEntry(user.uid,sealed,phrase);
  assert.equal((await req(restored.action,restored.input)).replayed,true);
  assert.equal(bodies[0],bodies[1]);
  await assert.rejects(sealNourOfficeEntry(user.uid,{action:"sessionRegister",input:entry.input},phrase));
});
