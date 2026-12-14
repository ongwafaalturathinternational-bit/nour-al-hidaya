import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
import {editorialTransition as step,createEditorialHandler} from "../workers/governance-api/src/editorial.mjs";

const scopes=["draft","submit","approve","publish","archive","restore"].map(a=>"editorial."+a);
const id="demo-0001", title={fr:"Formation",en:"Training",ar:"التدريب"};
const content={type:"news",programme:"",title,body:title,date:"2027-01-01"};
const run=(head,action,uid,extra={},prior)=>step(head,{action,id,expected:head?.revision??0,...extra},uid,scopes,prior);
const draft=run(null,"draft","a",{content}).next;
const submitted=run(draft,"submit","a").next;
const approved=run(submitted,"approve","b").next;
const published=run(approved,"publish","c").next;

test("V22 accepte le flux trilingue projeté sans champs internes",()=>{
  const html=readFileSync("site-institutionnel.html","utf8");
  const src=html.slice(html.indexOf("const langs=['ar','en','fr'];"),html.indexOf("const routeTypes="));
  const validate=vm.runInNewContext(src+"\nvalidateFeed");
  const feed={records:[{id,revision:published.revision,...published.content}],revision:1,schema:"wat-editorial-public/v2"};
  assert.equal(validate(feed),true);
  feed.records[0].actor="a";
  assert.equal(validate(feed),false);
});
test("Refus de publication directe, auto-approbation et écrasement concurrent",()=>{
  assert.equal(run(draft,"publish","b").status,409);
  assert.equal(run(submitted,"approve","a").status,403);
  assert.equal(run(approved,"publish","b").status,403);
  assert.equal(run(approved,"publish","a").status,403);
  assert.equal(run(approved,"publish","b",{expected:2}).status,409);
  assert.equal(run(approved,"publish","b",{content}).status,400);
  assert.equal(step(approved,{action:"publish",id,expected:3},"b",[]).status,403);
});
test("Restaurer produit une nouvelle révision à approuver",()=>{
  const archive=run(published,"archive","b").next;
  const restored=run(archive,"restore","c",{source:1},draft).next;
  assert.equal(restored.revision,6);
  assert.equal(restored.state,"draft");
  assert.equal(restored.reviewer,null);
  assert.equal(run(restored,"publish","b").status,409);
});
test("Langue absente, média non qualifié, date invalide et Club hors catalogue",()=>{
  for(const patch of [{title:{fr:"fr"}},{type:"photo"},{date:"2027-02-29"},{type:"programme",programme:"club-khuddam"}])
    assert.equal(run(null,"draft","a",{content:{...content,...patch}}).status,400);
});
test("Le traitement privé exige staging activé, App Check et identité vérifiée",async()=>{
  const handler=createEditorialHandler({config:{environment:"staging",firebaseProjectId:"wat-connect-staging"},verifyAppCheck:async()=>true});
  const env={WAT_ENV:"staging",FIREBASE_PROJECT_ID:"wat-connect-staging",WAT_ENABLE_EDITORIAL:"true"};
  const req=new Request("https://localhost/api/editorial/manage",{method:"POST"});
  assert.equal((await handler(req,{})).status,503);
  assert.equal((await handler(req,env)).status,403);
  req.headers.set("X-Firebase-AppCheck","fiction");
  assert.equal((await handler(req,env)).status,401);
});
