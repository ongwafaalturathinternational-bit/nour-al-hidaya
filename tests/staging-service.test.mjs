import test from "node:test";
import assert from "node:assert/strict";
import edge,{origin,routes} from "../workers/governance-api/src/staging-edge.mjs";
import {createPrivateService} from "../workers/governance-api/src/staging-service.mjs";
import {createStagingRuntime} from "../workers/governance-api/src/staging-runtime.mjs";
import {createStagingInstitutionalFirestore,serverTimestamp} from "../workers/governance-api/src/staging-firestore-rest.mjs";

test("Private staging routes enforce both tokens, scopes, revision and revocation",async()=>{
  const projectId="wat-connect-staging", appId="1:123:web:abc";
  const scopes=["governance.correspondence.read","governance.correspondence.draft","governance.decisions.read"];
  const grant={authority:"A",startsOn:"2020-01-01",endsOn:"2099-01-01",scopes};
  const records=new Map([["staffAccess/u",{active:true,role:"secretaire_general",scopes}],
    ["governancePortalGrants/u",{active:true,authorities:[grant]}]]);
  const db={doc:p=>p,runTransaction:fn=>fn({
    get:async p=>({exists:records.has(p),data:()=>records.get(p)}),
    set:(p,v)=>records.set(p,v),create:(p,v)=>{assert(!records.has(p));records.set(p,v)}
  })};
  const deps={app:{options:{projectId}},getFirestore:()=>db,serverTimestamp:()=>1,allowedAppIds:[appId],
    getAuth:()=>({verifyIdToken:async(s,revoked)=>s==="id"&&revoked?{
      uid:"u",sub:"u",email_verified:true,auth_time:1,aud:projectId,iss:"https://securetoken.google.com/"+projectId}:null}),
    getAppCheck:()=>({verifyToken:async t=>t==="valid"?{appId,token:{sub:appId}}:null})};
  assert.throws(()=>createPrivateService({...deps,app:{options:{projectId:"other"}}}));
  const hostOverrides = [
    "FIRESTORE_EMULATOR_HOST", "FIRESTORE_HOST",
    "FIREBASE_AUTH_EMULATOR_HOST", "FIREBASE_APPCHECK_EMULATOR_HOST"
  ];
  const inheritedHosts = hostOverrides.map(name => [name, process.env[name]]);
  let service;
  try {
    for (const name of hostOverrides) delete process.env[name];
    for (const name of hostOverrides) {
      process.env[name] = "127.0.0.1:12345";
      assert.throws(() => createPrivateService(deps), /staging_required|hors émulation/, name);
      delete process.env[name];
    }
    // The staging runtime uses injected in-memory Firebase adapters in this test.
    service = createPrivateService(deps);
  } finally {
    for (const [name, value] of inheritedHosts) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  }
  const env={WAT_ENV:"staging",FIREBASE_PROJECT_ID:projectId,
    INSTITUTIONAL:{fetch:r=>service.fetch(r,env)},ASSETS:{fetch:()=>new Response("static")}};
  const [probe,workspace,draft]=routes.keys();
  const call=(path,proof="valid",body)=>edge.fetch(new Request(origin+path,{method:body?"POST":"GET",
    headers:{Authorization:"Bearer id","X-Firebase-AppCheck":proof,...(body?{"Content-Type":"application/json","Content-Length":String(body.length)}:{})},body}),env);
  assert.equal(await (await call("/")).text(),"static");
  assert.equal((await call("/api/unknown")).status,404);
  for(const path of routes.keys())assert.equal((await call(path)).status,503);
  for(const flag of routes.values())env[flag]="true";
  for(const path of routes.keys())assert([401,403].includes((await call(path,"bad")).status));
  assert.deepEqual(await (await call(probe)).json(),{platform:"web"});
  assert.deepEqual((await (await call(workspace)).json()).areas,["correspondence","decisions"]);
  const record=JSON.stringify([Array(16).fill(1),Array(12).fill(2),Array(17).fill(3)]);
  const body=JSON.stringify({expected:0,record});
  assert.equal((await call(draft,"valid",body)).status,200);
  assert.equal((await call(draft,"valid",body)).status,409);
  assert.deepEqual(await (await call(draft)).json(),{revision:1,record});
  grant.revokedOn="2021-01-01";
  for(const path of [workspace,draft])assert.equal((await call(path)).status,403);
});

test("the staging Worker dispatches only the allowlisted routes without touching disabled backends", async () => {
  let calls = 0;
  const worker = createStagingRuntime({
    buildInstitutional() { throw new Error("missing staging identity"); },
    learningApi: { fetch: () => { calls++; return new Response(null, { status: 401 }); } },
  });
  const environment = {
    WAT_ENV: "staging", FIREBASE_PROJECT_ID: "wat-connect-staging",
    ASSETS: { fetch: async () => new Response("static") },
  };
  const call = (path, method = "GET", host = origin) => worker.fetch(new Request(host + path, { method }), environment);
  assert.equal(await (await call("/")).text(), "static");
  assert.equal((await call("/api/learning/registrations/public", "POST")).status, 404);
  assert.equal((await call("/api/learning/registrations/agent?unexpected=1", "POST")).status, 400);
  assert.equal((await call("/api/learning/registrations/agent", "POST", "https://outside.invalid")).status, 403);
  assert.equal(calls, 0);
  // Closed by default, without running the Learning service.
  assert.equal((await call("/api/learning/registrations/agent", "POST")).status, 404);
  assert.equal(calls, 0);
  for (const route of routes.keys()) assert.equal((await call(route)).status, 503);
});

test("Nour service is isolated behind its own staging identity and exact flag", async () => {
  const seen = [];
  const worker = createStagingRuntime({
    learningApi: { fetch: async (_, env) => {
      seen.push(env);
      return new Response(null, { status: 401 });
    } },
  });
  const request = new Request(origin + "/api/learning/consents/capture", { method: "POST" });
  const environment = {
    WAT_ENV: "staging",
    WAT_NOUR_RECIPE_WRITE: "true",
    FIREBASE_PROJECT_ID: "wat-connect-staging",
    WAT_ENABLE_NOUR_CONSENT_CAPTURE: "true",
    WAT_GOVERNANCE_FIREBASE_CLIENT_EMAIL: "wat-staging-probe@wat-connect-staging.iam.gserviceaccount.com",
    WAT_GOVERNANCE_FIREBASE_PRIVATE_KEY: "governance-secret",
    WAT_GOVERNANCE_READ_CLIENT_EMAIL: "wat-staging-governance-read@wat-connect-staging.iam.gserviceaccount.com",
    WAT_GOVERNANCE_READ_PRIVATE_KEY: "read-secret",
    WAT_LEARNING_APPCHECK_APP_IDS: "1:180737630773:web:e5c94e044c3a6a7ce9477c",
  };
  const call = async (overrides = {}) => worker.fetch(request, { ...environment, ...overrides });
  assert.equal((await call()).status, 503);
  assert.equal(seen.length, 0);
  const valid = {
    WAT_LEARNING_WRITE_CLIENT_EMAIL: "wat-staging-nour-write@wat-connect-staging.iam.gserviceaccount.com",
    WAT_LEARNING_WRITE_PRIVATE_KEY: "-----BEGIN PRIVATE KEY-----\\nFICTIONAL\\n-----END PRIVATE KEY-----",
    WAT_REGISTRATION_HMAC_HEX: "ab".repeat(32),
  };
  for (const overrides of [
    { WAT_ENV: "production" },
    { WAT_NOUR_RECIPE_WRITE: "false" },
    { WAT_LEARNING_WRITE_CLIENT_EMAIL: "wat-staging-nour@wat-connect-staging.iam.gserviceaccount.com" },
    { FIREBASE_PROJECT_ID: "wat-connect" },
    { WAT_LEARNING_WRITE_CLIENT_EMAIL: environment.WAT_GOVERNANCE_FIREBASE_CLIENT_EMAIL },
    { WAT_LEARNING_WRITE_CLIENT_EMAIL: environment.WAT_GOVERNANCE_READ_CLIENT_EMAIL },
    { WAT_LEARNING_WRITE_CLIENT_EMAIL: "not-staging@example.test" },
    { WAT_LEARNING_WRITE_CLIENT_EMAIL: "firebase-adminsdk-fbsvc@wat-connect-staging.iam.gserviceaccount.com" },
    { WAT_REGISTRATION_HMAC_HEX: undefined },
    { WAT_LEARNING_WRITE_PRIVATE_KEY: undefined },
  ]) {
    assert.equal((await call({ ...valid, ...overrides })).status, 503);
    assert.equal(seen.length, 0);
  }
  assert.equal((await call(valid)).status, 401);
  assert.equal(seen.length, 1);
  assert.equal(seen[0].FIREBASE_CLIENT_EMAIL, valid.WAT_LEARNING_WRITE_CLIENT_EMAIL);
  assert.equal(seen[0].FIREBASE_PRIVATE_KEY, valid.WAT_LEARNING_WRITE_PRIVATE_KEY);
  assert.equal(seen[0].WAT_ENABLE_NOUR_CONSENT_CAPTURE, "true");
  assert.equal(Object.hasOwn(seen[0], "WAT_GOVERNANCE_FIREBASE_PRIVATE_KEY"), false);
  assert.equal(Object.hasOwn(seen[0], "WAT_GOVERNANCE_READ_PRIVATE_KEY"), false);
  assert.equal(Object.hasOwn(seen[0], "ASSETS"), false);
  assert.equal((await call({ ...valid, WAT_ENABLE_NOUR_CONSENT_CAPTURE: "false" })).status, 404);
  assert.equal(seen.length, 1);
});

test("the institutional REST adapter caps reads and commits a draft with its audit in one transaction", async () => {
  const calls = [];
  const db = createStagingInstitutionalFirestore({ environment: "staging", firebaseProjectId: "wat-connect-staging" }, {
    getAccessToken: async () => ({ accessToken: "fictitious", expiresAt: Date.now() / 1000 + 3600 }),
    fetch: async (url, init) => {
      calls.push({ url, body: init.body ? JSON.parse(init.body) : null });
      if (url.endsWith(":beginTransaction")) return Response.json({ transaction: "proof" });
      if (url.endsWith(":commit") || url.endsWith(":rollback")) return Response.json({});
      return Response.json({ fields: { revision: { integerValue: "1" } } });
    },
  });
  await db.runTransaction(async tx => {
    for (let i = 0; i < 32; i++) assert.equal((await tx.get("governanceMeetingHeads/a" + i)).data().revision, 1);
    await assert.rejects(async () => tx.get("governanceMeetingHeads/overflow"), /read_budget_exceeded/);
    assert.throws(() => tx.get("learningBeneficiaryPrivate/test"), /document_path_invalid/);
  }, { readOnly: true });
  assert.equal(calls.length, 34);
  assert.ok(calls.at(-1).url.endsWith(":rollback"));
  const head = "governanceDraftOwners/user/authorities/office/roles/secretariat";
  await db.runTransaction(async tx => {
    await tx.get(head);
    tx.set(head, { record: "fictitious", revision: 2, updatedAt: serverTimestamp() });
    tx.create(head + "/history/2", { actor: "user", authority: "office", revision: 2, updatedAt: serverTimestamp() });
  });
  const commit = calls.at(-1).body;
  assert.equal(commit.transaction, "proof");
  assert.equal(commit.writes.length, 2);
  assert.equal(commit.writes[1].currentDocument.exists, false);
  assert.equal(commit.writes[0].updateTransforms[0].setToServerValue, "REQUEST_TIME");
});

test("Nour history uses only the existing read identity and requires recipe flag",async()=>{
  const seen=[];
  const worker=createStagingRuntime({learningApi:{fetch:async(_,env)=>{seen.push(env);return new Response(null,{status:401});}}});
  const route="/api/learning/enrollments/740ad1a0-6c22-4cc0-8966-0c28ae00c7bf/attendance";
  const environment={WAT_ENV:"staging",FIREBASE_PROJECT_ID:"wat-connect-staging",WAT_NOUR_RECIPE_WRITE:"true",
    WAT_ENABLE_LEARNING_ATTENDANCE:"true",WAT_LEARNING_APPCHECK_APP_IDS:"1:180737630773:web:e5c94e044c3a6a7ce9477c",
    WAT_LEARNING_FIREBASE_CLIENT_EMAIL:"wat-staging-nour@wat-connect-staging.iam.gserviceaccount.com",
    WAT_LEARNING_FIREBASE_PRIVATE_KEY:"-----BEGIN PRIVATE KEY-----\nFICTIONAL\n-----END PRIVATE KEY-----",
    WAT_LEARNING_WRITE_PRIVATE_KEY:"never-forward-this-write-key",WAT_REGISTRATION_HMAC_HEX:"ab".repeat(32)};
  const call=(overrides={},method="GET",host=origin)=>worker.fetch(new Request(host+route,{method}),{...environment,...overrides});
  assert.equal((await call({WAT_ENABLE_LEARNING_ATTENDANCE:"false"})).status,404);
  assert.equal((await call({},"POST")).status,405);
  assert.equal((await call({},"GET","https://outside.invalid")).status,403);
  assert.equal((await call({WAT_NOUR_RECIPE_WRITE:"false"})).status,503);
  assert.equal((await call({WAT_LEARNING_FIREBASE_CLIENT_EMAIL:"wat-staging-nour-write@wat-connect-staging.iam.gserviceaccount.com"})).status,503);
  assert.equal(seen.length,0);
  assert.equal((await call()).status,401);
  assert.equal(seen.length,1);
  assert.equal(seen[0].FIREBASE_CLIENT_EMAIL,environment.WAT_LEARNING_FIREBASE_CLIENT_EMAIL);
  assert.equal(seen[0].WAT_NOUR_RECIPE_WRITE,"true");
  assert.equal(seen[0].WAT_REGISTRATION_HMAC_HEX,undefined);
  assert.equal(Object.hasOwn(seen[0],"WAT_LEARNING_WRITE_PRIVATE_KEY"),false);
});


test("Nour session register accepts GET only and isolates the read identity",async()=>{
  const seen=[];
  const worker=createStagingRuntime({learningApi:{fetch:async(request,env)=>{seen.push({request,env});return new Response(null,{status:401});}}});
  const route="/api/learning/groups/NOUR-REC-20261218-01-GROUPE/sessions";
  const env={WAT_ENV:"staging",FIREBASE_PROJECT_ID:"wat-connect-staging",WAT_NOUR_RECIPE_WRITE:"true",
    WAT_ENABLE_LEARNING_SESSIONS:"true",WAT_LEARNING_APPCHECK_APP_IDS:"1:180737630773:web:e5c94e044c3a6a7ce9477c",
    WAT_LEARNING_FIREBASE_CLIENT_EMAIL:"wat-staging-nour@wat-connect-staging.iam.gserviceaccount.com",
    WAT_LEARNING_FIREBASE_PRIVATE_KEY:"-----BEGIN PRIVATE KEY-----\nFICTIONAL\n-----END PRIVATE KEY-----",
    WAT_LEARNING_WRITE_PRIVATE_KEY:"not-forwarded",WAT_REGISTRATION_HMAC_HEX:"ab".repeat(32)};
  const call=(overrides={},method="GET",host=origin,path=route)=>worker.fetch(new Request(host+path,{method}),{...env,...overrides});
  assert.equal((await call({WAT_ENABLE_LEARNING_SESSIONS:"false"})).status,404);
  assert.equal((await call({},"POST")).status,405);
  assert.equal((await call({},"GET","https://outside.invalid")).status,403);
  assert.equal((await call({WAT_NOUR_RECIPE_WRITE:"false"})).status,503);
  assert.equal((await call({WAT_ENV:"production"})).status,503);
  assert.equal((await call({WAT_LEARNING_FIREBASE_CLIENT_EMAIL:"wat-staging-nour-write@wat-connect-staging.iam.gserviceaccount.com"})).status,503);
  assert.equal(seen.length,0);
  assert.equal((await call({},"GET",origin,route+"?after="+"a".repeat(64))).status,401);
  assert.equal(seen.length,1);
  assert.equal(seen[0].env.FIREBASE_CLIENT_EMAIL,env.WAT_LEARNING_FIREBASE_CLIENT_EMAIL);
  assert.equal(seen[0].env.WAT_NOUR_RECIPE_WRITE,"true");
  assert.equal(seen[0].env.WAT_REGISTRATION_HMAC_HEX,undefined);
  assert.equal(Object.hasOwn(seen[0].env,"WAT_LEARNING_WRITE_PRIVATE_KEY"),false);
  assert.equal(seen[0].request.method,"GET");
  const liveRuntime=createStagingRuntime();
  const response=await liveRuntime.fetch(new Request(origin+route),env);
  assert.equal(response.status,401); // no App Check token; no Firebase call
});
