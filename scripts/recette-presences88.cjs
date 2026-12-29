// Registres fictifs uniquement. Aucune communication externe.
const {chromium}=require("playwright"),assert=require("node:assert/strict");
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||"/usr/bin/chromium"});
 try{
 const page=await browser.newPage({viewport:{width:360,height:760}});
 page.setDefaultTimeout(3500);
 await page.route("**/*",r=>r.abort());
 await page.setContent('<div id="suivi"></div>');
 await page.addScriptTag({path:"lib/wat-pilotage.js"});
 await page.evaluate(()=>{
  const user={uid:"test"},scopes=["projects.read","activities.read","attendance.read"];
  const activity={id:"a",projectId:"p",title:"Distribution",status:"realisee",activityDate:"2026-12-18"};
  const data={activities:[activity],attendance:[["B1","present"],["B2","absent"],["B3","present"],["B3","absent"],["B4","present"],["V1","present","benevole"]].map(([participantRef,status,participantType="beneficiaire"])=>({activityId:"a",participantRef,status,participantType}))};
  window.reads=[];window.activity=activity;
  const collection=k=>({doc:id=>({collection,onSnapshot:()=>()=>{},get:async()=>({metadata:{},exists:true,data:()=>k==="activities"?activity:{active:true,scopes}})}),where:()=>collection(k),limit:()=>({get:async()=>{
    reads.push(k);const docs=(data[k]||[]).map(d=>({id:d.id,data:()=>d}));return {metadata:{},docs,size:docs.length};
  }})});
  window.WATFirebase={auth:{currentUser:user},db:{collection}};
  window.show=s=>WATPilotage.project({id:"p",name:"Tabaski"},user,s||scopes);show();
 });
 const box=page.locator("[data-activity-control]");
 await box.locator("summary").click();await box.locator("select").selectOption("a");
 await box.locator("input").setInputFiles({name:"distribution.csv",mimeType:"text/csv",buffer:Buffer.from("distribution;beneficiaire;sorties;retours\nD1;B1;3;1\nD2;B1;2;0\nD3;B2;1;0\nD4;B3;1;0")});
 await box.locator("button").click();
 await box.getByText(/communes .*1 . 1 . 1/).waitFor();
 assert.match(await box.innerText(),/exclues .*1 . 1 .*7 . 1 . 6/);
 assert(!/B1|V1/.test(await box.innerText()));
 await page.getByText("Rapprocher les registres du projet").click();
 await page.getByText(/Références bénéficiaires présentes.*2/).waitFor();
 assert(!/bénévoles confirmés/i.test(await page.locator("#suivi").innerText()));
 assert(!(await page.evaluate(()=>reads)).some(x=>["volunteers","financeTransactions"].includes(x)));
 await page.evaluate(()=>activity.projectId="autre");await box.locator("button").click();
 await box.getByText(/Indisponible/).waitFor();
 await page.evaluate(()=>show(["projects.read"]));await page.locator("[data-preparation]").waitFor();assert.equal(await box.count(),0);
 console.log("PASS action sociale, séparation Club et Finance, conflits, changement de projet et bilan agrégé");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
