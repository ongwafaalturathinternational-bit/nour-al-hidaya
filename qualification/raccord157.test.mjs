// Node 24. Passer le chemin du dossier source avec Playwright installé. Aucun serveur réseau.
import {createRequire} from "node:module";
import {resolve,join} from "node:path";
import {mkdtempSync,readFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {DatabaseSync} from "node:sqlite";
import {randomUUID,createHash} from "node:crypto";
import assert from "node:assert/strict";

const root=resolve(process.argv[2]);
const {chromium}=createRequire(join(root,'package.json'))("playwright");
const html=readFileSync(join(root,'finance.html'),'utf8');
const js=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).sort((a,b)=>b.length-a.length)[0];
const fixture=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"");
const dbPath=join(mkdtempSync(join(tmpdir(),"raccord157-")),"test.sqlite");
import {sessionPort} from './session156.mjs';
import {liaison} from './liaison-finance.mjs';
import {transport} from './raccord157.mjs';
const uid="A",role="prepare",until=Date.now()+90000;
const service=liaison(dbPath,{
 attest:async x=>x===true,identity:async value=>({uid:value,emailVerified:true,claims:{auth_time:1,exp:Math.floor(until/1000)}}),
 account:async uid=>({uid,disabled:false,emailVerified:true,validSince:0}),
 readStaff:async(uid,scope)=>({uid,scope,role,testOnly:true,active:true,start:0,stop:until,scopes:["finance.manage"]})
});
const db=new DatabaseSync(dbPath);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||"/usr/bin/chromium"});
const pass=randomUUID(),piece=Buffer.from('FICTIF-124'),digest=createHash('sha256').update(piece).digest('hex');
async function tab(){
 const ctx=await browser.newContext();
 await ctx.route("**/*",r=>r.request().isNavigationRequest()?r.fulfill({contentType:"text/html",body:fixture}):r.abort());
 const p=await ctx.newPage();p.setDefaultTimeout(5000);
 await p.goto("https://test.invalid/finance.html");
 await p.evaluate(()=>{window.firebase={firestore:{FieldValue:{serverTimestamp:()=>1}}};window.WATFirebase={auth:{currentUser:{uid:"A",emailVerified:true}},ready:false}});
 await p.addScriptTag({content:js});
 await p.evaluate(async hash=>{
  const data={financeAccounts:[{id:"c",type:"caisse",name:"Caisse test",openingDate:"2025-01-01",openingBalance:100,status:"actif"}],
   financeTransactions:[{id:"d",amount:20,type:"depense",paymentMethod:"especes",accountId:"c",status:"validee",date:"2025-02-01",fiscalYear:"2025",evidenceRef:"SHA256:"+hash}]};
  WATFirebase.db={collection:k=>({get:async()=>({metadata:{fromCache:false,hasPendingWrites:false},docs:(data[k]||[]).map(t=>({id:t.id,data:()=>t}))})})};
  await init(WATFirebase.auth.currentUser,{exists:true,data:()=>({active:true,scopes:["finance.manage"]})});
  if(!canManage||!canAccountsRead)throw Error("rights");
  const actor=user,session=financeSession;
  window.valid=()=>actor===user&&session===financeSession&&canManage&&canRead&&canAccountsRead;
  window.contextKey=await bookContext(actor,"2025","2025-12-31");
 },digest);
 await p.click("#bookPanel summary");await p.selectOption("#bookYear","2025");
 return p;
}
try{
 const a=await tab(),b=await tab();
 const key=await a.evaluate(()=>revisionKey(contextKey));
 db.prepare("INSERT INTO mandates VALUES('A',?,'prepare',0,?,1)").run(key,Date.now()+60000);
 const vault=p=>p.locator("#bookView details").filter({hasText:"Sauvegarde chiffrée du dossier"});
 const av=vault(a),bv=vault(b);
 await av.locator("summary").click();
 for(const page of [a,b]){
  const session=sessionPort(service,{uid,role,key,until,current:()=>true,credentials:async()=>({identity:uid,application:true})});
  assert.throws(()=>transport(session,"autre"),/scope/);
  const io=transport(session,key);
  await assert.rejects(io.fetchRevision("autre"),/scope/);
  await page.exposeFunction("push",io.push);
  await page.exposeFunction("fetchRevision",io.fetchRevision);
  await page.addScriptTag({content:readFileSync(new URL("./raccord157.mjs",import.meta.url),"utf8").replaceAll("export function","function")});
  await page.evaluate(()=>{
   const root=document.createElement("section");root.id="sync";document.body.prepend(root);
   raccord(root,contextKey,valid,{push,fetchRevision});
  });
 }
 await av.getByLabel("Phrase de sauvegarde").fill(pass);
 await av.getByText("Sauver et mettre en attente").click();
 await av.getByText(/dans la file chiffrée/).waitFor();
 await a.locator("#sync button").first().click();
 await a.getByText("Reçu vérifié.").waitFor();
 await b.getByLabel("Phrase de reprise privée").fill(pass);
 await b.locator("#sync button").last().click();
 await b.getByText(/Révision reçue/).waitFor();
 assert.equal(await b.locator("#sync input").inputValue(),"");
 await b.evaluate(()=>window.dispatchEvent(new Event("pagehide")));
 assert.equal(await b.locator("#sync button").count(),0);
 console.log("Raccord 157 · file du livre, port de session, reçu, réception et effacement du panneau OK");
}finally{db.close();service.close();await browser.close()}
