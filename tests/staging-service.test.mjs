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
  assert.equal((await call("/api/learning/registrations/agent", "POST")).status, 401);
  for (const route of routes.keys()) assert.equal((await call(route)).status, 503);
  assert.equal(calls, 1);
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
