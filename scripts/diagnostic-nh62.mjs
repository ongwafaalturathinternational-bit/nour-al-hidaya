import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import assert from "node:assert/strict";
const html=readFileSync("index.html","utf8");
const source=html.slice(html.indexOf("let authGeneration=0;"),html.indexOf("function clearWorkspace()"));
const reg="learning.enrollments.read",sessions="learning.sessions.manage",att="learning.attendance.manage";
async function probe(available,scopes,code=200){
  const calls=[],nodes={},node=()=>({isConnected:true,setAttribute(){},append(...args){this.children=args}});
  const user={email:"nour-recette-20261218-02@example.invalid",getIdToken:async()=>"test"};
  const staff={metadata:{},data:()=>({active:true,scopes})};
  const WATFirebase={auth:{currentUser:user},probeWebAppCheck:async()=>({status:"verified",platform:"web"}),
    webAppCheck:{getToken:async()=>({token:"test"})},db:{collection:()=>({doc:()=>({get:async()=>staff})})}};
  runInNewContext(source,{WATFirebase,window:{WAT_NOUR_AVAILABLE_SCOPES:available},canCheckWeb:()=>true,tr:x=>x,
    $:id=>nodes[id]??=node(),document:{createElement:node,createTextNode:s=>{calls.push(s);return s}},
    fetch:async url=>{calls.push(url.split("/").pop());return {status:code,ok:code===200,json:async()=>({enrollments:[],records:[]})}}});
  await nodes.checkWebButton.onclick();
  await nodes.checkWebResult.children[1].onclick();
  return calls;
}
for(const available of [undefined,[],reg]){
  assert.deepEqual(await probe(available,[reg]),["Registre · Droit déclaré, fonction indisponible","Séances · Droit absent","Présences · Droit absent"]);
}
assert.deepEqual(await probe([reg,att],[reg,sessions,att]),["enrollments","Registre · Lecture confirmée","Séances · Droit déclaré, fonction indisponible","Présences · Droit déclaré, à vérifier sur un inscrit actif"]);
assert.deepEqual(await probe([sessions],[sessions],403),["Registre · Droit absent","sessions","Séances · Accès refusé","Présences · Droit absent"]);
console.log("NH-62-03 OK");
