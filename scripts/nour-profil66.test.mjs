import {test} from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {readFileSync} from "node:fs";
const html=readFileSync("nour-al-hidaya.html","utf8");
const src=html.slice(html.indexOf("async function enterFirebaseUser"),html.indexOf("/* ---------- actions"))+";enterFirebaseUser";
async function check({role="apprenant",exists=true,verified=true,checkingProfile=true,offline=false,error,stale=false,cache=false,probe="verified"}={}){
 let message="",logout=0,sync=0,session=true,reads=0;
 const user={uid:"synthetic",emailVerified:verified,reload:async()=>{}};
 const ref={async get({source}){
  reads++;assert.equal(source,offline&&!checkingProfile?"cache":"server");
  if(stale)session=false;
  if(error)throw {code:error};
  return {exists,data:()=>({role}),metadata:{fromCache:cache}};
 }};
 const enter=vm.runInNewContext(src,{checkingProfile,navigator:{onLine:!offline},workLabel:f=>f,profileMessage:m=>message=m,
  isCurrentFirebaseSession:()=>session,WATFirebase:{auth:{currentUser:user,signOut:async()=>logout++},
   db:{collection:name=>{assert.equal(name,"users");return {doc:id=>{assert.equal(id,user.uid);return ref}}}},
   probeWebAppCheck:async()=>({status:probe,platform:"web"})},
  S:{done:{}},R:{},learner:()=>({}),save(){},render(){},loadFirebaseProgress:()=>sync++,loadFirebaseLearning:()=>sync++});
 const ok=await enter(user,1);
 return {message,logout,sync,reads,ok};
}
for(const [code,opts] of Object.entries({"NH-MISSING":{exists:false},"NH-ROLE":{role:"agent"},"NH-DENIED":{error:"permission-denied"},"NH-EMAIL":{verified:false},"NH-UNKNOWN":{cache:true},"NH-OK":{}})){
 test(code,async()=>{
  const r=await check(opts);
  assert.equal(r.message.split(" ")[0],code);assert.equal(r.logout,1);assert.equal(r.sync,0);
  assert.equal(r.reads,opts.verified===false?0:1);
 });
}
test("sonde indépendante du profil et changement de session",async()=>{
 assert.match((await check({probe:"denied"})).message,/NH-OK.*AC-PROBE-DENIED/);
 assert.match((await check({error:"permission-denied"})).message,/NH-DENIED.*AC-WEB-OK/);
 const r=await check({stale:true});assert.equal(r.logout,0);assert.equal(r.message,"");
});
test("reprise hors ligne sans confondre cache manquant et profil absent",async()=>{
 assert.equal((await check({checkingProfile:false,offline:true,cache:true})).ok,true);
 const r=await check({checkingProfile:false,offline:true,error:"unavailable"});
 assert.equal(r.logout,0);assert.match(r.message,/NH-UNKNOWN/);
});
