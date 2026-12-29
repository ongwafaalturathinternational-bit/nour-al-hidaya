// Isolated DOM exercise. No external requests, account or Firebase instance.
const {chromium}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs");
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||"/usr/bin/chromium"});
 try{
 const p=await browser.newPage();
 await p.route("**/*",r=>r.abort());
 await p.setContent('<html lang="fr"><div id="suivi"></div></html>');
 await p.addScriptTag({path:"lib/wat-pilotage.js"});
 await p.evaluate(()=>{
 const staff={active:true,scopes:["projects.manage","activities.read","attendance.read","volunteers.read","finance.read"]};
 const records={milestones:[],volunteers:[{id:"v",volunteerId:"v",assignmentRole:"Logistique",status:"confirme"}],
 attendance:[{activityId:"a",participantType:"benevole",participantRef:"v",status:"present"}],
 activities:[{projectId:"p",id:"a",status:"realisee"}],
 financeBudgets:[{name:"Campagne",status:"actif",amount:600,year:2026,category:"projet"}],
 financeTransactions:["soumise","validee","rejetee"].map((status,i)=>({status,type:"depense",category:"social",projectId:"p",date:"2026-10-01",amount:100*(i+1),paymentMethod:"especes"}))};
 const query=name=>({doc(id){return {collection:query,id,onSnapshot(){},get:async()=>({exists:true,data:()=>staff,metadata:{}})}},limit(){return this},where(){return this},get:async()=>({metadata:{},docs:(records[name]||[]).map(item=>({id:item.id,data:()=>item}))})});
 window.firebase={firestore:{FieldValue:{serverTimestamp:()=>1}}};
 const user={uid:"test"};
 window.WATFirebase={auth:{currentUser:user},db:{collection:query,runTransaction:fn=>fn({get:async()=>({exists:false}),set:(ref,item)=>records.milestones.push({...item,id:ref.id})})}};
 window.launch=()=>WATPilotage.project({id:"p",status:"en_cours",code:"R",name:"Ramadan"},user,staff.scopes);
 window.records=records;window.staff=staff;launch();
 });
 p.setDefaultTimeout(2500);
 await p.getByText("Préparer une distribution").click();
 const inputs=p.locator("[data-preparation] input");
 for(const [i,v] of [12,4,1,5,2].entries())await inputs.nth(i).fill(String(v));
 const click=t=>p.getByText(t,{exact:true}).first().click();
 await click("Reporter le besoin dans un jalon");
 assert.equal(await p.locator("[name=target]").inputValue(),"5");
 assert.equal(await p.locator("[name=actual]").inputValue(),"");
 assert.equal(await p.locator("[name=risk]").inputValue(),"Unités manquantes 1");
 await p.locator("[name=response]").fill("Compléter la préparation");
 await p.locator("[name=date]").fill("2026-10-02");
 await click("Enregistrer le relevé");
 await p.getByText("Relevé enregistré",{exact:true}).waitFor();
 assert.equal(await p.evaluate(()=>records.milestones[0].actual),null);
 await click("Actualiser un indicateur à une nouvelle date");
 await p.locator("details button").filter({hasText:"DISTRIBUTION ·"}).click();
 assert.equal(await p.locator("[name=date]").inputValue(),"");
 assert.equal(await p.locator("[name=code]").inputValue(),"DISTRIBUTION");
 await click("Rapprocher les registres du projet");
 await p.getByText("Logistique · 1 / 1").waitFor();
 assert.match(await p.locator("#suivi").innerText(),/600 \/ 200 \/ 400.*100 \/ 300/);
 await p.evaluate(()=>{staff.scopes=["projects.read"];launch()});
 await p.getByText("Préparer une distribution").waitFor();
 assert.equal(await p.locator("[data-preparation] button").count(),1);
 assert.doesNotMatch(await p.locator("#suivi").innerText(),/FCFA|Logistique/);
 console.log("PASS projet, plan de campagne, consolidation budgétaire, missions, lecture seule");
 await p.setContent('<p id="office-history-summary"></p><ul id="office-history-items"></ul>');
 const source=fs.readFileSync("lib/wat-nour-office.mjs","utf8");
 const part=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)));
 await p.addScriptTag({content:`
 const translate=k=>k,historyPage={input:{enrollmentId:"learner"},records:[
 {sessionDate:"2026-10-01",sessionId:"one",status:"present"},
 {sessionDate:"2026-11-01",sessionId:"two",status:"absent"},
 {sessionDate:"2026-11-02",sessionId:"three",status:"excused"}]};
 const sessionPage={input:{groupId:"A"},attendanceLearners:[{enrollmentId:"learner"}]};
 const sessionRegister={hidden:false},generation=1,page=null,directoryHistory=null,busy=false,queueBusy=false,queued=false;
 const request=async(action,{groupId})=>{
   if(action!=="sessionRegister"||groupId!=="A")throw Error();
   return {records:historyPage.records.map(r=>({...r,lesson:"Cours "+r.sessionId}))}
 };
 ${part('  function lessonLookup(', '  function clearRegisterLinks(')}
 function paint(){
 ${part('    const loaded=historyPage','    historyNext.hidden')}
 }
 paint();`});
 await p.selectOption("#office-period","2026-11");
 assert.equal(await p.locator("li").count(),2);
 await click("missedLessons");
 await p.getByText(/Cours two/).waitFor();
 assert.match(await p.locator("body").innerText(),/Cours three/);
 assert.doesNotMatch(await p.locator("body").innerText(),/Cours one/);
 await p.evaluate(()=>{sessionPage.attendanceLearners=[];paint()});
 assert.equal(await p.locator("button").count(),0);
 console.log("PASS suivi mensuel, séances manquées, retrait du groupe");
 } finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
