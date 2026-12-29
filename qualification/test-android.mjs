import {readFileSync} from "node:fs";
import {runInNewContext,Script} from "node:vm";
import assert from "node:assert/strict";
const html=readFileSync("web-dist/nour-al-hidaya.html","utf8");
for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new Script(m[1]);
const part=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
const code=part('let androidDisconnected=', '/* ---------- rendu')+part('function recipeProfile()', 'function profileMessage(')+part('function bundledNour()', 'function offlineReadiness(')+part('async function enterFirebaseUser(', '/* ---------- actions')+';({enterFirebaseUser,online})';
async function run({absent=false,error,role="apprenant",verified=true,trusted=true,storage=true,check=false,uid="test",pending=false,stale=false,authError}={}){
 const calls=[],events={};let notice="",gen=1;
 const user={uid:"test",emailVerified:verified,reload:async()=>{if(authError)throw {code:authError}}};
 const profile={id:"test",metadata:{hasPendingWrites:pending},exists:true,data:()=>({role,uid})};
 const firebase={trustedNour:trusted,projectId:"wat-connect-staging",environment:"staging",auth:{currentUser:user,signOut:async()=>{}},persistenceReady:Promise.resolve(storage),
 db:{collection:()=>({doc:()=>({get:async({source})=>{
 calls.push(source);if(source==="server"&&error)throw {code:error};if(stale)gen++;return profile;
 }})})}};
 const ctx={navigator:{onLine:true},location:{origin:"https://localhost",pathname:"/nour-al-hidaya.html"},setInterval(){},clearInterval(){},
 window:{addEventListener:(k,f)=>events[k]=f,WATFirebase:firebase,Capacitor:{getPlatform:()=>"android",isNativePlatform:()=>true,Plugins:{WatConnectivity:{state:async()=>({absent})}}}},
 WATFirebase:firebase,DEMO_MODE:false,checkingProfile:check,loginBusy:false,offlineRestore:"",profileMessage:s=>notice=s,
 isCurrentFirebaseSession:(id,g)=>g===gen&&id==="test",workLabel:x=>x,learner:()=>null,S:{learners:[],done:{}},R:{},
 render(){},save(){},loadFirebaseProgress:async()=>{},loadFirebaseLearning:async()=>{}};
 const app=runInNewContext(code,ctx);
 const ok=await app.enterFirebaseUser(user,1);
 const offline=!app.online();events.online();assert.ok(app.online());
 return {ok,calls,offline,notice};
}
const native=await run({absent:true});
assert.ok(native.ok&&native.offline);assert.deepEqual(native.calls,["cache"]);
const fallback=await run({error:"unavailable"});
assert.ok(fallback.ok&&fallback.offline);assert.deepEqual(fallback.calls,["server","cache"]);
assert.deepEqual((await run()).calls,["server"]);
for(const opt of [{error:"permission-denied"},{error:"unauthenticated"},{error:"unavailable",check:true},{error:"unavailable",trusted:false},{authError:"auth/user-disabled"},{error:"unavailable",verified:false}]){
 const r=await run(opt);assert.ok(!r.ok&&!r.calls.includes("cache"));
}
for(const opt of [{pending:true},{role:"admin"},{uid:"other"},{storage:false},{stale:true}]){
 const r=await run({absent:true,...opt});assert.ok(!r.ok);
}
console.log("14 scénarios de restauration et de refus validés");
