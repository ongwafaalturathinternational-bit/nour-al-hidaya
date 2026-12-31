// Node 24. Passer le chemin du dossier source avec Playwright installé. Aucun serveur réseau.
import {createRequire} from "node:module";
import {resolve,join} from "node:path";
import {mkdtempSync,readFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {DatabaseSync} from "node:sqlite";
import {randomUUID,createHash} from "node:crypto";
import assert from "node:assert/strict";
import {openRegister} from "./registre121.mjs";
const root=resolve(process.argv[2]);
const {chromium}=createRequire(join(root,'package.json'))("playwright");
const html=readFileSync(join(root,'finance.html'),'utf8');
const js=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).sort((a,b)=>b.length-a.length)[0];
const fixture=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"");
const dbPath=join(mkdtempSync(join(tmpdir(),"transport124-")),"test.sqlite");
const open=()=>openRegister(dbPath,uid=>({uid,testOnly:true,attested:true,verified:true,until:Date.now()+30000}));
let service=open();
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
 await p.exposeFunction("sendFixture",req=>service.commit("A",{...req,bytes:Uint8Array.from(req.bytes)}));
 await p.exposeFunction("readFixture",async key=>{
  const r=await service.read("A",key,"prepare");return {...r,bytes:[...r.bytes]};
 });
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
 await av.getByLabel("Original de la pièce").setInputFiles({name:"piece.bin",mimeType:"application/octet-stream",buffer:piece});
 await av.getByText("Rattacher l’original").click();
 await av.getByText(/Original vérifié/).waitFor();
 await av.getByLabel("Phrase de sauvegarde").fill(pass);
 await av.getByText("Sauver et mettre en attente").click();
 await av.getByText(/dans la file chiffrée/).waitFor();
 await a.evaluate(()=>flushFinanceQueue(contextKey,valid,r=>sendFixture({...r,bytes:[...r.bytes]})));
 await a.context().close();service.close();service=open();
 const pull=()=>b.evaluate(pass=>pullFinanceRevision(contextKey,pass,valid,async k=>{
  const row=await readFixture(k);return {...row,bytes:Uint8Array.from(row.bytes)};
 }),pass);
 assert.equal(await pull(),"received");
 await bv.locator("summary").click();await bv.getByLabel("Phrase de sauvegarde").fill(pass);
 b.once("dialog",d=>d.accept());await bv.getByText("Reprendre la dernière version locale").click();
 await b.getByText(/Dossier restauré en mémoire/).waitFor();
 await bv.locator("summary").click();
 b.once("dialog",d=>d.accept());
 const [download]=await Promise.all([b.waitForEvent("download"),bv.getByText("Extraire la copie").click()]);
 assert.deepEqual(readFileSync(await download.path()),piece);
 db.exec("UPDATE mandates SET active=0");
 await assert.rejects(pull(),/denied/);
 assert.equal(db.prepare("SELECT count(*) n FROM receipts").get().n,1);
 console.log("OK · deux navigateurs isolés, pièce intacte après réouverture du registre, refus distant après révocation fictive");
}finally{db.close();service.close();await browser.close()}
