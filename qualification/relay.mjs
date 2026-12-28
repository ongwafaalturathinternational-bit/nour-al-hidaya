import assert from "node:assert/strict";
import {createStagingRuntime} from "../workers/governance-api/src/staging-runtime.mjs";
const origin='https://wat-connect-staging.ongwafaalturathinternational.workers.dev';
const worker=createStagingRuntime();
const env={WAT_ENV:'staging',FIREBASE_PROJECT_ID:'wat-connect-staging'};
let forwarded=0;
const downstream={fetch:async req=>{
  forwarded++;
  assert(!req.headers.has('cookie')&&!req.headers.has('X-Unrelated'));
  assert.equal(req.headers.get('Origin'),origin);
  assert.equal(req.headers.get('X-Firebase-AppCheck'),'fictif');
  assert.equal(req.headers.get('Authorization'),'Bearer fictif');
  return new Response(null,{status:204});
}};
const headers={Origin:origin,Authorization:'Bearer fictif','X-Firebase-AppCheck':'fictif','X-Unrelated':'test',Cookie:'test=fictif','Content-Type':'application/json'};
const run=async(config,h=headers,method="POST",suffix="")=>(await worker.fetch(new Request(origin+"/api/field/campaign"+suffix,{method,headers:h}),config)).status;
const simulated={...env,WAT_CAMPAIGNS:downstream,WAT_ENABLE_CAMPAIGNS:"true"};
for(const config of [env,{...env,WAT_CAMPAIGNS:downstream},{...env,WAT_ENABLE_CAMPAIGNS:"true"},{...simulated,WAT_ENV:'other'},{...simulated,FIREBASE_PROJECT_ID:'demo-other'}])assert.equal(await run(config),404);
for(const key of ['Authorization','Origin','X-Firebase-AppCheck']){
  const copy={...headers};delete copy[key];assert.equal(await run(simulated,copy),403);
}
assert.equal(await run(simulated,headers,'GET'),403);
assert.equal(await run(simulated,headers,'POST','?op=1'),403);
assert.equal(forwarded,0);
assert.equal(await run(simulated),204);assert.equal(forwarded,1);
console.log("PASS 10 refus sans transmission, un appel vers le double local, en-têtes limités");
