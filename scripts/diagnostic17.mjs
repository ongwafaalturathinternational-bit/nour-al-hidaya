import assert from "node:assert/strict";
import vm from "node:vm";
import fs from "node:fs";
const source=fs.readFileSync("index.html","utf8");
const code=source.slice(source.indexOf('$("checkWebButton").onclick'),source.indexOf('function clearWorkspace()'));
for(const scenario of ["verified","denied","expired","changed","other"]){
 const result={append(...x){this.nodes=x}},button={},u={email:scenario==="other"?"test@example.invalid":"nour-recette-20261218-02@example.invalid",getIdToken:async()=>"mock"};
 const scopes=["learning.enrollments.read","learning.sessions.manage","learning.attendance.manage"];
 const auth={currentUser:u},calls=[];
 const db={collection:()=>({doc:()=>({get:async()=>({metadata:{},data:()=>({active:true,scopes})})})})};
 const ctx={authGeneration:1,$:id=>({checkWeb:{},checkWebResult:result,checkWebButton:button})[id],
  WATFirebase:{auth,db,webAppCheck:{getToken:async()=>({token:"mock"})},probeWebAppCheck:async()=>({status:scenario==="denied"?"denied":"verified",platform:"web"})},
  window:{WAT_NOUR_AVAILABLE_SCOPES:scopes},canCheckWeb:user=>user===auth.currentUser,tr:x=>x,
  document:{createTextNode:x=>x,createElement:()=>({isConnected:true,setAttribute(){},append(x){this.textContent+=x}})},
  fetch:async(path,options)=>{
    assert.equal(options.method??"GET","GET");assert.match(path,/^\/api\/learning\/groups\/NOUR-REC-20261218-01-GROUPE\/(sessions|enrollments)$/);
    calls.push(path);
    if(scenario==="changed")auth.currentUser=null;
    return {ok:scenario!=="expired",status:scenario==="expired"?403:200,json:async()=>({records:[],enrollments:[]})};
  }};
 vm.runInNewContext(code,ctx);await button.onclick();
 if(["other","denied"].includes(scenario)){assert.equal(result.nodes,undefined);continue}
 const [,check,info]=result.nodes;await check.onclick();
 assert.equal(calls.length,scenario==="changed"?1:2);
 if(scenario==="changed")assert.equal(info.textContent,"");
 else assert.match(info.textContent,scenario==="expired"?/Accès refusé/:/Lecture confirmée/);
}
console.log("PASS 5 cas App Check et lecture limitée");
