const {chromium}=require("playwright"),fs=require("node:fs"),assert=require("node:assert/strict");
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||"/usr/bin/chromium"});
 try{
 const ctx=await browser.newContext();
 await ctx.route("**/*",route=>{
  const path=new URL(route.request().url()).pathname;
  if(path==="/")return route.fulfill({contentType:"text/html",body:"<main></main>"});
  if(["/wat-nour-office-queue.mjs","/wat-nour-write-receipt.mjs"].includes(path))return route.fulfill({contentType:"text/javascript",body:fs.readFileSync("lib"+path)});
  return route.abort();
 });
 async function init(){
  const page=await ctx.newPage();page.setDefaultTimeout(3500);await page.goto("https://test.invalid/");
  await page.evaluate(async()=>{
   const {homeworkPanel}=await import("/wat-nour-write-receipt.mjs");
   const {homeworkVault}=await import("/wat-nour-office-queue.mjs");
   window.WATFirebase={projectId:"wat-connect-staging",auth:{currentUser:{uid:"F"}}};
   window.vault=(uid="A",group="G")=>homeworkVault(uid,{role:"apprenant",group},()=>true);
   homeworkPanel(document.querySelector("main"),{role:"formateur",lesson:"1",enrollment:"I",group:"G",lang:"fr"},()=>true);
   document.querySelector("details").open=true;
  });
  return page;
 }
 let p=await init();
 const phrase="exemple local fictif";
 await p.locator("textarea").fill("Consigne privée");await p.locator("input").fill(phrase);await p.getByText("Conserver la consigne chiffrée").click();
 await p.getByText("Consigne chiffrée sur cet appareil.").waitFor();
 if(process.argv.includes("--history")){
  const result=await p.evaluate(async phrase=>{
   const {homeworkVault}=await import("/wat-nour-office-queue.mjs");
   const v=await homeworkVault("F",{role:"formateur",lesson:"1",enrollment:"I",group:"G"},()=>true);
   const start=Date.now();let i=0;
   for(const consigne of ["Deux","Trois","Quatre"]){
    const before=await v.restore(phrase);i++;Date.now=()=>start+i*3600000;
    await v.save({op:"draft",cle:crypto.randomUUID(),consigne},phrase,before.cle);
   }
   const prior=await v.restore(phrase,2);
   const last=await v.restore(phrase);
   let blocked=0;
   try{await v.restore(phrase,3)}catch{blocked++}
   Date.now=()=>start+25*3600000;
   try{await v.restore(phrase,2)}catch{blocked++}
   return [last.consigne,prior.consigne,last.cle===prior.cle,(await v.restore(phrase,1)).consigne,blocked];
  },phrase);
  assert.deepEqual(result,["Quatre","Deux",true,"Trois",2]);
  await p.close();p=await init();
  await p.locator("select").selectOption("1");await p.locator("input").fill(phrase);
  await p.getByText("Restaurer la consigne").click();
  await p.waitForFunction(()=>document.querySelector("textarea").value==="Trois");
  console.log("Historique formateur · plafond, échéances distinctes, relecture après fermeture OK");return;
 }
 if(process.argv.includes("--revision")){
  p.on("dialog",d=>d.accept());
  await p.locator("textarea").fill("Nouvelle consigne");
  await p.locator("input").fill(phrase);
  await p.getByText("Conserver la consigne chiffrée").click();
  await p.waitForFunction(()=>!document.querySelector("input").value);
  const proof=await p.evaluate(async pass=>{
   const {homeworkVault}=await import("/wat-nour-office-queue.mjs");
   const context={role:"formateur",group:"G",enrollment:"I",lesson:"1"};
   const v=await homeworkVault("F",context,()=>true);
   const current=await v.restore(pass);
   const edit=consigne=>v.save({op:"draft",cle:crypto.randomUUID(),consigne},pass,current.cle);
   const writes=await Promise.allSettled([edit("A"),edit("B")]);
   const latest=await v.restore(pass);
   const command={op:"attribuer",cle:crypto.randomUUID(),consigne:latest.consigne,groupe:"G",eleve:"I",lecon:"1"};
   let calls=0;
   const lost={send(){calls++;throw Error("interruption")}};
   for(const [c,prior] of [[current,undefined],[command,current.cle],[{...command,groupe:"X"},latest.cle],[command,latest.cle]]){
    try{await v.send(c,pass,lost,prior)}catch{}
   }
   const pending=await v.restore(pass);
   let protectedWrite=false;
   try{await edit("Ecrasement")}catch{protectedWrite=true}
   const receipt=await v.send(pending,pass,{send:async(_,c)=>({cle:c.cle,id:c.cle})});
   return [current.consigne,writes.filter(r=>r.status==="fulfilled").length,calls,protectedWrite,pending.cle===command.cle,receipt.id===command.cle];
  },phrase);
  assert.deepEqual(proof,["Nouvelle consigne",1,1,true,true,true]);
  console.log("Nour · révision concurrente, remise privée bloquée, attribution et reprise après interruption OK");return;
 }
 const id=await p.evaluate(async phrase=>{
  const v=await vault(),c={op:"remettre",cle:crypto.randomUUID(),id:"D",texte:"copie privée",accord:true};
  try{await v.send(c,phrase,{send(){throw Error("hors ligne")}})}catch{}
  try{await v.save({...c,cle:crypto.randomUUID()},phrase);throw Error("écrasement")}catch(e){if(e.message==="écrasement")throw e}
  return c.cle;
 },phrase);
 await p.close();p=await init();
 await p.locator("input").fill(phrase);await p.getByText("Restaurer la consigne").click();
 await p.waitForFunction(()=>document.querySelector("textarea").value==="Consigne privée");
 assert.deepEqual(await p.evaluate(async phrase=>{
  const v=await vault(),c=await v.restore(phrase);let denied=0;
  for(const [uid,group,pw] of [["B","G",phrase],["A","H",phrase],["A","G","autre phrase fictive"]]){
   try{await (await vault(uid,group)).restore(pw)}catch{denied++}
  }
  try{await v.send(c,phrase,{send:()=>({cle:c.cle,id:"autre"})})}catch{denied++}
  const restored=await v.restore(phrase);
  await v.send(restored,phrase,{send:()=>({cle:c.cle,id:"D"})});
  try{await v.restore(phrase)}catch{denied++}
  return [c.cle,denied];
 },phrase),[id,5]);
 console.log("Nour · fermeture, sauvegarde, impossibilité de substitution et reçu vérifié OK");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
