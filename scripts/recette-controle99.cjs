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
  const meta={fromCache:false,hasPendingWrites:false};
  firebase.firestore.FieldPath={documentId:()=>"id"};
  WATFirebase.auth.currentUser.emailVerified=true;
  window.login=scope=>init(WATFirebase.auth.currentUser,{exists:true,data:()=>({active:true,scopes:[scope]})});
  window.fixture={calls:0};
  const tables={financeTransactions:[{id:"op",type:"recette",amount:50,status:"validee",paymentMethod:"especes",date:"2025-02-01",fiscalYear:"2025"}],
   financeControlObservations:[{id:"obs",referenceId:"op",referenceType:"operation",severity:"elevee",status:"ouverte",description:"Constat fictif",title:"Pièce à examiner"}],
   financeControlReports:[{id:"rapport",projectId:"pr",periodStart:"2025-01-01",periodEnd:"2025-02-28",summary:"Rapport fictif",findingCount:1,title:"Synthèse"}]};
  WATFirebase.db={collection:key=>{
   let rows=tables[key]||[];
   return {doc:()=>({get:async()=>({metadata:meta,data:()=>({active:true,scopes:fixture.revoked?[]:["finance.control.read"]})})}),
    where(k,op,value){rows=rows.filter(r=>r[k]===value);return this},orderBy(){return this},limit(){return this},
    get:async options=>{
     if(key.startsWith("financeControl")){
      fixture.calls++;
      if(options.source!=="server")throw Error();
      if(fixture.defer)await new Promise(r=>fixture.resolve=r);
     }
     return {metadata:{...meta,fromCache:!!fixture.cache},docs:rows.map(row=>({id:row.id,data:()=>row}))};
    }};
  }};
  await login("finance.read");
 });
 assert.equal(await page.locator("#controlPanel").isVisible(),false);
 await page.evaluate(()=>login("finance.control.read"));
 await page.click("#controlPanel summary");
 await page.fill("#controlRef","op");
 await page.click("#controlQuery button");
 await page.click("#controlResult summary");
 await page.click("#controlResult button");
 assert.equal(await page.evaluate(()=>selectedTransaction.transaction.id),"op");
 await page.evaluate(()=>clearTransactionDetails());
 await page.selectOption("#controlKind","reports");
 await page.fill("#controlRef","pr");
 await page.click("#controlQuery button");
 await page.click("#controlResult summary");
 assert.match(await page.innerText("#controlResult"),/Rapport fictif/);
 await page.evaluate(()=>fixture.revoked=true);
 await page.click("#controlQuery button");
 assert.equal(await page.evaluate(()=>fixture.calls),2);
 assert.match(await page.innerText("#controlResult"),/indisponible/);
 await page.evaluate(()=>{fixture.revoked=false;fixture.cache=true});
 await page.click("#controlQuery button");
 assert.match(await page.innerText("#controlResult"),/indisponible/);
 await page.evaluate(()=>{fixture.cache=false;fixture.defer=true});
 await page.click("#controlQuery button");
 await page.waitForFunction(()=>!!fixture.resolve);
 await page.evaluate(async()=>{await init(null);fixture.resolve()});
 assert.equal(await page.textContent("#controlResult"),"");
 console.log("PASS mandat distinct, observation et pièce, rapport, retrait, cache et réponse tardive");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
