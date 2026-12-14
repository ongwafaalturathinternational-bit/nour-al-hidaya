import {test} from "node:test";
import assert from "node:assert/strict";
import {requestEdition} from "../lib/wat-edition.mjs";
import {androidStagingBuildProof} from "../scripts/android-staging-build-proof.mjs";
import fs from "node:fs";
function fixture(){
  const user={emailVerified:true,getIdToken:async()=>"fiction"};
  const session={auth:{currentUser:user},environment:"staging",projectId:"wat-connect-staging",probeWebAppCheck:async()=>({status:"verified"})};
  const calls=[];
  return {session,user,current:()=>true,check:async()=>({token:"fiction"}),calls,
    send:async(...args)=>{calls.push(args);return Response.json({status:200,revision:2})}};
}
test("Édition : même origine et aucune conservation HTTP des brouillons",async()=>{
  const t=fixture(),cmd={id:"exemple-01",action:"read"};
  await requestEdition(t,cmd);
  const [[url,options]]=t.calls;
  assert.equal(url,"/api/editorial/manage");
  assert.equal(options.cache,"no-store");
  assert.equal(options.redirect,"error");
  assert.equal(options.credentials,"omit");
  assert.deepEqual(JSON.parse(options.body),cmd);
});
for(const key of ["compte","production","App Check","retrait"]){
  test("Édition bloquée avant envoi : "+key,async()=>{
    const t=fixture();
    if(key==="compte")t.check=async()=>{t.session.auth.currentUser=null;return {token:"fiction"}};
    if(key==="production")t.session.projectId="wat-connect";
    if(key==="App Check")t.session.probeWebAppCheck=async()=>({status:"unavailable"});
    if(key==="retrait")t.current=()=>false;
    await assert.rejects(requestEdition(t,{}));
    assert.equal(t.calls.length,0);
  });
}
test("Réponse tardive écartée après déconnexion",async()=>{
  const t=fixture();
  t.send=async()=>{t.session.auth.currentUser=null;return Response.json({status:200,revision:1})};
  await assert.rejects(requestEdition(t,{}));
});
test("Préférence partagée vitrine, édition, Secrétariat et Nour",()=>{
  for(const path of ["site-institutionnel.html","lib/wat-edition.mjs","institutionnel.html","nour-al-hidaya.html"]){
    const src=fs.readFileSync(path,"utf8");
    assert.ok(src.includes("wat-v9-language")&&src.includes("rtl"),path);
  }
});
test("Contrôle du minimum Android 12 et version de remplacement",()=>{
  const data={gitSha:"a".repeat(40),apk:Buffer.from("fiction"),signatures:"Signer #1 certificate SHA-256 digest: "+"b".repeat(64),
    badging:"package: name='org.wafaalturath.watconnect.staging' versionCode='4'\napplication-debuggable\nsdkVersion:'23'\ntargetSdkVersion:'36'\n"};
  assert.equal(androidStagingBuildProof(data).versionCode,4);
  assert.throws(()=>androidStagingBuildProof({...data,badging:data.badging.replace("'23'","'32'")}));
});
import {randomBytes} from "node:crypto";
import {seal,inspect} from "../workers/governance-api/src/media-vault.mjs";
test("Coffre : falsification refusée et absence d’analyse bloquante",async()=>{
  const key=randomBytes(32);
  const entry=seal({key,reference:"test-0001",bytes:Buffer.from("%PDF-1.7 exemple"),type:"application/pdf"});
  const rights={reference:entry.reference,digest:entry.digest,diffusion:true,independentReview:true,formatVerified:true};
  for(const status of ["blocked","unavailable"])assert.equal((await inspect(key,entry,rights,async()=>status)).state,"quarantine");
  assert.equal((await inspect(key,entry,null,async()=>"clean")).state,"quarantine");
  assert.equal((await inspect(key,entry,rights,async()=>"clean")).state,"awaiting-editorial-approval");
  await assert.rejects(inspect(key,{...entry,reference:"test-0002"},rights));
  await assert.rejects(inspect(randomBytes(32),entry,rights));
  assert.throws(()=>seal({key,bytes:Buffer.from("exemple"),type:"image/jpeg",reference:"test-0001"}));
});
