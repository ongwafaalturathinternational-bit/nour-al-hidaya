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
  const tx={type:"recette",amount:50,status:"validee",accountId:"a",paymentMethod:"mobile_money",date:"2025-02-01",fiscalYear:"2025"};
  const move={id:"v",status:"validee",amount:20,date:tx.date,fiscalYear:"2025",sourceAccountId:"a",destinationAccountId:"b",reference:"=ESSAI"};
  window.store={
   financeAccounts:["a","b"].map(id=>({id,name:id,type:id==="a"?"mobile_money":"banque",openingBalance:100,openingDate:"2024-01-01",status:"actif"})),
   financeTransactions:[{...tx,id:"x",date:"2024-12-31",fiscalYear:"2024"},{...tx,id:"d",amount:30,type:"depense"},
    {...tx,id:"p",status:"soumise"},{...tx,id:"n",accountId:null,paymentMethod:"nature"},{...tx,id:"u",accountId:null}],
   financeTransfers:[move,{...move,id:"w",date:"2025-03-01"}],
   financeReconciliations:[{id:"r",accountId:"a",status:"validee",date:tx.date,fiscalYear:"2025",statementBalance:97,difference:-3,systemBalanceSnapshot:100}]
  };
  WATFirebase.db={collection:name=>({get:async()=>({metadata:{fromCache:false,hasPendingWrites:false},docs:(store[name]||[]).map(r=>({id:r.id,data:()=>r}))})})};
  WATFirebase.auth.currentUser.emailVerified=true;
  await init(WATFirebase.auth.currentUser,{exists:true,data:()=>({active:true,scopes:["finance.control.read"]})});
  downloadCsv=rows=>{window.csv=rows.map(row=>row.map(csvCell).join(";")).join("\n")};
 });
 if(process.argv.includes("--gifts")){
  await page.evaluate(async()=>{
   const t={...store.financeTransactions.find(t=>t.id==="n"),category:"don",projectId:"r",evidenceRef:"test"};
   store.projects=[{id:"r",name:"Ramadan"},{id:"t",name:"Tabaski"}];
   store.financeTransactions.push({...t,id:"r"},{...t,id:"t",projectId:"t"},{...t,id:"z",projectId:"inconnu"},{...t,id:"e",evidenceRef:" "});
   await load();
  });
  await page.click("#bookPanel summary");await page.selectOption("#bookYear","2025");
  const view=page.locator("#bookView"),boxes=view.locator('input[type=checkbox]');
  assert.equal(await boxes.count(),0);
  await page.evaluate(async()=>{canProjectsRead=true;await load()});
  await page.selectOption("#bookYear","2025");
  assert.equal(await boxes.count(),2);
  await boxes.first().click();
  assert.match(await view.innerText(),/Réceptions retenues · Ramadan · 50/);
  assert.doesNotMatch(await view.innerText(),/Réceptions retenues · Tabaski/);
  await boxes.last().click();
  assert.match(await view.innerText(),/Réceptions retenues · Tabaski · 50/);
  for(const code of ["654","7542"])assert.match(await view.locator("tr").filter({hasText:code}).first().innerText(),/100/);
  await boxes.first().click();await boxes.last().click();
  assert.doesNotMatch(await view.innerText(),/Réceptions retenues/);assert.equal(await view.locator("tr").filter({hasText:"7542"}).count(),0);
  console.log("OK · mandat, justificatif, séparation des projets, double entrée hors trésorerie et retrait");
  return;
 }
 if(process.argv.includes("--guide")){
  await page.evaluate(async()=>{
   const base={...store.financeTransactions[0],date:"2025-01-02",fiscalYear:"2025",paymentMethod:"virement",accountId:"b",category:"cotisation",evidenceRef:"TEST"};
   store.financeTransactions.push({...base,id:"cot"},{...base,id:"sans",evidenceRef:""},{...base,id:"vente",category:"vente"});
   await load();
  });
  await page.click("#bookPanel summary");
  await page.selectOption("#bookYear","2025");
  const view=page.locator("#bookView"),field=view.locator('select[aria-label^="Cotisation"]');
  assert.equal(await field.count(),1);
  for(const choice of ["411","701",""]){
   await field.selectOption(choice);
   for(const code of ["411","701"])assert.equal(await view.getByRole("button",{name:new RegExp("^"+code)}).count(),Number(choice===code));
  }
  await view.getByText(/Facturation · contrôler/).click();
  await view.locator('select[aria-label^="Vente"]').selectOption("0");
  const d={type:"FV",ifu:"test",client:{name:"test",address:"test",ifu:"test"},items:[{name:"test",quantity:1,price:50,taxGroup:"A"}],payment:[{name:"ESPECES",amount:50}]};
  for(const [patch,msg] of [[{},/Montant rapproché/],[{type:"FA"},/référence/],[{items:[{quantity:"1"}]},/OpenAPI/],[{payment:[{name:"VIREMENT",amount:51}]},/différent/],[{secret:"interdit"},/inconnu/]]){
   await view.locator('input[type=file]').setInputFiles({name:"test.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({...d,...patch}))});
   await view.locator('[role=status]:not(:empty)').waitFor();
   const result=await view.locator('[role=status]').innerText();
   assert.match(result,msg);assert.doesNotMatch(result,/secret|interdit/);
  }
  await field.selectOption("701");
  await page.click("#bookPanel summary");await page.waitForFunction(()=>!bookView.childElementCount);
  console.log("OK · cotisation, balance, rapprochement, erreurs DGI, confidentialité et fermeture");
  return;
 }
 if(process.argv.includes("--book")){
  await page.click("#bookPanel summary");
  await page.selectOption("#bookYear","2025");
  const view=page.locator("#bookView");
  assert.match(await view.innerText(),/Débit 70 FCFA · Crédit 70 FCFA/);
  assert.match(await view.innerText(),/2 opération.*exclue/);
  await view.getByText("a · a",{exact:true}).click();
  assert.match(await view.locator("section").innerText(),/Report 150 FCFA · solde signé 80 FCFA/);
  await view.locator("section").getByText("Pièce",{exact:true}).click();
  assert.equal(await page.evaluate(()=>selectedTransaction.transaction.id),"d");
  await page.evaluate(()=>clearTransactionDetails());
  await view.getByText(/Journal de travail/).click();
  assert.equal(await view.locator(":scope > details tr").count(),4);
  await page.selectOption("#bookYear","2024");
  assert.match(await view.innerText(),/Débit 250 FCFA · Crédit 250 FCFA/);
  assert.equal(await view.locator("section tr").count(),0);
  const verdict=await page.evaluate(()=>{
   const checks=[];
   for(const pair of [[...transfers,transfers[0]],[{...transfers[0],amount:0}],[{...transfers[0],destinationAccountId:"a"}]]){
    try{workingBook("2025","2025-12-31",accounts,transactions,pair);checks.push(false)}
    catch(e){checks.push(/double|invalide/.test(e.message))}
   }
   return checks;
  });
  assert.deepEqual(verdict,[true,true,true]);
  await page.evaluate(()=>init(null));
  assert.equal(await view.textContent(),"");
  console.log("PASS ouverture, report, balance, journal, grand livre, pièce, exclusions, doublons, session");
  return;
 }
 await page.click("#cashPanel summary");
 async function report(id){
  await page.selectOption("#cashAccount",id);
  await page.fill("#cashFrom","2025-02-01");
  await page.fill("#cashUntil","2025-02-28");
  await page.click("#cashPeriod button");
  return page.innerText("#cashReport");
 }
 const wallet=await report("a");
 assert.match(wallet,/Report · 150 FCFA.*Sorties 50 FCFA.*Solde final 100 FCFA/);
 assert.match(wallet,/-3 FCFA/);
 assert.match(wallet,/1 opération.*sans compte/);
 await page.getByText("Exporter le relevé CSV").click();
 const csv=await page.evaluate(()=>window.csv);
 assert.ok(csv.includes('"-30"')&&csv.includes("'=ESSAI"));
 await page.locator("#cashReport td button").first().click();
 assert.equal(await page.evaluate(()=>selectedTransaction.transaction.id),"d");
 await page.evaluate(()=>clearTransactionDetails());
 assert.match(await report("b"),/Entrées 20 FCFA.*Solde final 120 FCFA/);
 await page.evaluate(()=>{store.financeTransfers.push(store.financeTransfers[0]);return load()});
 assert.match(await report("a"),/Doublon/);
 assert.equal(await page.locator("#cashReport button").count(),0);
 await page.evaluate(()=>init(null));
 assert.equal(await page.innerText("#cashReport"),"");
 console.log("PASS report, soldes banque et mobile, exclusions, écart, CSV signé, pièce, doublon et déconnexion");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
