import {createRequire} from "node:module";
import {resolve,join} from "node:path";
import {readFileSync,mkdtempSync} from "node:fs";
import {tmpdir} from "node:os";
import {createHash,randomUUID} from "node:crypto";
import {DatabaseSync} from "node:sqlite";
import assert from "node:assert/strict";
import {bindReview} from "./port-controle.mjs";
import {openRegister} from "./registre121.mjs";
const {chromium}=createRequire(resolve(process.argv[2],"package.json"))("playwright");
const browser=await chromium.launch({executablePath:"/usr/bin/chromium"});
const path=join(mkdtempSync(join(tmpdir(),"wat-r01-")),"isolated.db");
const reg=openRegister(path,async uid=>({uid,testOnly:true,verified:true,attested:true,until:Date.now()+60000}));
const db=new DatabaseSync(path),key="TEST";
try{
 const pages={};
 for(const mode of ["prepare","validate","control"]){
  db.prepare("INSERT INTO mandates VALUES(?,?,?,0,?,1)").run(mode,key,mode,Date.now()+60000);
  const page=pages[mode]=await browser.newPage(),port=bindReview(reg,mode,key,mode);
  page.setDefaultTimeout(4000);
  await page.exposeFunction("list",port.list);await page.exposeFunction("act",port.act);
  await page.route("**/*",r=>r.fulfill({contentType:"text/html",body:"<main></main>"}));
  await page.goto("https://localhost/");
  await page.addScriptTag({content:readFileSync(new URL("./poste-controle.mjs",import.meta.url),"utf8").replace("export function","function")});
 }
 const mount=mode=>pages[mode].evaluate(m=>{window.stopView?.();window.stopView=poste(document.querySelector("main"),m,{list,act},()=>true)},mode);
 const click=async(mode,name,buffer,record)=>{
  const p=pages[mode];await mount(mode);
  if(record){
   await p.getByLabel("Fiche annuelle").setInputFiles({name:"fiche.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(record))});
   await p.getByLabel("Original à rapprocher").setInputFiles({name:"piece",mimeType:"application/octet-stream",buffer:Buffer.from(mode==="control"&&record===first?"avant":"après")});
  }
  await p.getByLabel("Justificatif · "+name).setInputFiles({name:"fixture",mimeType:"application/octet-stream",buffer});
  await p.getByRole("button",{name,exact:true}).click();await p.getByRole("button",{name,exact:true}).waitFor({state:"detached"});
 };
 const commit=(base,n)=>reg.commit("prepare",{key,id:randomUUID(),base,bytes:Buffer.concat([Buffer.from("WATB1"),Buffer.alloc(55,n)])});
 const make=(ref,doc)=>({format:"WAT-controle-1",revision:ref.hash,year:"2026",piece:"Opération d",original:createHash("sha256").update(doc).digest("hex")});
 const one=await commit("",1);
 await click("validate","Valider la révision examinée",Buffer.concat([Buffer.from("WATB1"),Buffer.alloc(55,1)]));
 const first=make(one,"avant");
 await click("control","Consigner une observation",Buffer.from("constat"),first);
 const two=await commit(one.id,2);
 const second=make(two,"après");
 const respond=link=>bindReview(reg,"prepare",key,"prepare").act({ref:two,operation:"answer",id:one.id,proof:"a".repeat(64),link});
 for(const bad of [undefined,first,{...second,piece:"Opération x"}])await assert.rejects(respond(bad));
 await click("prepare","Répondre sans lever",Buffer.from("réponse"),second);
 assert.equal((await reg.corrections("prepare",key)).items[0].state,"answered");
 await assert.rejects(bindReview(reg,"prepare",key,"prepare").act({operation:"clear",id:one.id,ref:two}));
 const b=Buffer.concat([Buffer.from("WATB1"),Buffer.alloc(55,2)]);
 await click("validate","Valider la révision examinée",b);
 await click("control","Contrôler sans nouvelle observation",b);
 await assert.rejects(bindReview(reg,"control",key,"control").act({ref:two,id:one.id,operation:"clear",proof:"e".repeat(64),link:{...second,original:first.original}}));
 await click("control","Lever après contrôle indépendant",Buffer.from("visa de recette"),second);
 assert.equal((await reg.corrections("prepare",key)).items[0].state,"cleared");
 const entry=(await bindReview(reg,"control",key,"control").list()).items.find(i=>i.id===one.id);
 assert.equal(entry.link.original,first.original);
 assert.deepEqual(entry.events.map(e=>[e.hash,e.original]),[[two.hash,second.original],[two.hash,second.original]]);
 console.log("Révisions et originaux reliés du constat à la levée. Quatre substitutions refusées.");
}finally{await browser.close();db.close();reg.close()}
