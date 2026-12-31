// Exécuter avec le chemin du registre de qualification remises-nour.mjs. Aucun service distant.
const {chromium}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs");
const {DatabaseSync}=require("node:sqlite"),{pathToFileURL}=require("node:url");
(async()=>{
 const {ouvrir}=await import(pathToFileURL(process.argv[2]));
 const dir=fs.mkdtempSync("/tmp/liaison132-"),path=dir+"/test.db";
 const r=ouvrir(path,uid=>({uid,testOnly:true,attested:true,verified:true,until:Date.now()+30000}));
 const db=new DatabaseSync(path);
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||"/usr/bin/chromium"});
 try{
  db.exec("INSERT INTO lecons VALUES('1',1);INSERT INTO inscriptions VALUES('INS','G','A',1),('AUTRE','G','B',1)");
  for(const [id,role] of [["A","apprenant"],["B","apprenant"],["F","formateur"]])
   db.prepare("INSERT INTO acces VALUES(?,?,?,0,?,1)").run(id,"G",role,Date.now()+60000);
  const p=await browser.newPage();p.setDefaultTimeout(3500);
  await p.route("**/*",route=>route.request().isNavigationRequest()?route.fulfill({contentType:"text/html",body:"<main></main>"}):
   route.request().url()==="https://test.invalid/module.mjs"?route.fulfill({contentType:"text/javascript",body:fs.readFileSync("lib/wat-nour-write-receipt.mjs")}):route.abort());
  await p.goto("https://test.invalid/");
  let uid="F",lost=false;
  await p.exposeFunction("list",ctx=>r.transport(uid).list(ctx));
  await p.exposeFunction("send",async(ctx,cmd)=>{
   const result=await r.transport(uid).send(ctx,cmd);
   if(cmd.op==="remettre"&&!lost){lost=true;throw Error("interruption")}
   return result;
  });
  async function open(id,connected=true){
   uid=id;
   await p.evaluate(async([role,connected])=>{
    const {homeworkPanel}=await import("/module.mjs");
    const host=document.createElement("div");document.querySelector("main").replaceChildren(host);
    homeworkPanel(host,{role,lang:"fr",lesson:"1",title:"Exercice",group:"G",enrollment:"INS"},()=>true,connected?{list,send}:null);
    host.querySelector("details").open=true;
   },[id==="F"?"formateur":"apprenant",connected]);
   if(connected)await p.getByText("Registre actualisé").waitFor();
  }
  await p.context().grantPermissions(["clipboard-read","clipboard-write"]);
  await open("F",false);await p.locator("textarea").fill("Exercice fictif");
  await p.getByText("Copier la consigne",{exact:false}).click();
  await p.getByText("Consigne copiée",{exact:false}).waitFor();
  assert.equal(await p.evaluate(()=>navigator.clipboard.readText()),"Exercice\n\nExercice fictif\n\nhttps://test.invalid/nour-al-hidaya#revision-1");
  await open("F");await p.locator("textarea").fill("Calcul");await p.getByText("Attribuer",{exact:true}).click();
  await p.getByText("Calcul",{exact:true}).waitFor();
  await open("B");assert.equal(await p.locator("section").count(),0);
  await open("A");await p.locator("textarea").fill("42");await p.locator("input").check();
  await p.context().setOffline(true);await p.getByText("Remettre",{exact:true}).click();
  await p.getByText("Réessayer le même envoi").waitFor();await p.context().setOffline(false);
  await p.getByText("Réessayer le même envoi").click();await p.getByText("42",{exact:true}).waitFor();
  assert.equal(db.prepare("select count(*) n from actions where etape=1").get().n,1);
  await open("F");await p.getByLabel("Correction").fill("Bonne réponse");await p.getByLabel("Note sur 20").fill("18");
  await p.getByText("Enregistrer la correction").click();await p.getByText("Publier à l’apprenant").waitFor();
  await open("A");assert(!/Bonne réponse|18 \/ 20/.test(await p.innerText("main")));
  await open("F");await p.getByText("Publier à l’apprenant").click();await p.getByText("Publier à l’apprenant").waitFor({state:"detached"});
  await open("A");await p.getByText("Bonne réponse").waitFor();
  db.exec("UPDATE inscriptions SET actif=0");
  await p.getByText("Actualiser les devoirs").click();await p.getByText("Bonne réponse").waitFor({state:"detached"});
  console.log("Interface et registre, reprise après perte du reçu, confidentialité et publication OK");
 }finally{await browser.close();db.close();r.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
