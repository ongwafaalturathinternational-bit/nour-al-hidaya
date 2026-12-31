const {chromium}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs");
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||"/usr/bin/chromium"});
 try{
  const p=await browser.newPage();p.setDefaultTimeout(4000);
  let requests=0;
  await p.route("**/*",r=>{
   if(r.request().isNavigationRequest())return r.fulfill({contentType:"text/html",body:"<main></main>"});
   if(r.request().url()==="https://test.invalid/lib/wat-nour-write-receipt.mjs")return r.fulfill({contentType:"text/javascript",body:fs.readFileSync("lib/wat-nour-write-receipt.mjs")});
   requests++;return r.abort();
  });
  await p.goto("https://test.invalid/");
  await p.evaluate(async()=>{
   const {homeworkPanel}=await import("/lib/wat-nour-write-receipt.mjs");
   window.render=(role,service)=>{
    const host=document.createElement("div");document.querySelector("main").replaceChildren(host);
    homeworkPanel(host,{role,lesson:"1",title:"Leçon",lang:"fr",enrollment:"PRIVE",group:"GROUPE"},()=>true,service);
    host.querySelector("details").open=true;
   };
   render("formateur");
  });
  await p.locator("textarea").fill("Fiche de lecture");
  const [file]=await Promise.all([p.waitForEvent("download"),p.getByText("Télécharger la consigne").click()]);
  assert.equal(fs.readFileSync(await file.path(),"utf8"),"Leçon\n\nFiche de lecture\n\n/nour-al-hidaya#revision-1");
  assert.equal(await p.getByText("Attribuer",{exact:true}).count(),0);
  await p.evaluate(()=>render("apprenant"));
  assert.equal(await p.locator("textarea").count(),0);
  await p.evaluate(()=>{
   window.calls=[];
   render("apprenant",{list:async()=>({actions:[],items:[{id:"D",etat:0,actions:["remettre"],consigne:"<b>Devoir</b>"}]}),send:async(c,cmd)=>{calls.push(cmd);return {id:"D",cle:cmd.cle}}});
  });
  await p.locator("textarea").fill("Copie autorisée");
  await p.getByText("Remettre",{exact:true}).click();
  assert.equal(await p.evaluate(()=>calls.length),0);
  await p.locator("input").check();await p.getByText("Remettre",{exact:true}).click();
  assert.deepEqual(await p.evaluate(()=>Object.keys(calls[0]).sort()),["accord","cle","id","op","texte"]);
  assert.equal(await p.locator("b").count(),0);
  await p.evaluate(()=>render("apprenant",{list:async()=>({actions:[],items:[{id:"D",etat:2,actions:[],texte:"Copie",retour:"Secret",note:12}]}),send:()=>{}}));
  await p.getByText("Copie",{exact:true}).waitFor();
  assert.doesNotMatch(await p.innerText("main"),/Secret|12 \/ 20/);
  assert.equal(requests,0);console.log("OK interfaces Nour, consentement, absence d’identifiants et de lecture anticipée");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
