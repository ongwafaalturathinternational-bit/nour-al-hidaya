// Recette isolée. Seules les pages du dépôt sont servies.
const {chromium}=require("playwright"),fs=require("node:fs"),assert=require("node:assert/strict");
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||"/usr/bin/chromium"});
 try {
 const page=await browser.newPage();
 page.setDefaultTimeout(3000);
 page.on('pageerror',e=>{console.error(e);process.exitCode=1});
 await page.route('**/*',r=>r.request().isNavigationRequest()?r.fulfill({contentType:'text/html',body:html}):r.abort());
 let html;
 async function start(name){
  html=fs.readFileSync(name+".html","utf8");
  const js=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).sort((a,b)=>b.length-a.length)[0];
  new Function(js);
  html=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'');
  await page.goto("https://recette.invalid/"+name);
  await page.evaluate(()=>{
   window.firebase={firestore:{FieldValue:{serverTimestamp:()=>1}}};
   window.WATFirebase={auth:{currentUser:{uid:'agent'}},ready:false};
  });
  await page.addScriptTag({content:js});
 }
 await start("finance");
 await page.evaluate(()=>{
  user=WATFirebase.auth.currentUser;canRead=true;
  transactions=["Projet A","Projet B","Projet C"].map((projectName,id)=>({id,projectName,amount:120,date:"2026-12-03",status:"validee",
   evidenceRef:id===2?"papier":"Facture · SHA256:ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"}));
 });
 const find=bytes=>page.setInputFiles("#proofLookup",{name:"renommé.pdf",mimeType:"application/pdf",buffer:Buffer.from(bytes)});
 await find("abc");
 await page.waitForFunction(()=>$("proofHits").children.length===2);
 assert.equal(await page.inputValue("#proofLookup"),"");
 await page.locator("#proofHits button").first().evaluate(e=>e.click());
 assert.match(await page.innerText("#transactionDetailContent"),/Projet A/);
 await page.evaluate(()=>clearTransactionDetails());
 await find("xyz");
 await page.waitForFunction(()=>$("proofHits").textContent.includes("Aucune empreinte"));
 await page.evaluate(()=>{evidenceHash=()=>new Promise(resolve=>window.finish=resolve)});
 await find("abc");
 await page.evaluate(async()=>{await init(null);finish("1".repeat(64))});
 assert.equal(await page.textContent("#proofHits"),"");
 await start("activites");
 await page.evaluate(()=>{
  user=WATFirebase.auth.currentUser;
  canAttendanceRead=canAttendanceManage=canFilterProject=canSelectClubVolunteers=true;
  activities=[{id:"a",projectId:"p"}];
  $("selectedActivity").add(new Option("Activité","a",true,true));
  clubVolunteers=["a","b","c"].map(id=>({id,fullName:"Bénévole "+id,status:"actif"}));
  for(const v of clubVolunteers)$("clubVolunteer").add(new Option(v.fullName,v.id));
  const sheet=[{participantRef:"a",participantType:"benevole",status:"absent",activityId:"a"},
    {participantRef:"b",participantType:"benevole",status:"present",activityId:"autre"}];
  const team=clubVolunteers.map(v=>({volunteerId:v.id,status:v.id==="c"?"propose":"confirme"}));
  const collection=name=>({doc(){return this},collection,where(){return this},limit(){return this},async get(){
   const rows=name==="attendance"?sheet:team;
   return {metadata:{fromCache:!!window.cached},size:rows.length,docs:rows.map(row=>({id:row.volunteerId,data:()=>row}))}
  }});
  WATFirebase.db={collection};$("readAssignments").click();
 });
 await page.waitForFunction(()=>$("projectVolunteers").options.length===2);
 assert.equal(await page.evaluate(()=>$("projectVolunteers").options[1].value),"b");
 await page.evaluate(()=>{$("projectVolunteers").value="b";$("projectVolunteers").onchange()});
 assert.equal(await page.inputValue("#participantRef"),"b");
 await page.evaluate(()=>{window.cached=true;$("readAssignments").click()});
 await page.waitForFunction(()=>$("assignmentFeedback").textContent.includes("indisponibles"));
 assert.equal(await page.locator("#projectVolunteers option").count(),0);
 console.log("PASS recherche par pièce, purge, affectations et pointages manquants");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
