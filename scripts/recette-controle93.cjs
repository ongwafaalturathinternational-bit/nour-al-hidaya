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
 const row={date:"2025-04-01",fiscalYear:"2025",status:"validee"};
 const cash={...row,accountId:"a",paymentMethod:"especes",type:"recette",amount:100,evidenceRef:"SHA256:"+"a".repeat(64)};
 const db={
  financeAccounts:["a","b"].map(id=>({id,name:id,openingDate:"2025-01-01",openingBalance:0,status:"actif"})),
  financeTransactions:[{...cash,id:"T1"},{...cash,id:"T2",amount:30,type:"depense"},
    {...row,id:"T3",type:"recette",paymentMethod:"nature",amount:10},{...cash,id:"T4",status:"soumise"}],
  financeTransfers:[{...row,id:"V",sourceAccountId:"a",destinationAccountId:"b",amount:20}],
  financeReconciliations:[{...row,id:"R",accountId:"a",systemBalanceSnapshot:60,statementBalance:55,difference:-5}],
  financeBudgets:[{id:"B",year:2025}],financePeriods:[]
 };
 const {recalculateFinanceControl}=await import("../workers/finance-api/src/register-balances.mjs");
 const readLedger=(name,k,op,v)=>db[name].filter(r=>op==="=="?r[k]===v:r[k]<=v);
 const query={readLedger,countLedger:(...args)=>readLedger(...args).length,readDocument:()=>db.financeAccounts[0]};
 const result=await recalculateFinanceControl({...query,kind:"period",id:"2025"});
 const balance=await recalculateFinanceControl({...query,kind:"account",id:"a",asOfDate:row.date});
 db.financePeriods.push({year:"2025",id:"2025",snapshot:{...result.totals,receiptsCash:120,expenses:50,netCash:70}});
 const drill=process.argv.includes("--journal");
 if(drill){
  db.financeAccounts[0].openingBalance=12;
  db.financeAccounts[0].openingDate="2024-01-01";
  db.financeTransactions.push({...cash,id:"PRIOR",date:"2024-12-31",fiscalYear:"2024",amount:5},
   {...cash,id:"AFTER",date:"2025-04-02"},{...cash,id:"OTHER",accountId:"b"});
  db.financeTransfers.push({...row,id:"IN",sourceAccountId:"b",destinationAccountId:"a",amount:8,reference:"BANQUE"});
 }
 const actual=await page.evaluate(async db=>{
  window.store=db;
  window.cached=false;
  WATFirebase.db={collection:name=>({get:async()=>({metadata:{fromCache:cached,hasPendingWrites:false},docs:store[name].map(r=>({id:r.id,data:()=>r}))})})};
  const actor={uid:"agent",emailVerified:true};
  await init(actor,{exists:true,data:()=>({active:true,scopes:["finance.control.read"]})});
  $("auditPanel").open=true;
  auditYear.value="2025";renderAudit();
  const {totals,pending}=annualProjection("2025");
  return {totals,pending,text:auditOutput.textContent,balance:accountComputedBalance("a","2025-04-01")};
 },db);
 if(drill){
  const journal=page.locator("#auditOutput > details").first();
  await journal.locator("summary").click();
  await journal.locator("ol").waitFor();
  const lines=await journal.locator("li").allTextContents();
  assert.equal(lines.length,6);
  assert.match(lines[1],/PRIOR/);
  assert.match(lines[2],/BANQUE/);
  assert.match(lines.at(-1),/solde 75 FCFA/);
  assert.doesNotMatch(lines.join(" "),/OTHER|AFTER|T3|T4/);
  await journal.locator("button").first().click();
  assert.equal(await page.evaluate(()=>selectedTransaction.transaction.id),"PRIOR");
  await page.evaluate(()=>clearTransactionDetails());
  const annual=page.locator("#auditOutput table td:first-child > details");
  assert.equal(await annual.count(),9);
  for(const [i,count] of [3,1,1,4,5,2,1,2,1].entries()){
   await annual.nth(i).locator("summary").click();
   await annual.nth(i).locator("ol").waitFor();
   assert.equal(await annual.nth(i).locator("li").count(),count);
  }
  assert.doesNotMatch(await annual.first().innerText(),/PRIOR/);
  const old=await journal.locator("button").first().elementHandle();
  await page.selectOption("#auditYear","2024");
  await old.evaluate(b=>b.click());
  assert.equal(await page.evaluate(()=>selectedTransaction),null);
  assert.doesNotMatch(await page.innerText("#auditOutput"),/BANQUE/);
  console.log("PASS journal daté, 9 ventilations, solde antérieur, deux sens de transfert, pièce et changement d’exercice");
  return;
 }
 assert.deepEqual(actual.totals,{...result.totals,netCash:70});
 assert.equal(actual.pending.reduce((n,v)=>n+v,0),result.pendingCount);
 assert.equal(actual.balance,balance.balance);
 assert.match(actual.text,/2 écart.*0 valeur/);
 assert.match(actual.text,/relevé moins solde recalculé 5 FCFA/);
 assert.equal(await page.locator("#auditOutput button").count(),3);
 await page.locator("#auditOutput button").first().click();
 assert.equal(await page.evaluate(()=>selectedTransaction.transaction.id),"T1");
 await page.evaluate(async()=>{clearTransactionDetails();store.financeTransactions[0].fiscalYear="2024";await load()});
 assert.match(await page.textContent("#auditOutput"),/incomplet/);
 await page.evaluate(async()=>{cached=true;await load()});
 assert.match(await page.textContent("#auditOutput"),/cache/);
 await page.evaluate(()=>init(null));
 assert.equal(await page.textContent("#auditOutput"),"");
 console.log("PASS projections #252, faux net cohérent, rapprochement, justificatifs, exercice incohérent, cache et session");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
