// Interface réelle sur origine locale interceptée. Aucun accès Firebase ou Cloudflare.
const {chromium}=require("playwright"),fs=require("node:fs"),assert=require("node:assert/strict");
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||"/usr/bin/chromium"});
 try{
  const page=await browser.newPage();
  page.setDefaultTimeout(4000);
  await page.route("**/*",r=>{
   const path=new URL(r.request().url()).pathname;
   if(path==="/")return r.fulfill({contentType:"text/html",body:"<main></main>"});
   if(["/lib/wat-nour-write-receipt.mjs","/lib/wat-nour-office-queue.mjs"].includes(path))return r.fulfill({contentType:"text/javascript",body:fs.readFileSync("."+path)});
   return r.abort();
  });
  await page.goto("https://localhost/");
  const show=(role,scope)=>page.evaluate(async([role,scope])=>{
   const {homeworkPanel}=await import("/lib/wat-nour-write-receipt.mjs");
   const root=document.querySelector("main");root.replaceChildren();
   window.WATFirebase={projectId:"wat-connect-staging",auth:{currentUser:{uid:"test"}}};
   const teacher=role==="formateur";
   homeworkPanel(root,{role,lesson:"1",lang:"fr"},()=>true,{
    list:async()=>({actions:[],items:[{scope,id:"devoir",lecon:"1",consigne:"Exemple",etat:teacher?1:0,texte:"travail",actions:[teacher?"corriger":"remettre"]}]}),
    send:()=>{window.sent=true}
   });
   root.querySelector("details").open=true;
  },[role,scope]);
  const click=async label=>{
   await page.fill("input[type=password]","essai hors réseau");
   await page.getByRole("button",{name:label}).click();
  };
  for(const role of ["apprenant","formateur"]){
   await show(role,"M1");
   await page.fill("textarea","contenu "+role);
   await click("Chiffrer ce brouillon");
   await page.getByText(/Copie locale chiffrée/).waitFor();
   await show(role,"M2");await click("Relire ce brouillon");
   await page.getByText(/Vérifiez la phrase/).waitFor();
   assert.equal(await page.inputValue("textarea"),"");
   await show(role,"M1");
   if(role==="apprenant")await page.check("input[type=checkbox]");
   else await page.fill("input[type=number]","15");
   await click("Relire ce brouillon");await page.getByText(/Relisez avant/).waitFor();
   assert.equal(await page.inputValue("textarea"),"contenu "+role);
   if(role==="apprenant")assert.equal(await page.isChecked("input[type=checkbox]"),false);
   else assert.equal(await page.inputValue("input[type=number]"),"");
   await page.fill("textarea","révision");await click("Chiffrer ce brouillon");
   await page.getByText(/Copie locale chiffrée/).waitFor();
   assert.equal(await page.evaluate(()=>!!window.sent),false);
  }
  console.log("V151 · isolation par mandat, révision privée et absence d’envoi OK");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
