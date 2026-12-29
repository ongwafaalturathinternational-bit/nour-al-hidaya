// Aucun appel distant. Seules les commandes de lecture sont admises par la fixture.
const {chromium}=require("playwright"),assert=require("node:assert/strict");
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||"/usr/bin/chromium"});
 try{
 const page=await browser.newPage({viewport:{width:360,height:760}});
 page.setDefaultTimeout(3500);
 const origin="https://wat-connect-staging.ongwafaalturathinternational.workers.dev";
 await page.route("**/*",r=>r.request().url()===origin+"/projets"?r.fulfill({contentType:"text/html",body:'<div id="suivi"></div>'}):r.abort());
 await page.goto(origin+"/projets");
 await page.addScriptTag({path:"lib/wat-pilotage.js"});
 await page.evaluate(()=>{
  const grant={exists:true,metadata:{},data:()=>({active:window.allowed,scopes:["projects.read"]})};
  const user={uid:"fictif",getIdToken:async()=>true};
  const ref={doc:()=>ref,collection:()=>ref,onSnapshot:()=>()=>{},limit:()=>({get:async()=>({metadata:{},size:0,docs:[]})}),get:async()=>grant};
  window.WATFirebase={auth:{currentUser:user},db:ref,environment:"staging",projectId:"wat-connect-staging",webAppCheck:{getToken:async()=>({token:true})}};
  window.calls=[];
  window.fetch=async(_,req)=>{
   const {action,projectId}=JSON.parse(req.body);
   window.calls.push(action);
   if(action==="access")return Response.json({ok:true,actions:["report"]});
   if(action!=="report")throw Error("write");
   return Response.json({ok:true,lotId:"LOT",revision:1,projectId,initial:18,distributed:10,returned:2,remaining:10});
  };
  window.openProject=name=>{window.allowed=true;WATPilotage.project({id:"p",name},user,["projects.read"])};
 });
 for(const name of ["Ramadan","Tabaski"]){
  await page.evaluate(n=>openProject(n),name);
  await page.getByText("Stocks et justificatifs",{exact:true}).click();
  await page.fill("[name=lotId]","LOT");await page.fill("[name=expectedRevision]","1");
  await page.getByText("Confirmer",{exact:true}).click();
  const use=page.getByText("Utiliser ce relevé pour planifier",{exact:true});
  await use.click();
  const inputs=page.locator("[data-preparation] input");
  assert.deepEqual(await inputs.evaluateAll(list=>list.slice(0,3).map(i=>i.value)),["18","10","2"]);
  await inputs.nth(3).fill("6");await inputs.nth(4).fill("2");
  assert.match(await page.locator("[data-preparation]").innerText(),/Unités manquantes · 2/);
  await inputs.first().fill("19");
  assert.doesNotMatch(await page.locator("[data-preparation]").innerText(),/Relevé du lot/);
  page.once("dialog",d=>d.dismiss());await use.click();
  assert.equal(await inputs.first().inputValue(),"19");
  await page.evaluate(()=>window.allowed=false);await use.click();
  await page.locator("#suivi").waitFor({state:"hidden"});
 }
 assert.deepEqual(await page.evaluate(()=>window.calls),["access","report","access","report"]);
 console.log("PASS Ramadan et Tabaski · relevé, solde, refus de remplacement et retrait du mandat");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
