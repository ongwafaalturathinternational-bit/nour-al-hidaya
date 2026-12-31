// Recette isolée Node 24. Le transport ne quitte pas le contexte Playwright.
const {DatabaseSync}=require("node:sqlite"),{chromium}=require("playwright");
const fs=require("node:fs"),assert=require("node:assert/strict"),crypto=require("node:crypto");
const dir=fs.mkdtempSync("/tmp/wat114-"),path=dir+"/store.db";
let db=new DatabaseSync(path);
db.exec("PRAGMA synchronous=FULL;CREATE TABLE versions(scope TEXT,id TEXT PRIMARY KEY,seq INTEGER,bytes BLOB,UNIQUE(scope,seq));CREATE TABLE receipts(id TEXT PRIMARY KEY,scope TEXT,base TEXT,hash TEXT);CREATE TABLE audit(id TEXT,actor TEXT,action TEXT,at INTEGER,PRIMARY KEY(id,action))");
const auth={user:"fictif",scope:null,active:true,attested:true,roles:["prepare"]};
function check(action,key){
 if(!auth.active||!auth.attested||auth.scope!==key||!auth.roles.includes(action))throw Error("denied");
}
function atomic(fn){
 db.exec("BEGIN IMMEDIATE");
 try{const result=fn();db.exec("COMMIT");return result}
 catch(e){db.exec("ROLLBACK");throw e}
}
function log(id,action){db.prepare("INSERT INTO audit VALUES(?,?,?,?)").run(id,auth.user,action,Date.now())}
function commit({key,base,id,bytes},fail=false){
 return atomic(()=>{
  check("prepare",key);
  const blob=Buffer.from(bytes);
  if(blob.length>1048576||blob.length<49||blob.subarray(0,5).toString()!=="WATB1"||!/^[-a-f0-9]{36}$/.test(id))throw Error("format");
  const hash=crypto.createHash("sha256").update(blob).digest("hex");
  const head=db.prepare("SELECT id,seq FROM versions WHERE scope=? ORDER BY seq DESC LIMIT 1").get(key);
  const old=db.prepare("SELECT * FROM receipts WHERE id=?").get(id);
  if(old){
   if(old.scope!==key||old.base!==base||old.hash!==hash||head?.id!==id)throw Error("collision");
   return {key,id,base,number:head.seq,hash};
  }
  if((head?.id||"")!==base)throw Error("stale");
  const number=(head?.seq||0)+1;
  db.prepare("INSERT INTO versions VALUES(?,?,?,?)").run(key,id,number,blob);
  db.prepare("INSERT INTO receipts VALUES(?,?,?,?)").run(id,key,base,hash);
  if(fail)throw Error("interruption");
  log(id,"prepare");
  return {key,id,base,number,hash};
 });
}
function review(key,id,action){
 return atomic(()=>{
  if(!["validate","control"].includes(action))throw Error("role");
  check(action,key);
  const latest=db.prepare("SELECT id FROM versions WHERE scope=? ORDER BY seq DESC LIMIT 1").get(key);
  const events=db.prepare("SELECT * FROM audit WHERE id=?").all(id);
  if(latest?.id!==id||events.some(e=>e.actor===auth.user)||!events.some(e=>e.action===(action==="control"?"validate":"prepare")))throw Error("separation");
  log(id,action);
 });
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||"/usr/bin/chromium"});
 try{
  const ctx=await browser.newContext();
  const html=fs.readFileSync("finance.html","utf8"),js=html.slice(html.indexOf("async function bookFile("),html.indexOf("function restoreBook("))+html.slice(html.indexOf("function localRevisionStore("),html.indexOf("function revisionMessage("));
  await ctx.route("**/*",r=>r.request().isNavigationRequest()?r.fulfill({contentType:"text/html",body:"<main></main>"}):r.abort());
  const open=async(context=ctx)=>{
   const page=await context.newPage();await page.goto("https://recette.invalid/");
   await page.addScriptTag({content:js+';window.aad=new TextEncoder().encode("scope-fictif");window.valid=()=>true;window.slot=async()=>localRevisionStore("outbox:"+await revisionKey(aad),valid);'});
   return page;
  };
  const phrase=crypto.randomUUID();
  let page=await open();
  if(process.argv.includes("--two-devices")){
   const peer=await browser.newContext();
   await peer.route("**/*",r=>r.request().isNavigationRequest()?r.fulfill({contentType:"text/html",body:"<main></main>"}):r.abort());
   const second=await open(peer);
   const read=key=>{
    check("prepare",key);
    const row=db.prepare("SELECT v.id,v.seq AS number,v.bytes,r.hash FROM versions v JOIN receipts r USING(id) WHERE v.scope=? ORDER BY seq DESC LIMIT 1").get(key);
    return {...row,key,bytes:[...row.bytes]};
   };
   auth.scope=await page.evaluate(()=>revisionKey(aad));
   for(const tab of [page,second]){
    await tab.exposeFunction("sendTest",commit);await tab.exposeFunction("getTest",read);
    await tab.evaluate(pass=>{
     const state={};
     window.run=(op,n)=>revisionVault(aad,pass,state,valid,op,{items:[{amount:n}]});
     window.push=wrong=>flushFinanceQueue(aad,valid,async r=>{
      const ack=await sendTest({...r,bytes:[...r.bytes]});
      return wrong?{...ack,hash:"wrong"}:ack;
     });
     window.pull=accept=>pullFinanceRevision(aad,pass,valid,async key=>{
      const r=await getTest(key);return {...r,bytes:new Uint8Array(r.bytes)};
     },accept?()=>"incoming":undefined);
     window.take=async()=>{const row=await run("latest");state.localBase=row.base;return row.data.items[0].amount};
    },phrase);
   }
   await page.evaluate(()=>run("queue",30));
   await assert.rejects(page.evaluate(()=>push(true)),/receipt/);
   await page.evaluate(()=>push(false));
   await second.evaluate(()=>pull(false));
   assert.equal(await second.evaluate(()=>take()),30);
   await second.evaluate(()=>run("save",50));
   await page.evaluate(()=>run("queue",40));await page.evaluate(()=>push(false));
   await assert.rejects(second.evaluate(()=>pull(false)),/stale/);
   await second.evaluate(()=>pull(true));
   assert.equal(await second.evaluate(()=>take()),40);
   assert.equal(await second.evaluate(async()=>(await run("previous")).data.items[0].amount),50);
   second.once("dialog",d=>d.accept());
   await second.evaluate(()=>run("resolve",60));
   await second.evaluate(()=>run("queue",60));
   await second.evaluate(()=>push(false));
   await page.evaluate(()=>pull(false));assert.equal(await page.evaluate(()=>take()),60);
   assert.equal(db.prepare("SELECT count(*) AS n FROM audit").get().n,3);
   console.log("OK · deux navigateurs isolés, reçu altéré, conflit, conservation et reprise bidirectionnelle");return;
  }
  await page.evaluate(async pass=>{
   const a={},draft={items:[{ref:"TEST-114",amount:34}],choices:[["test",[{parts:[{amount:34,code:"4011"}]}]]]};
   await revisionVault(aad,pass,a,valid,"queue",draft);
   try{await revisionVault(aad,pass,a,valid,"queue",{...draft,items:[]});throw Error("overwrite")}catch(e){if(e.message!=="pending")throw e}
   if((await revisionVault(aad,pass,{},valid,"latest")).number!==1)throw Error("atomic");
  },phrase);
  await page.close();page=await open();
  const request=await page.evaluate(async pass=>{
   const row=await revisionVault(aad,pass,{},valid,"resume");
   if(row.data.items[0].ref!=="TEST-114")throw Error("resume");
   const {pending:p}=await slot();return {...p,bytes:[...p.bytes]};
  },phrase);
  auth.scope=request.key;
  assert(!Buffer.from(request.bytes).includes("TEST-114"));
  assert.throws(()=>commit(request,true),/interruption/);
  const counts=()=>["versions","receipts","audit"].map(t=>db.prepare("SELECT count(*) AS n FROM "+t).get().n);
  assert.deepEqual(counts(),[0,0,0]);
  await page.exposeFunction("isolated",commit);
  await page.evaluate(async()=>{
   try{await flushFinanceQueue(aad,valid,async r=>{const a=await isolated({...r,bytes:[...r.bytes]});return {...a,id:"wrong"}})}catch(e){if(e.message!=="receipt")throw e}
   if(!(await slot()).pending)throw Error("unconfirmed");
  });
  db.close();db=new DatabaseSync(path);
  auth.active=false;assert.throws(()=>commit(request),/denied/);auth.active=true;
  auth.attested=false;assert.throws(()=>commit(request),/denied/);auth.attested=true;
  await page.evaluate(async()=>{
   await flushFinanceQueue(aad,valid,r=>isolated({...r,bytes:[...r.bytes]}));
   if((await slot()).pending)throw Error("still pending");
  });
  assert.deepEqual(counts(),[1,1,1]);
  const {key,id}=request;
  auth.roles=["validate","control"];assert.throws(()=>review(key,id,"validate"),/separation/);
  auth.user="visa";review(key,id,"validate");assert.throws(()=>review(key,id,"control"),/separation/);
  auth.user="controle";review(key,id,"control");assert.deepEqual(counts(),[1,1,3]);
  console.log("OK · IndexedDB → SQLite, interruption, reçu, rôles distincts et journal");
 }finally{db.close();await browser.close();fs.unlinkSync(path);fs.rmdirSync(dir)}
})().catch(e=>{console.error(e);process.exitCode=1});
