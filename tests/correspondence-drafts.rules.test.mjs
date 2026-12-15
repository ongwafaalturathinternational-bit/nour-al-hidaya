import test from "node:test";
import assert from "node:assert/strict";
import {initializeApp,deleteApp} from "firebase-admin/app";
import {getFirestore,FieldValue} from "firebase-admin/firestore";
import {createCorrespondenceDraftStore} from "../workers/governance-api/src/correspondence-drafts.mjs";
import {createInstitutionalPortalWorker} from "../workers/governance-api/src/portal-http.mjs";

test("GED privée : attestation, mandat, conflit et reprise sur un deuxième appareil", async()=>{
  const app=initializeApp({projectId:"wat-connect-staging"},"draft-test");
  try{
    let day="2026-12-15";
    const exchange=createCorrespondenceDraftStore({app,getFirestore,currentDate:()=>day,serverTimestamp:()=>FieldValue.serverTimestamp()});
    const db=getFirestore(app);
    const uid="draft-test-"+crypto.randomUUID();
    const scopes=["governance.correspondence.read","governance.correspondence.draft"];
    const grant={authority:"test",startsOn:day,endsOn:"2026-12-30",scopes};
    const staff=db.doc("staffAccess/"+uid),rights=db.doc("governancePortalGrants/"+uid);
    const setGrant=g=>rights.set({active:true,authorities:[g]});
    await staff.set({active:true,role:"secretaire_general",scopes});
    const env={WAT_ENV:"staging",FIREBASE_PROJECT_ID:"wat-connect-staging",WAT_ENABLE_DRAFTS:"true"};
    const worker=createInstitutionalPortalWorker({exchange,verifyStaffContext:async r=>
      r.headers.get("X-Firebase-AppCheck")==="test"?{auth:{uid},app:{appId:"local"}}:null});
    const request=(command,token="test")=>{
      const body=command?JSON.stringify(command):undefined;
      return worker.fetch(new Request("https://recette.invalid/api/institutional/draft",{
        method:command?"POST":"GET",body,headers:{"Content-Type":"application/json",
          "Content-Length":String(body?.length||0),"X-Firebase-AppCheck":token}}),env);
    };
    assert.equal((await request()).status,403);
    await setGrant(grant);
    assert.equal((await request(null,"")).status,403);
    assert.equal((await request({expected:0,record:"texte en clair"})).status,400);
    const record=JSON.stringify([Array(16).fill(1),Array(12).fill(2),Array(80).fill(3)]);
    const send=()=>request({expected:0,record});
    assert.deepEqual((await Promise.all([send(),send()])).map(r=>r.status).sort(),[200,409]);
    assert.deepEqual(await (await request()).json(),{record,revision:1});
    assert.equal((await exchange(uid+"other",null)).status,403);
    await setGrant({...grant,scopes:[scopes[0]]});
    assert.equal((await request()).status,403);
    await setGrant({...grant,revokedOn:day});
    assert.equal((await request()).status,403);
    await setGrant(grant);
    day="2027-01-01";
    assert.equal((await request()).status,403);
    day="2026-12-15";
    await staff.update({active:false});
    assert.equal((await request()).status,403);
  }finally{await deleteApp(app)}
});
