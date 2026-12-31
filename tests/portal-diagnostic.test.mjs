import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";

test("App Check sur demande, refus du natif et suppression des résultats tardifs",async()=>{
  const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
  const user={emailVerified:true},elements={},$=id=>elements[id]??={};
  let finish,calls=0;
  const state={auth:{currentUser:user},environment:"staging",projectId:"wat-connect-staging",
    probeWebAppCheck(){calls++;return new Promise(resolve=>finish=resolve)}};
  const window={},location={origin:"https://wat-connect-staging.ongwafaalturathinternational.workers.dev"};
  const added=[];
  $("checkWebResult").append=(...nodes)=>added.push(...nodes);
  const document={createElement:tag=>({tag,setAttribute(){}})};
  const context=vm.createContext({document,window,location,WATFirebase:state,$,tr:x=>x});
  vm.runInContext(html.slice(html.indexOf("function canCheckWeb"),html.indexOf("async function access("))+
    html.slice(html.indexOf("function recipeReadChecks"),html.indexOf("function clearWorkspace()")),context);
  const click=$("checkWebButton").onclick;
  assert.equal(calls,0);
  window.Capacitor={isNativePlatform:()=>true};
  await click();
  delete window.Capacitor;
  $("checkWeb").hidden=true;
  await click();
  assert.equal(calls,0);
  $("checkWeb").hidden=false;
  const first=click();
  await click();
  assert.equal(calls,1);
  finish({status:"verified",platform:"web"});
  await first;
  assert.match($("checkWebResult").textContent,/confirmé/);
  assert.equal(added.filter(n=>n.tag==="button").length,1);
  const second=click();
  vm.runInContext("++authGeneration",context);
  $("checkWebResult").textContent="";
  finish({status:"verified",platform:"web"});
  await second;
  assert.equal($("checkWebResult").textContent,"");
  assert.equal(added.filter(n=>n.tag==="button").length,1);
});

test("la WebView Android 12 peut réinitialiser la session sans Object.hasOwn",()=>{
  const source=readFileSync(new URL("../lib/espace.js",import.meta.url),"utf8");
  const code=source.match(/function profileCards\(role\)\{[\s\S]*?\n  \}/)?.[0];
  assert.ok(code);
  const cards={replaceChildren(){}};
  vm.runInNewContext("delete Object.hasOwn;"+code+";profileCards(null);profileCards('constructor')",
    {measureSets:{},el:()=>cards});
  assert.equal(cards.hidden,true);
});
