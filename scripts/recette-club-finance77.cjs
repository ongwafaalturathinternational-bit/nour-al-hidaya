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
 await start("club-khuddam");
 assert.deepEqual(await page.evaluate(async()=>{
  user=WATFirebase.auth.currentUser;
  canAssignmentsRead=true;
  const v={id:"v",status:"actif",fullName:"Essai"},p={id:"p",status:"planifie",name:"Projet fictif"};
  const store={projects:p,volunteers:v},out=[];
  WATFirebase.db={collection:key=>({doc:()=>({key,collection:()=>({doc:()=>({key:"mission"})})})}),
    runTransaction:fn=>fn({get:ref=>({exists:!!store[ref.key],data:()=>store[ref.key]}),
     set(ref,data){store[ref.key]=data;out.push(data.status)},
     update(ref,data){this.set(ref,{...store[ref.key],...data})}})};
  const dialog=$("volunteerDetailDialog"),box=$("volunteerDetailContent");
  function open(){
   if(!dialog.open)dialog.showModal();
   box.replaceChildren();
   assignmentEditor(box,v,[p],store.mission?[{...store.mission,projectId:'p'}]:[],user,authGeneration);
   const select=box.querySelector('select');
   if(!select)return null;
   select.value='p';select.onchange();
   return box.querySelectorAll('button');
  }
  if(open())throw Error("sans mandat");
  canAssign=true;
  let buttons=open();box.querySelector("input").value="Accueil";
  await buttons[0].onclick();
  buttons=open();store.mission.assignmentRole="Autre";
  await buttons[0].onclick();
  if(out.length!==1)throw Error("conflit");
  buttons=open();await buttons[0].onclick();
  buttons=open();window.confirm=()=>true;await buttons[1].onclick();
  return out;
 }),["propose","confirme","retire"]);
 await start("finance");
 const file=buffer=>({name:'confidentiel.pdf',mimeType:'application/pdf',buffer:Buffer.from(buffer)});
 await page.setInputFiles('#evidenceFile',file("abc"));
 await page.evaluate(()=>{
  user=WATFirebase.auth.currentUser;canRead=canManage=canValidate=true;
  writeFinanceRegister=async(name,data)=>{window.submitted=data};
  confirmFinanceCreation=async()=>{};
  projects=[{id:'p',name:'Projet fictif'}];
  $("projectId").add(new Option("Projet","p",true,true));
  $("amount").value="100";$("description").value="Test";$("operationDate").value="2026-12-01";
  evidenceInput.value="REF";
  $("transactionForm").dispatchEvent(new Event("submit",{cancelable:true}));
 });
 await page.waitForFunction(()=>window.submitted);
 const data=await page.evaluate(()=>submitted);
 assert.equal(data.evidenceRef,"REF · SHA256:ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
 assert.equal(data.projectId,"p");assert(!JSON.stringify(data).includes("confidentiel"));
 await page.evaluate(()=>{
  transactions=[{...submitted,id:"1"},{...submitted,id:"2",createdBy:"autre"}];
  showTransactionDetails(transactions[0]);
  if($("transactionDetailContent").textContent.includes("Valider après"))throw Error("auto-validation");
  showTransactionDetails(transactions[1]);
  review=(t,status)=>window.result=[t.id,status];
 });
 const compare=page.locator("#transactionDetailContent input[type=file]"),approve=page.getByText("Valider après comparaison");
 await page.getByText("Même empreinte sur d’autres opérations").waitFor();
 await compare.setInputFiles(file("xyz"));await page.getByText(/Fichier différent/).waitFor();
 assert(await approve.isDisabled());
 await compare.setInputFiles(file("abc"));await approve.click();
 assert.deepEqual(await page.evaluate(()=>window.result),["2","validee"]);
 console.log("OK missions, conflit, droits, référence projet, doublon, comparaison et séparation du validateur");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
