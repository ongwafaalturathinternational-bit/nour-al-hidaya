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
  const grant={exists:true,metadata:{},data:()=>({active:window.allowed,scopes:["projects.read","projects.manage"]})};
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
  window.openProject=name=>{window.allowed=true;WATPilotage.project({id:"p",status:"en_cours",name},user,["projects.read","projects.manage"])};
 });
 for(const campaign of ["Ramadan","Tabaski"]){
  await page.evaluate(n=>openProject(n),campaign);
  const root=page.locator("[data-preparation]"), review=page.locator("[data-review]");
  await root.locator("summary").first().click();await review.locator("summary").click();
  for(const [i,n] of ["18","10","2"].entries())await root.locator("input").nth(i).fill(n);
  await review.locator("input").first().fill("9");
  const add=review.getByText("Ajouter une pièce de retour");
  const file={name:"fictif.pdf",mimeType:"application/pdf",buffer:Buffer.from("test")};
  for(let i=0;i<2;i++){
   await add.click();await review.locator("input[type=file]").last().setInputFiles(file);
   await review.locator("input[type=number]").last().fill("1");
  }
  await review.getByText(/Pièce en double/).waitFor();
  const transfer=review.getByText("Préparer le constat du projet");
  assert(await transfer.isDisabled());
  await review.locator("input[type=file]").last().setInputFiles({...file,buffer:Buffer.from("autre")});
  await review.getByText(/Écart des pièces 0/).waitFor();
  await transfer.click();
  const field=k=>page.locator('[name="'+k+'"]');
  assert.equal(await field("actual").inputValue(),"9");assert.equal(await field("target").inputValue(),"10");
  assert.match(await field("risk").inputValue(),/physique -1/);
  const [d]=await Promise.all([page.waitForEvent("download"),review.getByText("Exporter le bordereau des empreintes").click()]);
  const data=require("node:fs").readFileSync(await d.path());
  assert.equal(await field("source").inputValue(),"SHA256 "+require("node:crypto").createHash("sha256").update(data).digest("hex"));
  assert(!data.includes("fictif.pdf"));
  await review.getByText("Retirer la pièce").last().click();
  await review.getByText(/Écart des pièces -1/).waitFor();
  await page.evaluate(()=>window.allowed=false);await review.getByText("Exporter le bordereau des empreintes").click();
  await page.locator("#suivi").waitFor({state:"hidden"});
 }
 console.log("PASS écarts, doublon, empreinte, jalon et révocation");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
