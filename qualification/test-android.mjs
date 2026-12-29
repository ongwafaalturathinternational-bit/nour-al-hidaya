import {readFileSync} from "node:fs";
import {runInNewContext,Script} from "node:vm";
import assert from "node:assert/strict";
const html=readFileSync("web-dist/nour-al-hidaya.html","utf8");
for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new Script(m[1]);
const part=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
const code=part("function recipeProfile()", "function profileMessage(")+part("function bundledNour()", "function vParcours()")+
"\nconst actions={"+part("async trustNour(){","\n },")+"\n }};({actions,offlineReadiness})";
async function test({native=true,accept=true,store=true,role="apprenant",pending=false,current=true}={}){
  let path,trust,reload=false,status="",box={isConnected:true};
  const ctx={DEMO_MODE:false,window:{Capacitor:{isNativePlatform:()=>native,getPlatform:()=>"android"}},
    location:{origin:"https://localhost",pathname:"/nour-al-hidaya.html",reload(){reload=true}},
    history:{replaceState(a,b,p){path=p}},navigator:{onLine:true,serviceWorker:{getRegistration:async()=>undefined}},
    localStorage:{setItem(k,v){trust=[k,v]}},S:{role:"apprenant",cur:"fictif"},firebaseAuthGeneration:1,
    document:{getElementById:()=>box},queueMicrotask,confirm:()=>accept,workLabel:x=>x,toast:x=>status=x,
    isCurrentFirebaseSession:()=>current};
  ctx.window.WATFirebase=ctx.WATFirebase={environment:"staging",projectId:"wat-connect-staging",auth:{currentUser:{emailVerified:true}},
    persistenceReady:Promise.resolve(store),db:{collection:()=>({doc:()=>({get:async opts=>{
      assert.equal(opts.source,"cache");return {exists:true,data:()=>({role}),metadata:{hasPendingWrites:pending}};
    }})})}};
  const {actions,offlineReadiness}=runInNewContext(code,ctx);
  await actions.trustNour();
  if(!accept||!native||!current){
    assert.equal(trust,undefined);assert.equal(reload,false);
    if(!native)assert.match(status,/Cache en préparation/);
    return;
  }
  assert.deepEqual(trust,["wat.nour.trusted.v1","yes"]);assert.equal(path,"./nour-al-hidaya.html#nowelcome");assert.ok(reload);
  offlineReadiness();await new Promise(resolve=>setImmediate(resolve));
  assert.equal(box.textContent.split(" ")[0],!store?"NH-STORAGE":pending||role!=="apprenant"?"NH-CACHE":"NH-READY");
}
for(const options of [{},{native:false},{accept:false},{store:false},{role:"autre"},{pending:true},{current:false}])await test(options);
console.log("7 cas de préparation Android validés");
