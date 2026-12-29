import {test} from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {readFileSync} from "node:fs";
const html=readFileSync("nour-al-hidaya.html","utf8");
const src=html.slice(html.indexOf("async function enterFirebaseUser"),html.indexOf("/* ---------- actions"))+";enterFirebaseUser";
async function check({role="apprenant",exists=true,verified=true,checkingProfile=true,offline=false,error,stale=false,cache=false,probe="verified",mailRetryUid="",mailRetryAfter=0,failMail=""}={}){
 let mails=0,message="",logout=0,sync=0,session=true,reads=0;
 const user={uid:"synthetic",emailVerified:verified,reload:async()=>{},sendEmailVerification:async()=>{mails++;if(failMail)throw {code:failMail}}};
 const ref={async get({source}){
  reads++;assert.equal(source,offline&&!checkingProfile?"cache":"server");
  if(stale)session=false;
  if(error)throw {code:error};
  return {exists,data:()=>({role}),metadata:{fromCache:cache}};
 }};
 const enter=vm.runInNewContext(src,{checkingProfile,mailRetryUid,mailRetryAfter,mailIssue:e=>e.code,navigator:{onLine:!offline},workLabel:f=>f,profileMessage:m=>message=m,
  isCurrentFirebaseSession:()=>session,WATFirebase:{auth:{currentUser:user,signOut:async()=>logout++},
   db:{collection:name=>{assert.equal(name,"users");return {doc:id=>{assert.equal(id,user.uid);return ref}}}},
   probeWebAppCheck:async()=>({status:probe,platform:"web"})},
  S:{done:{}},R:{},learner:()=>({}),save(){},render(){},loadFirebaseProgress:()=>sync++,loadFirebaseLearning:()=>sync++});
 const ok=await enter(user,1);
 return {message,logout,sync,reads,ok,mails};
}
for(const [code,opts] of Object.entries({"NH-MISSING":{exists:false},"NH-ROLE":{role:"agent"},"NH-DENIED":{error:"permission-denied"},"NH-EMAIL":{verified:false},"NH-UNKNOWN":{cache:true},"NH-OK":{}})){
 test(code,async()=>{
  const r=await check(opts);
  assert.equal(r.message.split(" ")[0],code);assert.equal(r.logout,1);assert.equal(r.sync,0);
  assert.equal(r.reads,1);assert.equal(r.mails,0);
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

test("renvoi uniquement sur demande, même titulaire, profil serveur confirmé",async()=>{
 const retry={verified:false,checkingProfile:"resend",mailRetryUid:"synthetic"};
 for(const opts of [{checkingProfile:false},{exists:false},{role:"agent"},{verified:true},{mailRetryUid:"different"},{stale:true},{cache:true},{mailRetryAfter:Date.now()+60000},{error:"permission-denied"}]){
  const r=await check({...retry,...opts});assert.equal(r.mails,0);assert.equal(r.sync,0);
 }
 const r=await check(retry);assert.equal(r.mails,1);assert.equal(r.logout,1);assert.match(r.message,/NH-SENT/);
 const denied=await check({...retry,failMail:"auth/too-many-requests"});
 assert.equal(denied.mails,1);assert.match(denied.message,/too-many-requests/);
});
test("erreurs Firebase sans adresse ni lien",()=>{
 const issue=vm.runInNewContext(html.slice(html.indexOf("function mailIssue"),html.indexOf("function recipeProfile"))+";mailIssue",{workLabel:s=>s});
 for(const [code,tag] of [["auth/too-many-requests","NH-LIMIT"],["auth/quota-exceeded","NH-QUOTA"],["auth/network-request-failed","NH-NET"],["unknown","NH-SEND"]]){
  const msg=issue({code,message:"sensitive"});assert.ok(msg.startsWith(tag));assert.ok(!msg.includes("sensitive"));
 }
});
