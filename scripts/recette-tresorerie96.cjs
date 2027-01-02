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
 if(process.argv.includes("--flows")||process.argv.includes("--shares")||process.argv.includes("--match")||process.argv.includes("--vault")||process.argv.includes("--split")||process.argv.includes("--posting")||process.argv.includes("--commitments")){
  await page.evaluate(async()=>{
   const tx={...store.financeTransactions[1],accountId:"b",paymentMethod:"virement",projectId:"r",category:"logistique",evidenceRef:"fictif",counterparty:"Fournisseur fictif"};
   store.projects=[{id:"r",name:"Ramadan"},{id:"s",name:"Tabaski"}];
   store.financeTransactions.push({...tx,id:"achat"},{...tx,id:"stock",projectId:"s"},{...tx,id:"don",category:"don",type:"recette"},{...tx,id:"inconnu",projectId:"x"},{...tx,id:"vide",evidenceRef:""});
   store.financeBudgets=["r","s","s"].map((id,i)=>({id:"b"+i,projectId:id,name:"Lot "+i,year:2025,category:"projet",amount:100,status:"actif"}));
   await load();
  });
  await page.click("#bookPanel summary");await page.selectOption("#bookYear","2025");
  const view=page.locator("#bookView");
  assert.equal(await view.locator('[aria-label^="Imputation "]').count(),0);
  await page.evaluate(async()=>{canProjectsRead=true;await load()});
  await page.selectOption("#bookYear","2025");
  const report=view.locator("details").filter({hasText:"Budgets · rapprochement"});
  await report.locator(":scope > summary").click();
  if(process.argv.includes("--flows")){
   const flows=report.locator("details").filter({hasText:"Flux et engagements par projet"});
   await flows.locator(":scope > summary").click();
   const totals=flows.locator("table").first();
   assert.match(await totals.innerText(),/Ramadan · r\s+30 FCFA\s+60 FCFA\s+-30 FCFA/);
   assert.doesNotMatch(await flows.innerText(),/inconnu/);
   await flows.getByText(/Ramadan · r · pièces/).click();
   await flows.getByText("Vérifier la pièce").first().click();
   assert.equal(await page.evaluate(()=>selectedTransaction.transaction.projectId),"r");
   const result=await page.evaluate(()=>{
    const allowed=new Map([["r",{}]]),t=transactions.find(x=>x.id==="achat");
    const parts=(code)=>[{code,amount:12},{code:"4011",amount:18}];
    const choices=new Map([[t,[{parts:parts("6041")},{parts:parts("6011"),note:"Changement fictif"}]]]);
    const book=workingBook("2025","2025-12-31",accounts,transactions,transfers,choices,allowed);
    const report=compareBudgets("2025","2025-12-31",allowed,budgets,transactions);
    const {details}=commitmentReport(report,[{ref:"BC-1",budget:"b0",date:"2025-01-01",amount:50,paid:["achat"]}],"2025","2025-12-31");
    const map=projectFlows(book,allowed,details),r=map.get("r");
    return [map.size,r.outflow,r.due,r.after,r.rows.find(p=>p.source===t).step];
   });
   assert.deepEqual(result,[1,60,20,-50,2]);
   console.log("OK · flux projet, autorisations, révision ventilée, reliquat et pièce source");return;
  }
  if(process.argv.includes("--commitments")){
   const add=async(ref,amount)=>{
    await report.getByText("Ajouter un engagement documenté").click();
    await report.locator("select").selectOption("b0");
    await report.getByLabel("Référence du bon").fill(ref);
    await report.getByLabel("Date d’engagement").fill("2025-01-31");
    await report.getByLabel("Montant engagé").fill(String(amount));
    await report.locator("input[type=checkbox]").check();
    await report.getByText("Calculer le reste à payer").click();
   };
   await add("BC-01",50);
   const totals=report.locator("table").first();
   assert.match(await totals.innerText(),/60 FCFA\s+20 FCFA\s+20 FCFA\s+80.0 %/);
   assert.equal(await totals.getByText("À arbitrer").count(),2);
   await add("bc-01",60);
   assert.match(await report.innerText(),/déjà retenue/);
   await report.getByLabel("Référence du bon").fill("BC-02");
   await report.getByText("Calculer le reste à payer").click();
   assert.match(await report.innerText(),/en double/);
   await report.getByText("Retirer de la simulation").click();
   assert.match(await totals.innerText(),/60 FCFA\s+0 FCFA\s+40 FCFA/);
   console.log("OK · acompte, reste dû, affectations ambiguës, doublons et retrait");return;
  }
  if(process.argv.includes("--shares"))await page.evaluate(async()=>{
   store.financeTransactions.push({...store.financeTransactions.find(t=>t.id==="achat"),id:"second"});await load();
  });
  else {
  assert.match(await report.innerText(),/60\.0 %/);assert.match(await report.innerText(),/Lot 1 · b1 \/ Lot 2 · b2/);
  assert.doesNotMatch(await report.innerText(),/inconnu/);
  assert.equal(await view.locator('[aria-label^="Imputation "]').count(),3);
  }
  if(process.argv.includes("--shares"))await page.selectOption("#bookYear","2025");
  await view.getByText(/Achats et recettes ·/).click();
  if(process.argv.includes("--shares")){
   const split=view.getByLabel("Imputation achat",{exact:true}).locator("..").locator("details");
   await split.locator("summary").click();
   const amounts=split.getByLabel("Part en FCFA"),codes=split.getByLabel("Compte de ventilation");
   await codes.nth(0).selectOption("6041");await codes.nth(1).selectOption("4011");
   await amounts.nth(0).fill("12");await amounts.nth(1).fill("18");
   await split.getByText("Appliquer la ventilation").click();
   await view.getByLabel("Imputation second").selectOption("4011");
   const panel=view.locator("details").filter({hasText:"Lettrage des dettes"});
   await panel.locator("summary").click();
   await panel.getByLabel("Compte de tiers").selectOption("4011");
   await panel.getByPlaceholder("Référence de la pièce antérieure").fill("ANT-1");
   await panel.getByPlaceholder("Solde à l’ouverture").fill("48");
   await panel.getByLabel(/18 FCFA \/ 30 FCFA/).check();
   await panel.getByText("Rapprocher avec le report").click();
   assert.match(await panel.locator("table").innerText(),/30 FCFA/);
   await panel.getByText("Ajouter un règlement").click();
   await panel.getByLabel(/second/).check();
   await panel.getByText("Rapprocher avec le report").click();
   assert.match(await panel.innerText(),/Soldé/);
   await view.getByRole("button",{name:/^4011 ·/}).click();
   await view.getByLabel("Interroger le compte").fill("second");
   assert.match(await view.locator("section").innerText(),/solde signé 0 FCFA/);
   assert.equal(await view.locator("section tr").count(),2);
   assert.equal(await page.evaluate(()=>settlementShare({amount:30},[{parts:[{code:"4011",amount:30}]},{parts:[{code:"4011",amount:7},{code:"6041",amount:23}]}],"4011")),7);
   console.log("OK · dernière ventilation, complément, solde et interrogation");return;
  }

  if(process.argv.includes("--match")){
   const entry=view.getByLabel("Imputation achat",{exact:true});
   await entry.selectOption("4011");
   const panel=view.locator("details").filter({hasText:"Lettrage des dettes"});
   await panel.locator("summary").click();
   await panel.getByLabel("Compte de tiers").selectOption("4011");
   await panel.getByPlaceholder("Référence de la pièce antérieure").fill("ANT-1");
   const amount=panel.getByPlaceholder("Solde à l’ouverture");
   await amount.fill("20");
   await panel.locator("input[type=checkbox]").check();
   await panel.getByText("Rapprocher avec le report").click();
   assert.match(await panel.innerText(),/Lettrage refusé/);
   await amount.fill("50");await panel.getByText("Rapprocher avec le report").click();
   assert.match(await panel.innerText(),/20 FCFA/);assert(await entry.isDisabled());
   await view.getByRole("button",{name:/^4011 ·/}).click();
   assert.match(await view.locator("section").innerText(),/solde signé -20 FCFA/);
   await panel.getByText("Délettrer").click();assert(await entry.isEnabled());
   assert.equal(await page.evaluate(()=>{
    const a={id:"a",accountId:"k",counterparty:"a",amount:5,evidenceRef:"f",status:"validee",type:"recette",date:"2025-03-01"},b={...a,id:"b",counterparty:"b"};
    try{matchOpening([{code:"412",ref:"A1",amount:10,ids:["a","b"]}],[a,b],new Map([[a,"412"],[b,"412"]]),"2025","2025-12-31",new Map());return false}catch{return true}
   }),true);
   console.log("OK · lettrage partiel, dépassement, tiers distincts, solde et délettrage");return;
  }
  if(process.argv.includes("--vault")){
   await view.getByLabel("Imputation achat",{exact:true}).selectOption("6011");
   const vault=view.locator("details").filter({hasText:"Sauvegarde chiffrée du dossier"});
   await vault.locator("summary").click();
   const pass=require("node:crypto").randomUUID(),input=vault.getByLabel("Phrase de sauvegarde");
   await input.fill(pass);
   const wait=page.waitForEvent("download");
   await vault.getByText("Enregistrer le dossier chiffré").click();
   const bytes=fs.readFileSync(await (await wait).path());
   assert(!bytes.includes("achat")&&!bytes.includes(pass));assert.equal(await input.inputValue(),"");
   await view.getByLabel("Imputation achat",{exact:true}).selectOption("6041");
   await vault.locator("summary").click();
   async function read(buffer){
    await input.fill(pass);
    await vault.locator("input[type=file]").setInputFiles({name:"essai.watb",mimeType:"application/octet-stream",buffer});
    await vault.getByText("Restaurer le dossier").click();
   }
   const changed=Buffer.from(bytes);changed[changed.length-1]^=1;
   await read(changed);await vault.getByText(/Opération refusée/).waitFor();
   assert.equal(await view.getByLabel("Imputation achat",{exact:true}).inputValue(),"6041");
   page.once("dialog",d=>d.accept());
   await read(bytes);await view.getByText(/Dossier restauré/).waitFor();
   assert.equal(await view.getByLabel("Imputation achat",{exact:true}).inputValue(),"6011");
   await vault.locator("summary").click();
   await page.evaluate(()=>{user.uid="autre-agent"});
   await read(bytes);await vault.getByText(/Opération refusée/).waitFor();
   console.log("OK · fichier chiffré, retour à l’imputation, altération et compte distinct refusés");return;
  }
  if(process.argv.includes("--split")){
   const split=view.getByLabel("Imputation achat",{exact:true}).locator("..").locator("details");
   await split.locator("summary").click();
   const amounts=split.getByLabel("Part en FCFA"),codes=split.getByLabel("Compte de ventilation");
   await codes.nth(0).selectOption("6041");await codes.nth(1).selectOption("4091");
   await amounts.nth(0).fill("12");await amounts.nth(1).fill("17");
   await split.getByText("Appliquer la ventilation").click();
   assert.match(await split.innerText(),/somme doit/);
   await amounts.nth(1).fill("18");await split.getByText("Appliquer la ventilation").click();
   await split.locator("summary").click();await amounts.nth(0).fill("15");await amounts.nth(1).fill("15");
   await split.getByText("Contrepasser et remplacer").click();
   assert.match(await split.innerText(),/Indiquez le motif/);
   await split.getByPlaceholder("Motif de correction obligatoire").fill("Clé rectifiée");
   await split.getByText("Contrepasser et remplacer").click();
   await view.getByText(/Journal de travail/).click();
   await view.getByText(/Contrepassation 1/).waitFor();
   assert.match(await view.innerText(),/Débit 220 FCFA · Crédit 220 FCFA/);
   assert.match(await view.innerText(),/Clé rectifiée/);
   assert.equal(await view.getByLabel("Imputation achat",{exact:true}).count(),1);
   await view.getByRole("button",{name:/^4091 ·/}).click();
   assert.match(await view.locator("section").innerText(),/solde signé 15 FCFA/);
   await view.getByText(/À-nouveaux/).click();
   assert.match(await view.innerText(),/Total des reports\s+250 FCFA\s+250 FCFA/);
   console.log("OK · reports, ventilation, refus déséquilibre, correction motivée, journal et grand livre");return;
  }
  for(const [id,key] of [["achat","6011"],["stock","6041"],["don","7041"]]){
   await view.getByLabel("Imputation "+id).selectOption(key);
   assert.equal(await view.getByRole("button",{name:new RegExp("^"+key+" ·")}).count(),1);
  }
  assert.match(await view.innerText(),/Débit 220 FCFA · Crédit 220 FCFA/);
  await view.getByLabel("Imputation achat").selectOption("4011");
  assert.equal(await view.getByRole("button",{name:/^6011 ·/}).count(),0);
  assert.equal(await view.getByRole("button",{name:/^4011 ·/}).count(),1);
  await page.evaluate(async()=>{canProjectsRead=false;await load()});
  assert.equal(await view.locator('[aria-label^="Imputation "]').count(),0);
  assert.equal(await report.count(),0);
  console.log("OK · enveloppes concurrentes, justificatifs, projets autorisés, achats, don et règlement fournisseur");return;
 }
 if(process.argv.includes("--stock-audit")){
  await page.click("#bookPanel summary");await page.selectOption("#bookYear","2025");
  const panel=page.locator("#smtAudit");await panel.locator("summary").click();
  const text="reference;origine;ouverture;cloture\nR;achat;70;20\nB;autre;0;10";
  const read=async data=>{
   await panel.locator("input").setInputFiles({name:"stock.csv",mimeType:"text/csv",buffer:Buffer.from(data)});
   await panel.getByText("Constituer le dossier de contrôle").click();
  };
  await read(text);await panel.getByText("VA 2025 · Variation des achats").waitFor();
  assert.match(await panel.innerText(),/Variation des achats[^\n]*-50/);
  await page.locator('[aria-label="GB 2025"]').evaluate(e=>e.dispatchEvent(new Event("input")));
  assert.equal(await panel.locator("table").count(),0);
  await read(text+"\nr;autre;2;3");await panel.getByText(/double ou ligne/).waitFor();
  assert.equal(await page.evaluate(t=>stockComparison(t,{previous:{adjustments:[{type:"Stock",id:"R",numbers:[7,10]}]},adjustments:[{type:"Stock",id:"B",numbers:[3,2]}]}).issues.length,text),1);
  console.log("Stocks, variation achats, écart, doublon et invalidation OK");return;
 }
 if(process.argv.includes("--credits")||process.argv.includes("--lignes163")){
  await page.click("#bookPanel summary");await page.selectOption("#bookYear","2025");
  assert.equal(await page.locator("#invoiceBundle").count(),1);
  assert.deepEqual(await page.evaluate(()=>{
   const base={ifu:"TEST",client:{ifu:"FICTIF",name:"Client",address:"Test"},type:"FV",items:[{name:"Article",price:30,quantity:4,taxGroup:"A"}],payment:[{name:"ESPECES",amount:90}]};
   const credit={...base,reference:"TEST-1",type:"FA",items:[{...base.items[0],quantity:2}],payment:[{name:"ESPECES",amount:10}]};
   const read=(...items)=>salesReview([base,...items],"TEST-1",{source:{amount:95}});
   base.items.push({...base.items[0],name:"Autre",quantity:10});
   const copy=changes=>({...credit,items:[{...credit.items[0],...changes}]});
   const detail=read(credit,copy({quantity:1}));
   if(detail.remaining[0][5]!==1||detail.remaining[1][5]!==10)throw Error("Solde par article");
   for(const group of [[credit,copy({quantity:3})],[copy({price:29})],[copy({name:"Inconnu"})],[copy({taxGroup:"B"})],[credit,{...credit,items:[copy({quantity:1}).items[0],copy({quantity:1}).items[0]]}]]){
    let ok=false;try{read(...group)}catch{ok=true}if(!ok)throw Error("Avoir incompatible");
   }
   base.items.pop();
   const r=read(credit);let refused=0;
   for(const set of [[credit,credit],[{...credit,reference:"TEST-2"}],[{...credit,client:{...base.client,ifu:"AUTRE"}}],[{...credit,aib:"A"}],[{...credit,items:[{...base.items[0],quantity:5}]}]]){
    try{read(...set)}catch{refused++}
   }
   return [r.balance,r.gap,r.rows[1][4],refused];
  }),[-20,-5,-60,5]);
  console.log("Avoirs, écarts, solde et cinq rejets OK");return;
 }
 if(process.argv.includes("--notes-sn")){
  await page.click("#bookPanel summary");await page.selectOption("#bookYear","2025");
  assert.deepEqual(await page.evaluate(()=>{
   const line={debit:0,credit:180,piece:{ref:"P1",date:"2025-01-01",source:{projectId:"TEST",reference:"R1",evidenceRef:"DOC"}}};
   const balance={prior:0,debit:0,credit:180,net:-180,lines:[line]};
   const parts=[["CW",-100,"R1"],["CX",-80,"P1"]];
   const read=()=>snWorkingNotes({rows:[{key:"k",label:"Fonds",balance}],mapping:new Map([["k",parts]])});
   const a=read();parts[1][1]=-79;const b=read();parts[1][2]="Z";const c=read();
   balance.lines.push({...line});const d=read();
   return [a.movements[0][6],a.funds[0][5],a.proofs[0][6],b.proofs[0][6],c.proofs[0][6],d.proofs[0][6]];
  }),[0,180,"Concordance documentaire à vérifier","Montant ou sens à revoir","Pièce absente du journal","Référence ambiguë"]);
  console.log("Annexes SN · fonds, alias, montants, absences et ambiguïtés OK");return;
 }
 if(process.argv.includes("--mixed-sn")){
  await page.click("#bookPanel summary");await page.selectOption("#bookYear","2025");
  assert.deepEqual(await page.evaluate(()=>{
   const b={balances:new Map([[{id:"411"},{net:0,debit:150,credit:150,prior:0,label:"Tiers"}]]),exceptions:[],debit:150,credit:150,journal:[]};
   const read=parts=>snStatements(b,new Map(),[["plan/411",parts]]);
   const a=["BD",150,"A"],c=["DG",-150,"B"],x=read([a,c]);
   let refused=0;
   for(const parts of [[a,["DG",-149,"B"]],[["BD",151,"A"],["DG",-151,"B"]],[a,["DG",-150,""]],[["BD",50,"A"],["BD",100,"a"],c],[["BZ",150,"A"],c]])try{read(parts)}catch{refused++}
   return [x.net.BZ,x.net.DZ,refused];
  }),[150,150,5]);
  console.log("Ventilation SN · compte soldé et cinq refus OK");return;
 }
 if(process.argv.includes("--states-sn")){
  await page.click("#bookPanel summary");await page.selectOption("#bookYear","2025");
  await page.locator("#snStatements summary").click();
  assert.match(await page.locator("#snStatements").innerText(),/N−1 non repris/);
  assert.deepEqual(await page.evaluate(()=>{
   const bank={id:"B"},cash=new Map([["B",bank]]),balances=new Map();
   for(const [id,n] of [["B",60],["241",100],["284", -25],["701",-160],["681",25]]){
    balances.set(id==="B"?bank:{id},{net:n,debit:Math.max(0,n),credit:Math.max(0,-n),prior:0,label:id});
   }
   const b={balances,exceptions:[],debit:185,credit:185,journal:[{kind:"Recette",source:{amount:60},base:"r"}]};
   const links=[["plan/701","RA"],["plan/681","TL"],["plan/241","AL"],["plan/284","AL"]];
   const x=snStatements(b,cash,links,{ok:true,values:{ZG:60}});
   let refused=0;
   for(const extra of [[...links,links[0]],[["plan/681","CH"]],[["plan/701","TL"]]])try{snStatements(b,cash,extra)}catch{refused++}
   return [x.net.XE,x.net.DZ,x.net.BZ,x.gross.AL,x.deductions.AL,Object.values(x.checks),refused,snStatements(b,cash).issues.length];
  }),[135,135,135,100,25,[0,0,0,0,0],3,4]);
  console.log("États SN · contrôles, rejets et rubriques OK");return;
 }
 if(process.argv.includes("--split-sn")){
  await page.click("#bookPanel summary");await page.selectOption("#bookYear","2025");
  await page.evaluate(()=>{canManage=true;window.splitState={};showBook(new Map(),splitState)});
  const panel=page.locator("#bookView details").filter({hasText:"Système normal · flux"});
  await panel.locator("summary").first().click();
  const edit=panel.locator("details").filter({hasText:"Ventiler Dépense"}).first();
  await edit.locator("summary").click();
  await edit.locator('[aria-label$=" FF"]').fill("12");await edit.locator('[aria-label$=" FG"]').fill("17");
  const apply=edit.getByText("Appliquer la répartition");await apply.click();
  assert.match(await edit.innerText(),/Total différent/);
  await edit.locator('[aria-label$=" FG"]').fill("18");await apply.click();
  assert.match(await panel.innerText(),/FF · Fournisseurs[^\n]*-12/);
  assert.deepEqual(await page.evaluate(()=>{
   const data={...splitState,commitments:[],items:[],choices:[]};
   const read=()=>restoreBook(data,"2025","2025-12-31",new Map(projects.map(p=>[p.id,p])))[1].flowCodes;
   const entries=read()[0][1],bad=[];
   for(const v of [[["FF",15],["FF",15]],[["FG",31],["FF",-1]],[["FA",30]],[]]){
    data.flowCodes=[[data.flowCodes[0][0],v]];
    try{read();bad.push(v)}catch{}
   }
   return [entries,bad];
  }),[[["FF",12],["FG",18]],[]]);
  console.log("SN ventilation et reprise OK");return;
 }
 if(process.argv.includes("--flows-sn")){
  await page.click("#bookPanel summary");await page.selectOption("#bookYear","2025");
  const box=page.locator("#bookView details").filter({hasText:"Système normal · flux"});
  await box.locator("summary").first().click();
  assert(await box.locator("select").first().isDisabled());
  await page.evaluate(()=>{canManage=true;window.testFlows={};showBook(new Map(),testFlows)});
  await box.locator("summary").first().click();
  const line=box.locator('select[aria-label^="Flux Dépense"]').first();
  assert.equal(await line.locator('option[value="FA"]').count(),0);
  await line.selectOption("FF");
  assert.match(await box.innerText(),/FF · Fournisseurs[^\n]*-30/);
  assert.deepEqual(await page.evaluate(()=>{
   const data={...testFlows,commitments:[],items:[],choices:[]};
   const read=d=>restoreBook(d,"2025","2025-12-31",new Map(projects.map(p=>[p.id,p])))[1].flowCodes;
   const rejects=flowCodes=>{try{read({...data,flowCodes});return false}catch{return true}};
   const [pair]=read(data);
   const invoice={type:"FV",items:[{price:15,quantity:2}],payment:[{amount:29}]};
   const p={base:"x",kind:"Recette"};
   const a={id:"caisse"},book={balances:new Map([[a,{prior:25,net:55}]]),exceptions:[],journal:[{...p,ref:"x",source:{amount:30}}]};
   const f=snFlows(book,new Map([[a.id,a]]),[["x","FP"]],"2025");
   if(!f.ok||f.values.ZG!==55||f.values.financement!==30||f.values.ZF!==30)throw Error("Solde SN");
   return [pair[1],rejects([pair,pair]),rejects([[pair[0],"FA"]]),rejects([["absent","FF"]]),
     checkDraft(invoice).some(x=>x.includes("Écart brut")),latestCash([p,{...p,reverse:true},{...p,step:1}]).map(x=>x.step)];
  }),["FF",true,true,true,true,[1]]);
  console.log("Flux SN · classement, reprise, correction, refus et écart e-MCF OK");return;
 }
 if(process.argv.includes("--dues-smt")){
  await page.click("#bookPanel summary");await page.selectOption("#bookYear","2025");
  await page.evaluate(()=>{
   canManage=true;
   showBook(new Map(),{adjustments:[{id:"SOLDE1",type:"Créance",dr:"411",cr:"701",note:"Facture fictive",date:"2025-10-01",numbers:[500,0,0,0]}]});
  });
  const p=page.locator("#bookView details").filter({hasText:"Échéancier des tiers"});
  await p.locator(":scope > summary").click();
  await p.getByLabel("Échéance SOLDE1").fill("2026-02-28");
  await p.getByLabel("Code tiers SOLDE1").fill("FICTIF");
  await p.getByText("Conserver SOLDE1").click();
  await p.getByText(/Créances non échues · 500/).waitFor();
  await p.getByLabel("Référence de dotation").fill("DOT01");
  await p.getByLabel("Montant de dotation").fill("400");
  await p.getByText("Inscrire la dotation du membre").click();
  await page.locator("#smtBalance").evaluate(e=>e.parentElement.open=e.open=true);
  await page.getByLabel("HA 2025",{exact:true}).fill("350");
  await p.getByText(/écart au bilan HA · 50/).waitFor();
  await page.evaluate(()=>{
   const append=Element.prototype.append;
   Element.prototype.append=function(...args){
    append.apply(this,args);
    if(args[0]?.tagName==="IFRAME")args[0].contentWindow.print=()=>window.printed=args[0].contentDocument.body.textContent;
   };
  });
  page.once("dialog",d=>d.accept());
  await p.getByText("Imprimer la synthèse annuelle de travail").click();
  const report=await page.evaluate(()=>window.printed);
  assert.match(report,/écart au bilan HA · 50/);assert.doesNotMatch(report,/FICTIF|DOT01/);
  assert.equal(await page.evaluate(()=>{
   const d={kind:0,fee:false,amount:1,ref:"DOT01"};
   try{checkEndowments([d,d]);return false}catch{}
   return maturityRows({residuals:new Map([["R",{item:{code:"4011",ref:"R",amount:40,due:"2025-03-31"},first:{counterparty:"T"},remaining:10}]])},[],"2025-12-31")[0].status==="Échu";
  }),true);
  console.log("OK échéance, lettrage, dotation, écart et synthèse sans tiers");return;
 }
 if(process.argv.includes("--historique160")){
  await page.addScriptTag({content:fs.readFileSync("lib/wat-pilotage.js","utf8")});
  await page.click("#bookPanel summary");await page.selectOption("#bookYear","2025");
  const result=await page.evaluate(()=>{
   const bank={id:"B",name:"Test",type:"banque",openingDate:"2023-01-01",openingBalance:0},cash=new Map([["B",bank]]);
   const hash="b".repeat(64);
   const t={id:"D",type:"depense",date:"2023-02-01",amount:40,accountId:"B",paymentMethod:"virement",status:"validee",projectId:"P",evidenceRef:"REF23 · SHA256:"+hash};
   const u={...t,id:"E",date:"2024-02-01",amount:30,evidenceRef:"REF24"};
   const make=(y,prior)=>workingBook(y,y+"-12-31",[bank],[t,u],[],new Map([[t,"6011"],[u,"6011"]]),new Map([["P",{}]]),[],prior);
   const first=make("2023"),second=make("2024",first),third=make("2025",second);
   const panel=document.createElement("div");document.body.append(panel);
   const el=(p,k,s)=>{const n=document.createElement(k);n.textContent=s;p.append(n);return n};
   canManage=true;
   carryAnnex(panel,third,cash,{priorBook:second,previous:{year:"2024",previous:{year:"2023"}}},"2025",el,(p,h)=>row=>el(p,"p",row.join(" ")),(p,s,f)=>el(p,"button",s).onclick=f,()=>true);
   panel.firstChild.open=true;panel.firstChild.ontoggle();
   const older=[...panel.querySelectorAll("details")].find(e=>e.firstChild.textContent.includes("2023 → 2024"));
   if(!older)throw Error(panel.textContent);
   older.open=true;older.ontoggle();
   if(!panel.textContent.includes("REF23"))throw Error("pièce historique absente");
   const report=closingBridge(second,third,cash,"2025",{},bridgeYears(second,third,cash,"2025").rows);
   let refused=false;try{allocationDraft(report.current,"71","REF")}catch{refused=true}
   const d={projectId:"P",expense:"D",amountXof:40,counts:{issued:4,returned:1,people:3},received:8,invoiceHash:hash,trace:{opinion:"REF T"},gaps:[0,0,0,1,0,0]};
   const totals=ds=>projectLots(ds,first,[t],[]).totals[0];
   return [report.older,report.annual,report.current,report.blocked,allocationDraft(report.current,"10","REF"),refused,totals([d])[3],totals([d,d])[3],totals([d])[5]];
  });
  assert.deepEqual(result,[-40,-30,-70,false,["REF",-70,-10,-60],true,40,0,1]);
  console.log("Trois exercices, pièces historiques, résultat signé et consolidation sans double compte OK");return;
 }
 if(process.argv.includes("--reports159")){
  await page.addScriptTag({content:fs.readFileSync("lib/wat-pilotage.js","utf8")});
  await page.click("#bookPanel summary");await page.selectOption("#bookYear","2025");
  const info=await page.evaluate(async()=>{
   const bank={id:"B",name:"Test",type:"banque",openingDate:"2024-01-01",openingBalance:90},cash=new Map([["B",bank]]);
   const t={id:"D",type:"depense",date:"2024-02-01",amount:40,accountId:"B",paymentMethod:"virement",status:"validee",evidenceRef:"PIECE-159"};
   const prior=workingBook("2024","2024-12-31",[bank],[t],[],new Map([[t,"6011"]]));
   const book=workingBook("2025","2025-12-31",[bank],[t],[],new Map(),new Map(),[],prior);
   const view=bridgeYears(prior,book,cash,"2025");
   const dest=view.rows.find(g=>g.key==="c/B");
   if(dest.expected!==50||dest.actual!==50||view.rows.some(g=>g.diff)||!view.rows.some(g=>g.actual===40&&g.key.includes("résultat")))throw Error("reports");
   const box=document.createElement("div");document.body.append(box);
   const el=(p,k,s)=>{const n=document.createElement(k);n.textContent=s;p.append(n);return n};
   carryAnnex(box,book,cash,{priorBook:prior},'2025',el,(p,h)=>row=>el(p,"p",row.join(" ")),()=>{},()=>true);
   box.firstChild.open=true;box.firstChild.ontoggle();
   if(!box.textContent.includes("PIECE-159"))throw Error("référence");
   book.balances.get(bank).prior+=9;
   const diff=bridgeYears(prior,book,cash,"2025").rows.find(g=>g.key==="c/B").diff;
   const file=s=>new File([s],"test"),hash=async f=>revisionHash(await f.arrayBuffer());
   const proof=file("bordereau fictif"),h=await hash(proof);
   const stock=file(JSON.stringify({projectId:"P",initial:10,issued:8,returned:2,physical:3,proofs:[h+"=2"]}));
   const sheet=file("distribution;beneficiaire;sorties;retours\nL1;B1;4;2\nL2;B1;4;0");
   const d={stockHash:await hash(stock),distributionHash:await hash(sheet),projectId:"P",gaps:[0,-1,0,0,0,0],received:10,invoiceHash:"a".repeat(64),receiptHash:"b".repeat(64),counts:{issued:8,returned:2,people:1},returns:[h],trace:{}};
   const read=(...files)=>inspectLotFiles(d,[stock,sheet,...files],()=>true);
   const x=await read(proof),y=await read();
   d.gaps[1]=0;
   let denied=false;try{await read(proof)}catch{denied=true}
   return [diff,x.physical[3][2],x.physical[4][3],x.physical[5][3],y.physical[5][3],denied];
  });
  assert.deepEqual(info,[9,6,-1,0,-2,true]);console.log("Reports, origine, résultat, écarts, stock, CSV et preuve partielle OK");return;
 }
 if(process.argv.includes("--annexes158")){
  await page.click("#bookPanel summary");await page.selectOption("#bookYear","2025");
  await page.getByText(/SMT et SN · justifier les soldes/).click();
  await page.getByText(/compte\(s\) à revoir sur/).waitFor();
  await page.evaluate(async()=>{
   const bank={id:"B",name:"Test",type:"banque",openingDate:"2025-01-01"},cash=new Map([["B",bank]]);
   const tx={id:"A",type:"depense",date:"2025-02-01",amount:50,accountId:"B",status:"validee",paymentMethod:"virement"};
   const book=workingBook("2025","2025-12-31",[bank],[tx],[],new Map([[tx,"6011"]]));
   const rows=balanceEvidence(book,cash,{},"2025","2025-12-31");
   const b=rows.find(r=>r.smt==="Note 4");
   if(!b||b.net!==-50||b.code!=="DW"||!b.lines[0].flags.includes("Empreinte absente")||!b.lines[0].flags.includes("Flux SN à classer"))throw Error("annexe");
   const file=new File(["fictive"],"test"),invoiceHash=await revisionHash(await file.arrayBuffer());
   const d={stockHash:"a".repeat(64),receiptHash:"b".repeat(64),invoiceHash,distributionHash:"c".repeat(64),returns:["d".repeat(64)],trace:{proof:"SHA256 "+"e".repeat(64)}};
   const m=await inspectLotFiles(d,[file,file,new File(["inconnue"],"x")],()=>true);
   if(m.extra!==1||m.duplicates!==1||m.rows.length!==6||m.rows[1][2]!=="Concordance")throw Error("originaux");
   for(const [caseFile,live] of [[{...d,stockHash:invoiceHash},true],[d,false]]){
    let blocked=false;try{await inspectLotFiles(caseFile,[file],()=>live)}catch{blocked=true}
    if(!blocked)throw Error("contrôle insuffisant");
   }
  });
  console.log("Annexes, flux manquants, originaux et interruption OK");return;
 }
 if(process.argv.includes("--liaisons162")||process.argv.includes("--dossiers157")||process.argv.includes("--revision161")){
  await page.addScriptTag({content:fs.readFileSync("lib/wat-pilotage.js","utf8")});
  if(process.argv.includes("--revision161"))await page.evaluate(()=>location.hash="#revision161");
  const json=await page.evaluate(async()=>{
   const d={projectId:"P",expense:"d",amountXof:30,stockHash:"a".repeat(64),invoiceHash:"b".repeat(64),receiptHash:"c".repeat(64),distributionHash:"d".repeat(64),returns:[],received:5,counts:{issued:2,returned:0,people:2},gaps:[0,1,0,0,0,0]};
   const raw=JSON.stringify(d),hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(raw))),b=>b.toString(16).padStart(2,"0")).join("");
   const tx=transactions.find(t=>t.id==="d");
   Object.assign(tx,{projectId:"P",evidenceRef:"SHA256:"+d.invoiceHash});
   projects=[{id:"P",name:"Projet"}];canProjectsRead=canManage=true;window.confirm=()=>true;
   if(location.hash==="#revision161"){
    transactions.push({...tx,id:"horslot",evidenceRef:"Autre pièce"});
    budgets=[{year:2025,id:"BUDGET161",projectId:"P",category:"projet",status:"actif",amount:500}];
   }
   const b=workingBook("2025","2025-12-31",accounts,[tx],[],new Map(),new Map([["P",projects[0]]]),[]);
   if(!linkCampaign(d,b,[tx],[]).piece||!linkCampaign(d,b,[tx,{...tx,id:"duplicate"}],[]).issue)throw Error("facture");
   window.step={date:"2025-02-03",target:1,actual:0,code:"DOSSIER-"+"A".repeat(20),source:"SHA256 "+hash};
   const metadata={fromCache:false,hasPendingWrites:false};
   WATFirebase.db.collection=()=>({doc:()=>({get:async()=>({metadata,data:()=>({active:!window.revoked,scopes:["finance.manage","projects.read"]})}),
    collection:()=>({limit:()=>({get:async()=>({metadata,size:1,docs:[{data:()=>step}]})})})})});
   return raw;
  });
  await page.click("#bookPanel summary");await page.selectOption("#bookYear","2025");
  const input=page.getByLabel("Dossiers de campagne"),panel=input.locator("..");
  await panel.locator("summary").first().click();
  const file={name:"dossier.json",mimeType:"application/json",buffer:Buffer.from(json)};
  await input.setInputFiles([file,{...file,name:"copie.json"}]);
  await panel.getByText(/1 écriture.*sur 1 dossier/).waitFor();
  if(process.argv.includes("--liaisons162")){
   await panel.getByText("Exporter la synthèse des campagnes").click();
   await page.waitForFunction(()=>window.csv?.includes("Solde déclaré"));
   const box=page.locator("#bookView details").filter({hasText:"Sauvegarde chiffrée du dossier"}).last();
   const phrase=require("node:crypto").randomUUID();
   await box.locator("summary").first().click();
   const fill=()=>box.getByLabel("Phrase de sauvegarde").fill(phrase);
   await fill();await box.getByText("Sauver sur cet appareil").click();
   await box.getByText(/Version locale enregistrée/).waitFor();
   await box.getByLabel("Pièce du contrôle annuel").selectOption("Opération d");
   await page.evaluate(()=>{
    URL.createObjectURL=b=>{b.text().then(x=>window.fiche=JSON.parse(x));return "blob:local"};
    HTMLAnchorElement.prototype.click=()=>{};
   });
   const exportLink=async()=>{await fill();await box.getByText("Exporter la fiche de rapprochement").click()};
   await exportLink();
   await page.waitForFunction(()=>window.fiche);
   const link=await page.evaluate(()=>window.fiche);
   assert.match(link.revision,/^[0-9a-f]{64}$/);assert.equal(link.original,"b".repeat(64));assert.equal(link.attached,false);
   await page.evaluate(()=>{window.fiche=null;window.revoked=true});
   await exportLink();await box.getByText(/refusée|vérifier|Vérifiez|indisponible/).last().waitFor();
   assert.equal(await page.evaluate(()=>window.fiche),null);
   console.log("Fiche de révision, retrait du mandat et suivi des quantités OK");return;
  }
  if(process.argv.includes("--revision161")){
   await panel.getByText("Exporter la synthèse des campagnes").click();
   await page.waitForFunction(()=>window.csv?.includes("BUDGET161"));
   assert.match(await page.evaluate(()=>window.csv),/Non reliée à la sélection/);
   await page.evaluate(()=>{window.csv=null;step.date="2025-03-01"});
   await panel.getByText("Exporter la synthèse des campagnes").click();
   await panel.getByText(/Export suspendu/).waitFor();
   assert.equal(await page.evaluate(()=>window.csv),null);
   await page.click("#smtAudit summary");
   await page.getByText("Constituer le dossier de contrôle",{exact:true}).click();
   await page.getByText("Exporter le dossier annuel SMT et SN avec journal").click();
   const review=await page.evaluate(()=>window.csv);
   for(const label of ["Dossier SMT provisoire","Flux SN","Journal","Balance complète","Comparatif indisponible"])assert.ok(review?.includes(label),label);
   console.log("Budget, dépense hors lot, export périmé et dossier annuel consolidé OK");return;
  }
  await panel.getByText("Exporter le détail de travail").click();
  await page.waitForFunction(()=>/DOSSIER-A{20}/.test(window.csv));
  assert.match(await page.evaluate(()=>window.csv),/\bBW\b/);
  await input.setInputFiles({...file,buffer:Buffer.from(json+" ")});
  await panel.getByText(/Contrôle interrompu/).waitFor();
  await page.evaluate(()=>window.revoked=true);
  await input.setInputFiles(file);
  await panel.getByText(/Contrôle interrompu/).waitFor();
  assert.equal(await panel.locator("table").count(),0);
  console.log("Dossier, journal, doublons, export, empreinte et retrait d’accès OK");return;
 }
 if(process.argv.includes("--collectifs")){
  await page.click("#bookPanel summary");await page.selectOption("#bookYear","2025");
  assert.deepEqual(await page.evaluate(()=>{
   const bank={id:"B",name:"Test",type:"banque",openingDate:"2025-01-01"},cash=new Map([["B",bank]]);
   const debt={id:"FAC",type:"Dette",party:"F",date:"2025-02-01",dr:"6011",cr:"4011",note:"achat",numbers:[100,0,0,0]};
   const t={id:"T",type:"depense",accountId:"B",date:"2025-02-10",paymentMethod:"virement",amount:40,evidenceRef:"REF",counterparty:"F",status:"validee"};
   const b=workingBook("2025","2025-12-31",[bank],[t],[],new Map([[t,"4011"]]),new Map(),[],null,[debt]);
   const [r]=collectiveReview(b,cash,"2025");
   const checks=[],old=reconciliations;
   reconciliations=[{id:"CTRL",accountId:"B",status:"validee",date:"2025-02-05",statementBalance:10}];
   try{
    reconciliationSheet(null,b,cash,"2025","2025-12-31",()=>({}),()=>row=>checks.push(row),()=>{},()=>{});
   }finally{reconciliations=old}
   return [r.net,r.total,r.endDiff,r.lines.length,checks.at(-1).slice(2)];
  }),[-60,-100,40,1,[10,0,10,-40,-40]]);
  console.log("Collectifs · écart non lettré et rapprochement à date OK");return;
 }
 if(process.argv.includes("--tiers153")){
  await page.click("#bookPanel summary");await page.selectOption("#bookYear","2025");
  assert.deepEqual(await page.evaluate(()=>{
   const cash={id:"B",type:"banque",openingDate:"2024-01-01"};
   const adjust={id:"FAC",type:"Dette",party:"F",date:"2024-02-01",due:"2025-01-20",dr:"6011",cr:"4011",note:"achat",numbers:[100,0,0,0]};
   const original=workingBook("2024","2024-12-31",[cash],[],[],new Map(),new Map(),[],null,[adjust]);
   const pay=(year,prior,amount,ref,hash,party="F")=>{
    const t={id:year,type:"depense",accountId:"B",date:year+"-01-05",paymentMethod:"virement",amount,evidenceRef:"SHA256:"+hash.repeat(64),counterparty:party,status:"validee"};
    return workingBook(year,year+"-12-31",[cash],[t],[],new Map([[t,"4011"]]),new Map(),[{ref:"FAC",amount:ref,code:"4011",ids:[t.id]}],prior);
   };
   const b=pay("2025",original,40,100,"a"),c=pay("2026",b,60,60,"b");
   let blocked=0;
   for(const args of [[60,60,"a"],[60,60,"b","G"],[60,100,"c"]])try{pay("2026",b,...args)}catch{blocked++}
   const net=book=>[...book.balances].find(([a])=>a.id==="4011")[1].net;
   return [net(original),net(b),net(c),c.residuals.get("FAC").history.length,c.debit,c.credit,blocked,maturityRows(original,[adjust],"2024-12-31").length];
  }),[-100,-60,0,2,60,60,3,1]);
  console.log("V153 · dette sur trois exercices, preuve unique et solde OK");return;
 }
 if(process.argv.includes("--sorties149")){
  await page.click("#bookPanel summary");await page.selectOption("#bookYear","2025");
  assert.deepEqual(await page.evaluate(()=>{
   const cash={id:"bank",type:"banque",openingDate:"2025-01-01"};
   const pay=(id,amount)=>({id,accountId:"bank",type:"recette",category:"vente",status:"validee",date:"2025-07-02",paymentMethod:"virement",counterparty:"Client",amount,evidenceRef:"SHA256:"+id.repeat(64)});
   const tx=[pay("a",40),pay("b",60)],choices=new Map(tx.map(t=>[t,"4852"]));
   const sales=tx.map(({id,amount})=>({id,amount,ref:"Recette · "+id,hash:id.repeat(64)}));
   const a={id:"PC",name:"test",cost:160,residual:0,buy:"2025-01-01",start:"2025-01-01",life:12,exit:"2025-06-30",price:100,proof:"PV",saleDue:"2025-08-01",sales:sales.slice(0,1),disposal:"2442"};
   const entries=[{type:"Régularisation",dr:"2442",cr:"4011",id:"ACH",note:"achat",numbers:[160,0,0,0],date:a.buy},
    {type:"Amortissement",dr:"6813",cr:"2844",id:"AM",asset:"PC",note:"plan",numbers:[80,0,1,1],date:a.exit}];
   const read=(n=2,assets=[a])=>workingBook("2025","2025-12-31",[cash],tx.slice(0,n),[],choices,new Map(),[],null,entries,assets);
   const result=b=>{
    const net=id=>[...b.balances].find(([k])=>k.id===id)[1].net;
    return [b.debit===b.credit,b.journal.filter(p=>p.kind==="Sortie").length,...["bank","2442","2844","812","822","4852"].map(net),reviewYear(b,new Map([[cash.id,cash]])).receipts];
   };
   const initial=read(1),partial=result(initial);
   {
    const next={...tx[1],date:"2026-01-01"};
    const b=workingBook("2026","2026-12-31",[cash],[next],[],new Map([[next,"4852"]]),new Map(),
     [{ref:"CESS-2025-PC",amount:60,code:"4852",ids:["b"]}],initial);
    if(b.residuals.get("CESS-2025-PC").remaining!==0||b.journal.length!==1||b.debit!==60)throw Error("report485");
   }
   a.sales=sales;
   const full=result(read()),duplicate=read(2,[a,{...a,id:"X"}]).blockedExits.size;
   choices.set(tx[0],"7051");const mismatch=read().blockedExits.size;
   choices.set(tx[0],"4852");tx[0].evidenceRef="absent";
   return [partial,full,duplicate,mismatch,read().blockedExits.size];
  }),[[true,1,40,0,0,80,-100,60,40],[true,1,100,0,0,80,-100,0,100],2,1,1]);
  console.log("Sorties V149 · versements, balance, trésorerie et exclusions OK");return;
 }
 if(process.argv.includes("--fractions")){
  await page.click("#bookPanel summary");await page.selectOption("#bookYear","2025");
  assert.deepEqual(await page.evaluate(()=>{
   const pay=(id,amount,projectId="P",counterparty="T")=>({kind:"Recette",base:id,ref:"Recette · "+id,source:{id,type:"recette",status:"validee",date:"2025-03-02",projectId,counterparty,amount,evidenceRef:"SHA256:"+id.repeat(64)}});
   const book={matched:[],journal:[pay("a",40),pay("b",60),pay("c",61),pay("d",10,"Q"),pay("e",10,"P","W")]};
   const link=(id,amount)=>({id,amount,ref:"Recette · "+id,hash:id.repeat(64)});
   const a={id:"PC",name:"test",cost:200,residual:0,buy:"2024-01-01",start:"2024-01-01",life:24,exit:"2025-03-01",price:100,proof:"PV",saleDue:"2025-04-01",sales:[link("a",40)]};
   const read=()=>exitReconciliation(a,[a],book);
   const partial=read();a.sales.push(link("b",60));
   const restored=restoreBook({assets:[a],choices:[],commitments:[],items:[]},"2025","2025-12-31",new Map())[1].assets[0];
   const settled=read();book.journal[0].source.amount=30;
   let blocked=0;for(const sales of [[link("a",40),link("a",40)],[link("a",40),link("c",61)]])try{saleLinks({...a,sales})}catch{blocked++}
   return [partial.remaining,partial.choices.map(p=>p.source.id),settled.remaining,restored.sales.length,restored.saleDue,read().valid,blocked];
  }),[60,["b"],0,2,"2025-04-01",false,2]);
  console.log("Cessions · fractions, solde, échéance, contrôle des liens et reprise OK");return;
 }
 if(process.argv.includes("--sale-links")){
  await page.click("#bookPanel summary");await page.selectOption("#bookYear","2025");
  assert.deepEqual(await page.evaluate(()=>{
   const hash="a".repeat(64),t={type:"recette",date:"2025-04-04",id:"OP",amount:150,status:"validee",evidenceRef:"SHA256:"+hash};
   const p={kind:"Recette",base:"OP",ref:"Recette · OP",source:t},a={id:"PC",name:"test",cost:200,residual:0,buy:"2024-01-01",start:"2024-01-01",life:24,exit:"2025-04-01",price:150,proof:"PV",sale:{id:"OP",ref:p.ref,hash}};
   const count=(journal=[p],matched=[],assets=[a])=>saleChoices(a,assets,{journal,matched}).length;
   const changed=v=>count([{...p,source:{...t,...v}}]);
   const restored=restoreBook({assets:[a],choices:[],commitments:[],items:[]},"2025","2025-12-31",new Map())[1].assets[0];
   return [restored.sale.id,count(),changed({amount:149}),changed({date:"2025-03-31"}),changed({status:"soumise"}),changed({paymentMethod:"nature"}),count([p,{...p,base:"Y"}]),count([p],[{settlements:[{t}]}]),count([p],[],[a,{sale:{id:"OP"}}])];
  }),["OP",1,0,0,0,0,0,0,0]);
  console.log("Cession · reprise du lien et sept exclusions OK");return;
 }
 if(process.argv.includes("--assets")){
  await page.click("#bookPanel summary");await page.selectOption("#bookYear","2025");
  await page.evaluate(()=>{canManage=true;showBook()});
  const panel=page.locator("#bookView details").filter({hasText:"Immobilisations · fiches"});
  await panel.locator(":scope > summary").click();
  for(const [k,v] of Object.entries({"Code du bien":"PC1","Désignation du bien":"Logiciel fictif","Acquisition":"2025-05-01","Mise en service":"2025-07-01","Coût du bien":"120000","Résiduel du bien":"0","Durée utile en mois":"36"}))await panel.getByLabel(k,{exact:true}).fill(v);
  await panel.getByText("Inscrire le bien").click();
  const card=panel.locator("details");
  await card.locator("summary").click();
  assert.match((await card.innerText()).replace(/\s/g,""),/dotation20000FCFA/);
  await card.getByLabel("Compte de dotation").fill("6812");
  await card.getByLabel("Compte d’amortissement").fill("2813");
  await card.getByText("Inscrire la dotation de PC1").click();
  await card.locator("summary").click();
  await card.getByText(/journal AM-2025-PC1-1/).waitFor();
  assert.equal(await card.getByText("Inscrire la dotation de PC1").count(),0);
  await card.getByLabel("Date de sortie").fill("2025-11-05");
  await card.getByLabel("Prix de cession ou zéro").fill("20000");
  await card.getByLabel("Pièce de sortie").fill("PV-123");
  await card.getByText("Documenter la sortie").click();
  await card.getByText(/Dotation incompatible/).waitFor();
  const result=await page.evaluate(()=>{
   const a={id:"F",name:"test",buy:"2023-10-01",start:"2023-11-01",life:36,cost:100001,residual:1};
   const p=assetSchedule(a,"2025","2025-12-31");
   const exit=assetSchedule({...a,exit:"2025-02-01",proof:"PV",price:0},"2025","2025-12-31");
   const data={assets:[a],choices:[],commitments:[],items:[]};
   return [p.rows.reduce((n,r)=>n+r.charge,0),p.rows.at(-1).net,exit.charge,restoreBook(data,"2025","2025-12-31",new Map())[1].assets[0].name];
  });
  assert.deepEqual(result,[100000,1,5555,"test"]);
  console.log("OK fiches, cumul plafonné, journal, sortie, reprise");return;
 }
 if(process.argv.includes("--inventory")){
  await page.click("#bookPanel summary");await page.selectOption("#bookYear","2025");
  await page.evaluate(()=>{canManage=true;showBook()});
  const view=page.locator("#bookView"),panel=view.locator("details").filter({hasText:"Inventaire et régularisations"});
  await panel.locator("summary").click();
  await panel.locator("select").selectOption("Amortissement");
  for(const [label,v] of [["Référence d’inventaire","IM-01"],["Justification du solde","Logiciel fictif"],["Coût d’entrée","120000"],["Valeur résiduelle","0"],["Durée totale en mois","36"],["Mois à amortir sur la période","6"],["Code débité","6812"],["Code crédité","2813"]])await panel.getByLabel(label).fill(v);
  await panel.getByText("Inscrire au journal de travail").click();
  await panel.getByText("Contrepasser IM-01").waitFor();
  await view.getByRole("button",{name:/^6812 ·/}).click();
  assert.match(await view.innerText(),/Inventaire · IM-01\s+20000/);
  page.once("dialog",d=>d.accept("Annulation fictive"));
  await panel.getByText("Contrepasser IM-01").click();
  await panel.getByText(/Contrepassation · Annulation/).waitFor();
  const result=await page.evaluate(()=>{
   const a={id:"STOCK",type:"Stock",dr:"311",cr:"6031",date:"2025-12-31",numbers:[12,1000,7000,0],note:"Lot fictif"};
   const project=adjustments=>restoreBook({adjustments,choices:[],items:[],commitments:[]},"2025","2025-12-31",new Map())[2];
   const b=project([a]),remaining=project([{...a,cancel:"Erreur",cancelDate:a.date}]);
   const bad=[[a,a],[{...a,dr:"6031",cr:"311"}],[{...a,cr:"4555"}],[{...a,numbers:[1e12,1e12,0,0]}],[{...a,cr:"5211"}]];
   return [b.debit-project([]).debit,b.debit===b.credit,remaining.debit===project([]).debit,bad.every(x=>{try{project(x);return false}catch{return true}})];
  });
  assert.deepEqual(result,[5000,true,true,true]);console.log("OK amortissement, grand livre, stock, balance, annulation et refus");return;
 }
 if(process.argv.includes("--originals")){
  const piece=Buffer.from("JUSTIFICATIF-FICTIF-121"),phrase=require("node:crypto").randomUUID();
  const hash=require("node:crypto").createHash("sha256").update(piece).digest("hex");
  await page.evaluate(async hash=>{
   store.financeTransactions[1].evidenceRef="SHA256:"+hash;
   store.financeTransfers[0].description="Virement [WAT1:~:"+hash+"]";
   await load();
  },hash);
  await page.click("#bookPanel summary");await page.selectOption("#bookYear","2025");
  const box=page.locator("#bookView details").filter({hasText:"Sauvegarde chiffrée du dossier"});
  assert.equal(await box.getByLabel("Original de la pièce").count(),0);
  await page.evaluate(()=>{canManage=true;showBook()});
  await box.locator("summary").click();
  async function attach(buffer){
   await box.getByLabel("Original de la pièce").setInputFiles({name:"test.bin",mimeType:"application/octet-stream",buffer});
   await box.getByText("Rattacher l’original").click();
  }
  await attach(Buffer.from("autre"));
  await box.getByText(/Rattachement refusé/).waitFor();
  await attach(piece);
  await box.getByText(/Original vérifié/).waitFor();
  await box.getByLabel("Écriture à justifier").selectOption("Transfert v");
  await attach(piece);
  await box.getByText(/Rattachement refusé/).waitFor();
  await box.getByLabel("Phrase de sauvegarde").fill(phrase);
  await box.getByText("Sauver et mettre en attente").click();
  await box.getByText(/dans la file chiffrée/).waitFor();
  await page.evaluate(()=>showBook());
  await box.locator("summary").click();
  await box.getByLabel("Phrase de sauvegarde").fill(phrase);
  page.once("dialog",d=>d.accept());
  await box.getByText("Reprendre la dernière version locale").click();
  await page.getByText(/Dossier restauré en mémoire/).waitFor();
  await box.locator("summary").click();
  page.once("dialog",d=>d.accept());
  const [download]=await Promise.all([page.waitForEvent("download"),box.getByText("Extraire la copie").click()]);
  assert.deepEqual(fs.readFileSync(await download.path()),piece);
  assert.equal(await page.evaluate(async()=>{
   canManage=false;
   try{await checkOriginals([{key:"Opération d",content:btoa("JUSTIFICATIF-FICTIF-121")}],"2025","2025-12-31");return false}catch{return true}
  }),true);
  console.log("OK original, transfert en doublon, révision chiffrée, extraction et retrait du droit");return;
 }
 if(process.argv.includes("--smt-notes")){
  await page.click("#bookPanel summary");await page.selectOption("#bookYear","2025");
  await page.evaluate(()=>{
   canManage=true;showBook(new Map(),{adjustments:[{id:"ST",type:"Stock",note:"Stock fictif",date:"2025-12-31",numbers:[5,200,300,0],dr:"311",cr:"6031"}]});
  });
  const panel=page.locator("#smtNotes");
  await panel.locator(":scope > summary").click();
  await panel.locator("details summary").click();
  assert.equal(await panel.getByText("Virement interne").count(),2);
  assert.match((await panel.innerText()).replace(/\s/g,""),/Soldeàreporter140/);
  await page.locator("#smtBalance").evaluate(e=>e.parentElement.open=e.open=true);
  const gb=page.getByLabel("GB 2025",{exact:true});
  await gb.fill("850");
  await panel.getByText("Comparer au stock GB du bilan").click();
  assert.match(await panel.innerText(),/150 FCFA/);
  await gb.fill("");
  assert.doesNotMatch(await panel.innerText(),/Inventaire moins/);
  page.once("dialog",d=>d.accept());
  await panel.getByText("Exporter ce journal de travail").click();
  assert.match(await page.evaluate(()=>window.csv),/Solde à reporter/);
  console.log("OK stock, écart GB, transferts, solde et export");return;
 }
 if(process.argv.includes("--balance-smt")){
  await page.click("#bookPanel summary");await page.selectOption("#bookYear","2025");
  const panel=page.locator("#smtBalance");
  await panel.evaluate(e=>{e.parentElement.open=e.open=document.querySelector("#smtReview").open=true});
  await page.evaluate(()=>{
   for(const f of document.querySelectorAll("#smtReview input,#smtBalance input"))f.value="0";
  });
  await page.getByLabel("GE 2025",{exact:true}).fill("-10");
  await page.getByLabel("GD 2025",{exact:true}).fill("100");
  await page.getByLabel("JA 2025",{exact:true}).fill("10");
  await page.getByLabel("HA 2025",{exact:true}).fill("100");
  const result=panel.locator("table").first().locator("tr").last();
  assert.match((await result.innerText()).replace(/\s/g,""),/0FCFA0FCFA$/);
  assert.match(await panel.innerText(),/2025 · équilibre arithmétique/);
  await page.getByLabel("JA 2025",{exact:true}).fill("11");
  assert.match(await panel.innerText(),/2025 · déséquilibre/);
  await page.getByLabel("JA 2025",{exact:true}).fill("");
  assert.equal(await result.locator("td").nth(1).innerText(),"—");
  assert.match(await panel.innerText(),/2024 · équilibre arithmétique/);
  console.log("OK bilan comparatif, perte, banque négative, écart et invalidation");return;
 }
 if(process.argv.includes("--smt")){
  await page.click("#bookPanel summary");await page.selectOption("#bookYear","2025");
  await page.locator("#smtReview").evaluate(e=>e.parentElement.open=e.open=true);
  const view=page.locator("#smtReview");
  for(const y of [2025,2024]){
   const inputs=view.locator('input[aria-label$="'+y+'"]');
   for(const [i,v] of [100,20,30,10,20,5,0,5,6,3,2,4].entries())await inputs.nth(i).fill(String(y===2025?v*1000:0));
  }
  const total=view.locator('tr').last();
  assert.match((await total.innerText()).replace(/\s/g,""),/53000FCFA0FCFA/);
  await page.getByLabel("VC 2025").fill("-2000");
  assert.match((await total.innerText()).replace(/\s/g,""),/57000FCFA/);
  for(const bad of ["","-1","9007199254740991","0.1"]){
   await page.getByLabel("KA 2025").fill(bad);
   assert.equal(await total.locator("td").nth(1).innerText(),"—");
   assert.doesNotMatch(await view.innerText(),/Registre moins/);
  }
  console.log("OK SMT comparatif et invalidation");return;
 }
 if(process.argv.includes("--annual-review")){
  await page.evaluate(async()=>{
   const t=store.financeTransactions[1];t.evidenceRef="FICTIF-1";
   store.financeAccounts.push({...store.financeAccounts[0],id:"c",openingDate:"2025-05-01",openingBalance:70});
   store.financeTransactions.push({...t,type:"recette",amount:40,id:"cotisation",category:"cotisation"});
   await load();
  });
  await page.click("#bookPanel summary");await page.selectOption("#bookYear","2025");
  await page.getByLabel("Cotisation cotisation").selectOption("701");
  const panel=page.locator("#bookView details").filter({hasText:"Révision annuelle"});
  await panel.locator(":scope > summary").click();
  assert.match(await panel.innerText(),/250 FCFA\s+70 FCFA\s+40 FCFA\s+30 FCFA\s+10 FCFA\s+330 FCFA/);
  const results=await page.evaluate(()=>{
   const t=transactions.find(x=>x.id==="d"),dues=transactions.find(x=>x.id==="cotisation");
   const parts=code=>[{code,amount:10},{code:"4011",amount:20}];
   const choices=new Map([[dues,"701"],[t,[{parts:parts("6041")},{parts:parts("6011"),note:"Révision fictive"}]]]);
   const book=workingBook("2025","2025-12-31",accounts,transactions,transfers,choices,new Map());
   const cash=new Map(accounts.map(a=>[a.id,a]));
   const r=reviewYear(book,cash);
   book.balances.get(accounts[0]).net++;
   let refused=false;
   try{reviewYear(book,cash)}catch{refused=true}
   return [r.partial,r.payments,r.issues.filter(([p])=>p.source===t).length,refused];
  });
  assert.deepEqual(results,[30,30,1,true]);
  console.log("OK · reports, ouverture, transfert neutralisé, dernière correction et écart bloquant");return;
 }
 if(process.argv.includes("--versions")){
  const result=await page.evaluate(async()=>{
   const phrase=crypto.randomUUID(),aad=new TextEncoder().encode("scope-test");
   const one={},two={},valid=()=>true,save=(s,n)=>revisionVault(aad,phrase,s,valid,"save",{test:n});
   await save(one,1);const first=await revisionVault(aad,phrase,two,valid,"latest");
   two.localBase=first.base;
   const both=await Promise.allSettled([save(one,2),save(two,3)]);
   const latest=await revisionVault(aad,phrase,{},valid,"latest");
   const owner=both[0].status==="fulfilled"?one:two;
   const same=await save(owner,latest.data.test);
   const prior=await revisionVault(aad,phrase,{},valid,"previous");
   const denied=async fn=>{try{await fn();return false}catch{return true}};
   return [both.filter(r=>r.reason?.message==="stale").length,latest.number,prior.data.test,same.includes("inchangée"),
    await denied(()=>revisionVault(aad,phrase+"x",{},valid,"latest")),
    await denied(()=>revisionVault(aad,phrase,{},()=>false,"latest")),
    await denied(()=>revisionVault(new Uint8Array([9]),phrase,{},valid,"latest"))];
  });
  assert.deepEqual(result,[1,2,1,true,true,true,true]);
  await page.click("#bookPanel summary");await page.selectOption("#bookYear","2025");
  const box=page.locator("#bookView details").filter({hasText:"Sauvegarde chiffrée du dossier"});
  const phrase=require("node:crypto").randomUUID();
  await box.locator("summary").click();
  await box.getByLabel("Phrase de sauvegarde").fill(phrase);
  await box.getByText("Sauver sur cet appareil").click();
  await box.getByText(/Version locale enregistrée/).waitFor();
  await page.selectOption("#bookYear","2024");await page.selectOption("#bookYear","2025");
  await box.locator("summary").click();
  await box.getByLabel("Phrase de sauvegarde").fill(phrase);
  page.once("dialog",d=>d.accept());
  await box.getByText("Reprendre la dernière version locale").click();
  await page.getByText(/Dossier restauré en mémoire/).waitFor();
  console.log("OK · reprise locale, concurrence, dédoublonnage, précédent, phrase, session et périmètre");return;
 }
 if(process.argv.includes("--bank-queue")||process.argv.includes("--bank-file")||process.argv.includes("--bank-local")){
  await page.click("#cashPanel summary");
  await page.selectOption("#cashAccount","b");
  await page.fill("#cashFrom","2025-02-01");
  async function open(end){
   await page.fill("#cashUntil",end);await page.click("#cashPeriod button");
   await page.getByText("Pointage détaillé du relevé externe").click();
   await page.getByText("Conserver ou reprendre le pointage chiffré").click();
  }
  await open("2025-03-31");
  await page.getByLabel("Solde initial externe").fill("100");
  await page.getByLabel("Solde final externe").fill("140");
  await page.getByLabel("Lignes du relevé externe").fill("2025-02-02;TEST-X;20\n2025-03-02;TEST-Y;20");
  await page.getByText("Comparer les mouvements").click();
  const selects=page.locator("#cashReport select");
  await selects.first().selectOption("0");
  const phrase=require("node:crypto").randomUUID(),input=page.getByLabel("Phrase du pointage");
  await input.fill(phrase);
  if(process.argv.includes("--bank-queue")){
   await page.getByText("Sauver et mettre en attente").click();
   await page.getByText(/dans la file chiffrée de cet appareil/).waitFor();
   await open("2025-03-31");await input.fill(phrase);
   page.once("dialog",d=>d.accept());
   await page.getByText("Reprendre la version en attente").click();
   await page.getByText(/Pointage restauré/).waitFor();
   assert.equal(await selects.first().inputValue(),"0");
   await input.fill(phrase);page.once("dialog",d=>d.accept());
   await page.getByText("Retirer de la file locale").click();
   await page.getByText(/Version retirée/).waitFor();
   console.log("OK · pointage en attente, réouverture et retrait explicite");return;
  }
  if(process.argv.includes("--bank-local")){
   await page.getByText("Sauver sur cet appareil").click();
   await page.getByText(/Version locale enregistrée/).waitFor();
   await open("2025-03-31");await input.fill(phrase);
   page.once("dialog",d=>d.accept());
   await page.getByText("Reprendre la dernière version locale").click();
   await page.getByText(/Pointage restauré/).waitFor();
   assert.equal(await selects.first().inputValue(),"0");assert.equal(await selects.last().inputValue(),"");
   console.log("OK · pointage local chiffré après réouverture");return;
  }
  const download=page.waitForEvent("download");
  await page.getByText("Enregistrer le pointage chiffré").click();
  const buffer=fs.readFileSync(await (await download).path());
  assert(!buffer.includes("TEST-X"));
  async function read(){
   await input.fill(phrase);
   await page.getByLabel("Pointage chiffré",{exact:true}).setInputFiles({name:"test.watb",mimeType:"application/octet-stream",buffer});
   await page.getByText("Restaurer le pointage").click();
  }
  await open("2025-03-30");await read();await page.getByText(/Opération refusée/).waitFor();
  await open("2025-03-31");page.once("dialog",d=>d.accept());await read();
  await page.getByText(/Pointage restauré/).waitFor();
  assert.equal(await selects.first().inputValue(),"0");
  assert.equal(await selects.last().inputValue(),"");
  console.log("OK · fichier chiffré, refus hors période, reprise du lien manuel et du reliquat");return;
 }
 if(process.argv.includes("--bank")){
  await page.click("#cashPanel summary");
  await page.selectOption("#cashAccount","b");
  await page.fill("#cashFrom","2025-02-01");
  await page.fill("#cashUntil","2025-03-31");
  await page.click("#cashPeriod button");
  const box=page.locator("#cashReport details").filter({hasText:"Pointage détaillé"});
  await box.locator(":scope > summary").click();
  await box.getByLabel("Solde initial externe").fill("100");
  await box.getByLabel("Solde final externe").fill("140");
  const lines=box.locator("textarea"),compare=box.getByText("Comparer les mouvements");
  await lines.fill("2025-02-29;INV;40");await compare.click();
  assert.match(await box.innerText(),/Date ou référence invalide/);
  await lines.fill("2025-02-01;v;20\n2025-03-01;V;20");await compare.click();
  assert.match(await box.innerText(),/en double/);
  await lines.fill("2025-02-01;v;20");await compare.click();
  assert.match(await box.innerText(),/incohérent/);
  await lines.fill("2025-02-01;v;20\n2025-03-02;=DIFF;20");await compare.click();
  assert.match(await box.innerText(),/Pointés 1.*WAT seul 1.*Écart final 0 FCFA.*À examiner/);
  const second=box.locator("select").nth(1);
  assert.equal(await second.locator('option[value="0"]').evaluate(o=>o.disabled),true);
  await second.selectOption("1");
  assert.match(await box.innerText(),/Pointés 2.*WAT seul 0/);
  await box.getByText("Exporter le pointage CSV").click();
  const csv=await page.evaluate(()=>window.csv);
  assert.ok(csv.includes("'=DIFF")&&csv.includes("Manuel")&&csv.includes("Transfert w"));
  await lines.fill("");
  assert.equal(await box.locator("select").count(),0);
  console.log("OK · pointage automatique, date décalée, doublon, soldes, CSV et invalidation");return;
 }
 if(process.argv.includes("--carry")){
  const results=await page.evaluate(async()=>{
   canProjectsRead=true;
   const [x,d]=store.financeTransactions;
   for(const t of [x,d])Object.assign(t,{type:"depense",counterparty:"Tiers test",evidenceRef:"PJ-"+t.id});
   await load();
   const previous={year:"2024",choices:[["x","4011"]],items:[{code:"4011",amount:80,ref:"PJ-A",ids:["x"]}],commitments:[]};
   const payload={previous,choices:[["d","4011"]],items:[{code:"4011",amount:30,ref:"PJ-A",ids:["d"]}],commitments:[]};
   const read=p=>restoreBook(p,"2025","2025-12-31",new Map())[2];
   const book=read(JSON.parse(JSON.stringify(payload)));
   const supplier=[...book.balances].find(([a])=>a.id==="4011")[1];
   const checks=[supplier.prior===-30,supplier.net===0,book.journal.length===3,book.debit===70,book.credit===70,book.residuals.get("PJ-A").remaining===0,book.balances.get(accounts.find(a=>a.id==="a")).net===-20];
   for(const p of [{...payload,previous:{...previous,year:"2023"}},{...payload,items:[{...payload.items[0],amount:80}]}]){
    try{read(p);checks.push(false)}catch{checks.push(true)}
   }
   const cost=read({...payload,items:[],previous:{...previous,choices:[["x","6041"]],items:[]}});
   checks.push([...cost.balances.values()].some(b=>b.label.includes("résultat antérieur")&&b.prior===50));
   return checks;
  });
  assert.deepEqual(results,Array(10).fill(true));
  console.log("OK · reprise des soldes, tiers, reliquat, résultat, unicité et exercice");return;
 }
 if(process.argv.includes("--plan")){
  const checks=await page.evaluate(()=>{
   const data=Object.entries(sycebnlPlan),zeros=Array(10).fill("0");
   let refused=false;try{planAccount("4555")}catch{refused=true}
   return [data.length,data.every(([k,[name,p]])=>/^[1-9]\d{1,4}$/.test(k)&&!!name&&p>=77&&p<=105&&(k.length===2||Object.hasOwn(sycebnlPlan,k.slice(0,-1)))),refused,
    articleSix(zeros,"sn"),articleSix(zeros.with(1,"30000001"),""),articleSix(zeros.with(1,"30000000"),"smt"),articleSix(zeros.with(0,"20000000").with(7,"10000001"),""),articleSix(zeros.with(4,""),"sn")];
  });
  assert.deepEqual(checks.slice(0,3),[1132,true,true]);
  [/SN sur option/,/seuil annuel/,/SMT sous/,/cumul sur deux/,/Indéterminé/].forEach((r,i)=>assert.match(checks[i+3],r));
  await page.click("#bookPanel summary");await page.selectOption("#bookYear","2025");
  const view=page.locator("#bookView");
  await view.getByText(/Plan SYCEBNL/).click();
  await view.locator("input[type=search]").fill("4555");
  await view.getByText(/imputation bloquée/).waitFor();
  await view.getByText(/Régime de travail/).click();
  const fields=view.locator("input[inputmode=numeric]");
  for(let i=0;i<10;i++)await fields.nth(i).fill(i===0?"30000000":"0");
  await view.getByText(/SMT possible/).waitFor();
  await fields.nth(9).fill("1");await view.getByText(/SN · cumul/).waitFor();
  await page.selectOption("#bookYear","2024");assert.equal(await fields.first().inputValue(),"");
  console.log("OK · catalogue, seuil, cumul, option et séparation des exercices");return;
 }
 if(process.argv.includes("--gifts")){
  await page.evaluate(async()=>{
   const t={...store.financeTransactions.find(t=>t.id==="n"),category:"don",projectId:"r",evidenceRef:"test"};
   store.projects=[{id:"r",name:"Ramadan"},{id:"t",name:"Tabaski"}];
   store.financeTransactions.push({...t,id:"r"},{...t,id:"t",projectId:"t"},{...t,id:"z",projectId:"inconnu"},{...t,id:"e",evidenceRef:" "});
   await load();
  });
  await page.click("#bookPanel summary");await page.selectOption("#bookYear","2025");
  const view=page.locator("#bookView"),boxes=view.locator('select[aria-label^="Don à distribuer"]');
  assert.equal(await boxes.count(),0);
  await page.evaluate(async()=>{canProjectsRead=true;await load()});
  await page.selectOption("#bookYear","2025");
  assert.equal(await boxes.count(),2);
  await boxes.first().selectOption("distribution");
  assert.match(await view.innerText(),/Réceptions retenues · Ramadan · 50/);
  assert.doesNotMatch(await view.innerText(),/Réceptions retenues · Tabaski/);
  await boxes.last().selectOption("occasionnel");
  assert.match(await view.innerText(),/Réceptions retenues · Tabaski · 50/);
  for(const code of ["654","7542","832","8415"])assert.match(await view.getByRole("button",{name:new RegExp("^"+code+" ·")}).locator("..").locator("..").innerText(),/50/);
  await boxes.first().selectOption("");await boxes.last().selectOption("");
  assert.doesNotMatch(await view.innerText(),/Réceptions retenues/);assert.equal(await view.getByRole("button",{name:/^(7542|8415) ·/}).count(),0);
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
  await view.getByRole("button",{name:/^552 .*a · a$/}).click();
  assert.match(await view.locator("section").innerText(),/Report 150 FCFA · solde signé 80 FCFA/);
  await view.locator("section").getByText("Pièce",{exact:true}).click();
  assert.equal(await page.evaluate(()=>selectedTransaction.transaction.id),"d");
  await page.evaluate(()=>clearTransactionDetails());
  await view.getByText(/Journal de travail/).click();
  const lines=view.locator("details").filter({hasText:"Journal de travail"}).locator("tr");await lines.first().waitFor();assert.equal(await lines.count(),4);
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
