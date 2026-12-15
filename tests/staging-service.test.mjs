import test from "node:test";
import assert from "node:assert/strict";
import edge,{origin,routes} from "../workers/governance-api/src/staging-edge.mjs";
import {createPrivateService} from "../workers/governance-api/src/staging-service.mjs";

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
