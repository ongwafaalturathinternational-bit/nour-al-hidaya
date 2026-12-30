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
 await page.evaluate(async()=>{
  const db={financeAccounts:["a","b","c"].map(id=>({id,name:id,openingDate:"2024-01-01",openingBalance:0,status:"actif"})),
   projects:[{id:"p",name:"Programme fictif"}],
   financeTransactions:["a","c","b"].map(id=>({id,accountId:id,projectId:"p",status:id==="b"?"soumise":"validee",type:"recette",paymentMethod:"especes",date:"2025-02-02",fiscalYear:"2025",amount:200}))};
  window.posts=[];
  WATFirebase.db={collection:name=>({get:async()=>({metadata:{fromCache:false,hasPendingWrites:false},docs:(db[name]||[]).map(r=>({id:r.id,data:()=>r}))})})};
  WATFirebase.auth.currentUser.emailVerified=true;
  window.login=rights=>init(WATFirebase.auth.currentUser,{exists:true,data:()=>({active:true,scopes:rights})});
  await login(["finance.manage","projects.read"]);
  writeFinanceRegister=async(name,data)=>{posts.push({name,data});db.financeTransfers=[{...data,id:"V",status:"validee"}]};
  confirmFinanceCreation=async()=>load();
 });
 const file=s=>({name:"confidentiel.pdf",mimeType:"application/pdf",buffer:Buffer.from(s)});
 await page.selectOption("#transferSource","a");
 await page.selectOption("#transferDestination","b");
 assert.deepEqual(await page.locator("#transferOp option").evaluateAll(a=>a.map(o=>o.value)),["","a"]);
 await page.selectOption("#transferOp","a");
 await page.fill("#transferAmount","120");
 await page.fill("#transferDate","2025-02-04");
 await page.fill("#transferReference","REF-TEST");
 await page.fill("#transferDescription","Motif fictif");
 await page.setInputFiles("#transferProof",file("preuve"));
 await page.click("#transferForm button[type=submit]");
 const box=page.locator("#transferRows details");
 await box.locator("summary").click();
 const data=await page.evaluate(()=>posts);
 assert.equal(data.length,1);
 assert.equal(data[0].data.reference,"REF-TEST");
 assert.match(data[0].data.description,/^Motif fictif \[WAT1:a:[a-f0-9]{64}\]$/);
 assert.doesNotMatch(JSON.stringify(data),/confidentiel|Programme fictif/);
 await box.locator("input").setInputFiles(file("autre"));
 await box.getByText("Fichier différent.").waitFor();
 await box.locator("input").setInputFiles(file("preuve"));
 await box.getByText("Empreinte conforme.").waitFor();
 await box.getByText(/Opération citée/).click();
 assert.equal(await page.evaluate(()=>selectedTransaction.transaction.id),"a");
 await page.evaluate(()=>clearTransactionDetails());
 await page.locator("#projectFinanceRows summary").first().click();
 await page.locator("#projectFinanceRows details details").first().waitFor();
 await page.locator("#proofLookup").evaluate(el=>{el.closest("details").open=true});
 await page.setInputFiles("#proofLookup",file("preuve"));
 await page.locator("#proofHits details").waitFor();
 await page.evaluate(()=>{$("auditPanel").open=true;auditYear.value="2025";renderAudit()});
 await page.locator("#auditOutput table details").nth(5).locator("summary").click();
 await page.locator("#auditOutput table details details").waitFor();
 await page.evaluate(()=>login(["finance.read"]));
 await box.locator("summary").click();
 await box.getByText(/Lien non confirmé/).waitFor();
 assert.equal(await box.locator("button").count(),0);
 assert.equal(await page.evaluate(()=>posts.length),1);
 console.log("PASS comptes, opération du projet, pièce locale, journal, recherche et absence de mandat projet");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
