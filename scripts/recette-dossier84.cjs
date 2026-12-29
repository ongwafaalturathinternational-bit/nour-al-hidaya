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
 for(const name of ["Ramadan","Tabaski"]){
  await page.evaluate(n=>show(n),name);await panel.locator("summary").click();
  await file(0,stock);await file(1,"facture");await file(2,"bon");await file(3,csv);
  await panel.locator("[type=number]").fill("12");
  await run(/0 \/ 0 \/ 0 \/ 0 \/ 0 \/ 1/);
  await file(4,"retour");await run(/0 \/ 0 \/ 0 \/ 0 \/ 0 \/ 0/);
  assert.match(await panel.innerText(),/12 \/ 10 \/ 2 \/ 4 \/ 1/);
  await file(3,csv.replace("D2","D1"));await run(/double/);
  await file(3,csv);await page.evaluate(()=>rows.financeTransactions[0].projectId="autre");await run(/sans correspondance/);
  await page.evaluate(()=>rows.financeTransactions[0].projectId="p");await panel.locator("[type=number]").fill("11");await run(/-1 \/ 0/);
 }
 const [d]=await Promise.all([page.waitForEvent("download"),panel.getByText("Exporter le rapprochement interne").click()]);
 const audit=require("node:fs").readFileSync(await d.path());
 assert(!audit.includes("B1")&&!audit.includes("secret.txt"));
 await panel.getByText("Préparer le bilan du dossier").click();
 assert.equal(await page.locator("[name=source]").inputValue(),"SHA256 "+sha(audit));
 assert.equal(await page.locator("[name=actual]").inputValue(),"0");
 await page.fill("[name=response]","Recompter");await page.fill("[name=date]","2026-12-02");
 await page.getByText("Enregistrer le relevé").click();
 await page.getByText("Relevé enregistré",{exact:true}).waitFor();
 await page.evaluate(()=>dash());await page.getByText("Actualiser le portefeuille").click();
 await page.getByText("Consulter les constats").click();
 await page.locator("#pilotage").getByText(/toutes périodes · 1 \/ 1/).waitFor();
 await page.evaluate(()=>show("Ramadan",["projects.read"]));
 await page.locator("[data-preparation]").waitFor();assert.equal(await panel.count(),0);
 console.log("PASS dossier Ramadan et Tabaski, écart de réception, pièce absente, distribution unique, confidentialité, jalon et pilotage");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
