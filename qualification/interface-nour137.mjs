// Réseau simulé, véritable stockage Durable Object SQLite local. Identités injectées seulement ici.
import {Miniflare} from 'miniflare';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
const {homeworkGateway}=await import(pathToFileURL('workers/learning-api/src/homework-gateway.js'));

const root="workers/learning-api/src/";
const modules=["homework-object.js","homework-durable-object.js","homework-service.js"].map(name=>({type:"ESModule",path:root+name,contents:readFileSync(root+name,"utf8")}));
const mf=new Miniflare({modules:[{type:"ESModule",path:root+"direct.js",contents:'export {NourHomework} from "./homework-object.js";export default {fetch(){return new Response(null,{status:404})}}'},...modules],compatibilityDate:"2025-09-01",durableObjects:{HOMEWORK:{className:"NourHomework",useSQLite:true}},outboundService:()=>new Response(null,{status:403})});
try{
 const ns=await mf.getDurableObjectNamespace("HOMEWORK");
 const g={group:"G1",enrollment:"I1",learner:"A",teacher:"F",lesson:"1",approved:true,testOnly:true,active:true,revoked:false,mandate:"M1",start:0,end:Date.now()+60000,due:"2099-01-01",permissions:{formateur:["liste","attribuer","corriger","publier"],apprenant:["liste","remettre"]}};
 const other={...g,group:"G2",learner:"B",enrollment:"I2",mandate:"M2"};
 const origin="https://wat-connect-staging.ongwafaalturathinternational.workers.dev";
 const proof={attest:async x=>x==="test",identity:async uid=>({uid,claims:{auth_time:1,exp:4102444800},emailVerified:true}),account:async uid=>({uid,emailVerified:true,disabled:false,validSince:0})};
 const handle=homeworkGateway({proof,readMandates:async()=>[g,other],namespace:ns});
 const {chromium}=await import("playwright");
 const browser=await chromium.launch({executablePath:"/usr/bin/chromium"});
 try{
  async function device(uid){
   const page=await browser.newPage();page.setDefaultTimeout(3500);
   await page.route("**/*",async route=>{
    const req=route.request(),url=new URL(req.url());
    if(url.origin!==origin)return route.abort();
    if(req.isNavigationRequest())return route.fulfill({contentType:"text/html",body:"<main></main>"});
    if(url.pathname==="/module.mjs")return route.fulfill({contentType:"text/javascript",body:readFileSync(process.env.WAT_MODULE)});
    if(url.pathname!=="/api/learning/homework/session")return route.abort();
    const response=await handle(new Request(req.url(),{method:"POST",headers:req.headers(),body:req.postData()}));
    return route.fulfill({status:response.status,contentType:"application/json",body:await response.text()});
   });
   await page.goto(origin);
   await page.evaluate(async uid=>{
    const {homeworkPanel,homeworkTransport}=await import("/module.mjs");
    const live=()=>true;
    const state={projectId:"wat-connect-staging",auth:{currentUser:{emailVerified:true,getIdToken:async()=>uid}},webAppCheck:{getToken:async()=>({token:"test"})}};
    const ctx=uid==="F"?{role:"formateur",group:"G1",enrollment:"I1",lesson:"1",title:"Leçon"}:{role:"apprenant"};
    homeworkPanel(document.querySelector("main"),ctx,live,homeworkTransport(state,live));
    document.querySelector("details").open=true;
   },uid);
   await page.getByText("Registre actualisé").waitFor();
   return page;
  }
  const prof=await device("F"),student=await device("A"),outsider=await device("B");
  await prof.locator("textarea").fill("Exercice intersession");await prof.getByText("Attribuer",{exact:true}).click();
  await prof.getByText("Exercice intersession",{exact:true}).waitFor();
  const refresh=async page=>page.getByText("Actualiser les devoirs").click();
  await refresh(student);await student.locator("textarea").fill("Ma réponse");
  await student.locator("input").check();await student.getByText("Remettre",{exact:true}).click();
  await student.getByText("Copie remise").waitFor();
  await refresh(prof);await prof.getByLabel("Correction").fill("Très bien");await prof.getByLabel("Note sur 20").fill("19");
  await prof.getByText("Enregistrer la correction").click();await prof.getByText("Publier à l’apprenant").waitFor();
  const second=await device("A");assert(!/Très bien|19 \/ 20/.test(await second.innerText("main")));
  await prof.getByText("Publier à l’apprenant").click();await prof.getByText("Résultat publié").waitFor();
  await refresh(second);await second.getByText("19 / 20").waitFor();
  await refresh(outsider);await outsider.waitForLoadState("networkidle");assert(!/Très bien|19 \/ 20|Ma réponse|Exercice intersession/.test(await outsider.innerText("main")));
  console.log("Chromium · interface V137, 4 contextes et SQLite local, isolation et restitution OK");
 }finally{await browser.close()}
}finally{await mf.dispose()}
