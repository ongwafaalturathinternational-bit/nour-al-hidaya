// Toutes les lectures et écritures sont simulées dans le navigateur isolé.
const {chromium}=require("playwright"),assert=require("node:assert/strict");
const sha=b=>require("node:crypto").createHash("sha256").update(b).digest("hex");
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||"/usr/bin/chromium"});
 try{
 const page=await browser.newPage({viewport:{width:360,height:760},serviceWorkers:"block"});
 page.setDefaultTimeout(3500);
 await page.route("**/*",r=>r.request().url()==="https://example.test/"?r.fulfill({contentType:"text/html",body:'<div id="suivi"></div><div id="pilotage"></div>'}):r.abort());
 await page.goto("https://example.test/");
 await page.addScriptTag({path:"lib/wat-pilotage.js"});
 const stock=JSON.stringify({projectId:"p",lot:null,revision:null,initial:12,issued:10,returned:2,physical:4,proofs:[sha("retour")+"=2"]},null,2);
 const invoice=sha("facture"),hash=sha(stock);
 await page.evaluate(({invoice,hash})=>{
  window.allowed=true;
  const user={uid:"fake"},scopes=["projects.read","projects.manage","finance.read"];
  const grant={exists:true,metadata:{},data:()=>({active:window.allowed,scopes})};
  const project={id:"p",name:"Ramadan",code:"R",status:"en_cours"};
  window.rows={projects:[project],milestones:[{id:"s",date:"2026-12-01",code:"STOCK-"+hash.slice(0,12).toUpperCase(),source:"SHA256 "+hash}],
   financeTransactions:[{id:"f",date:"2026-12-01",projectId:"p",type:"depense",amount:5000,status:"validee",evidenceRef:"A · SHA256:"+invoice,paymentMethod:"especes"}]};
  const collection=k=>({doc:id=>({id,collection,onSnapshot:()=>()=>{},get:async()=>grant}),where:()=>collection(k),limit:()=>({get:async()=>{
    const docs=(rows[k]||[]).map(d=>({id:d.id,data:()=>d}));return {metadata:{},docs,size:docs.length};
  }})});
  window.firebase={firestore:{FieldValue:{serverTimestamp:()=>0}}};
  window.WATFirebase={auth:{currentUser:user},db:{collection,runTransaction:fn=>fn({get:async()=>({exists:false}),set:(ref,data)=>rows.milestones.push({...data,id:ref.id})})}};
  window.show=(name,grants=scopes)=>WATPilotage.project({...project,name},user,grants);
  window.dash=()=>WATPilotage.open(user,{scopes:["projects.read"]});
 },{invoice,hash});
 const panel=page.locator("[data-campaign-file]"),file=async(i,data)=>panel.locator("[type=file]").nth(i).setInputFiles({name:"secret.txt",mimeType:"text/plain",buffer:Buffer.from(data)});
 const run=async text=>{await panel.getByText("Comparer les documents").click();await panel.locator("[role=status]").filter({hasText:text}).waitFor()};
 const csv="distribution;beneficiaire;sorties;retours\nD1;B1;6;2\nD2;B1;4;0";
 const stub=(projectId,stockHash,changes={})=>({projectId,stockHash,invoiceHash:sha("ancien"),receiptHash:sha("retour"),distributionHash:sha("csv"),returns:[],expense:"ancienne",amountXof:5,...changes});
 const prior=stub("autre",sha("avant"));
 const other=stub("p",sha("second"),{invoiceHash:sha("retour"),receiptHash:sha("diff")});
 const saved=async d=>{
   const data=JSON.stringify(d);
   await page.evaluate(({d,hash})=>rows.milestones.push({code:"DOSSIER-"+d.stockHash.slice(0,20).toUpperCase(),id:d.stockHash,source:"SHA256 "+hash,target:1,actual:1,date:"2026-12-02",projectId:d.projectId}),{d,hash:sha(data)});
   return {name:"local.json",mimeType:"application/json",buffer:Buffer.from(data)};
 };
 const a=await saved(prior),b=await saved(other);
 await page.evaluate(()=>show("Tabaski"));await panel.locator("summary").click();
 if(process.argv.includes("--originals")){
  const d=stub("p",hash,{invoiceHash:invoice,expense:"f",amountXof:5000,receiptHash:sha("bon"),distributionHash:sha(csv),returns:[sha("retour")],gaps:[0,0,0,0,0,0]});
  await panel.locator("[type=file]").last().setInputFiles(await saved(d));
  for(const [i,v] of [stock,"facture","bon",csv,"retour"].entries())await file(i,v);
  const audit=panel.getByText("Vérifier les originaux du dossier");
  await audit.click();await panel.getByText(/5 originaux concordants/).waitFor();
  await file(4,"modifié");await audit.click();await panel.getByText(/Contrôle incomplet/).waitFor();
  await file(4,"retour");await page.evaluate(()=>rows.financeTransactions[0].status="soumise");
  await audit.click();await panel.getByText(/Contrôle incomplet/).waitFor();
  console.log("Original, substitution et retrait de validation OK");return;
 }
 if(process.argv.includes("--lots")){
  const d=stub("p",sha("lot1"),{invoiceHash:invoice,expense:"f",amountXof:5000,received:12,counts:{issued:10,returned:2,people:1},gaps:[0,0,0,0,0,0],internal:{finance:{other:0}}});
  const f=await saved(d),duplicate=await saved({...d,stockHash:sha("lot2")});
  const input=panel.locator("[type=file]").last(),run=async items=>{
   await input.setInputFiles(items);await panel.getByText("Établir le bilan des lots sélectionnés").click();
  };
  await run([f,f]);
  await panel.getByText(/0 \/ 5000 \/ 5000 \/ 0/).waitFor();
  await panel.getByText(/Lots à examiner .*1 \/ 0/).waitFor();
  const [file]=await Promise.all([page.waitForEvent("download"),panel.getByText("Exporter le bilan des lots").click()]);
  const body=require("fs").readFileSync(await file.path(),"utf8");
  assert.match(body,/5000 · 12 · 10 · 2 · 8 · 1/);
  assert.doesNotMatch(body,/secret|B01|facture/);
  for(const selected of [[a],[f,duplicate]]){
   await run(selected);await panel.getByText(/Bilan indisponible/).waitFor();
   assert.equal(await panel.getByText("Exporter le bilan des lots").count(),0);
  }
  console.log("OK bilan, pièces interprojets, achat répété, net distribué et alerte de compte");return;
 }
 const importFiles=panel.locator("[type=file]").last();
 const compare=async text=>{await panel.getByText("Comparer les dossiers enregistrés").click();await panel.locator("[role=status]").filter({hasText:text}).waitFor()};
 await importFiles.setInputFiles([a,b,a]);await compare(/distincts · 2 .* examiner · 2/);
 assert.match(await panel.innerText(),/Réception .* ↔ Achat/);
 await importFiles.setInputFiles([a,a]);await compare(/impossible/);
 await importFiles.setInputFiles([a,{...b,buffer:Buffer.from(JSON.stringify({...other,amountXof:10}))}]);await compare(/impossible/);
 await importFiles.setInputFiles([a]);
 await file(0,stock);await file(1,"facture");await file(2,"bon");await file(3,csv);await file(4,"retour");
 await panel.locator("[type=number]").fill("12");
 await run(/pièces communes · 1 . 1/);
 await panel.getByText("Préparer le bilan du dossier").click();
 assert.equal(await page.locator("[name=actual]").inputValue(),"0");
 assert.match(await page.locator("[name=risk]").inputValue(),/Revoir/);
 await page.evaluate(()=>{rows.financeTransactions.push({...rows.financeTransactions[0],projectId:"autre",id:"dup"})});
 await importFiles.setInputFiles([]);await run(/même pièce · 1/);
 await page.evaluate(()=>{rows.financeTransactions.pop();rows.financeTransactions[0].accountId="compte";rows.financeReconciliations=[{id:"a",accountId:"compte",status:"validee",date:"2026-12-02",difference:-15}]});
 await run(/FCFA. · -15/);
 await page.evaluate(()=>window.allowed=false);await importFiles.setInputFiles([a,b]);await panel.getByText("Comparer les dossiers enregistrés").click();
 await page.locator("#suivi").waitFor({state:"hidden"});
 console.log("PASS double usage entre rôles et projets, doublon d’export, fichier altéré, écart de compte et retrait de mandat");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
