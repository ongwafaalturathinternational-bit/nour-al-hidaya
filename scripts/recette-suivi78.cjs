const {chromium}=require('playwright'),assert=require("node:assert/strict"),fs=require('node:fs');
const nour=fs.readFileSync("nour-al-hidaya.html","utf8");
const code=[...nour.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).find(s=>s.includes("function quizReview"));
new Function(code);
const fragment=code.slice(code.indexOf("function quizReview"),code.indexOf("function vProgres"));
const next=code.match(/^ qnext\(\).*$/m)[0];
const review=new Function("LESSONS","S","AVAIL","R",`
 const workLabel=f=>f,me=()=>({by:"firebase"}),esc=x=>String(x).replaceAll("<","&lt;"),Lx=id=>({title:"Cours "+id});
 let writes=0;function finishLessonScore(){writes++}
 ${fragment}
 const actions={${next}};
 actions.qnext();actions.qnext();
 return [writes,quizReview(1,R.lesson.q),revisionList({id:"a",by:"firebase"}),revisionList({id:"b",by:"firebase"})]`);
for(const item of [{t:"qcm",o:["ok","autre"],a:0},{t:"order",items:["ok","suite"]},{t:"match",p:[["A","ok"]]}]){
 const [writes,text,list,other]=review({1:{quiz:[{...item,q:"<test>"}]}},{cur:"a",done:{a:{1:{s:1,t:3},2:{s:3,t:3},3:{s:0,t:3}}}},[1,2],{lesson:{id:1,q:{fb:{ok:false},i:0}}});
 assert.equal(writes,1);assert.match(text,/ok/);assert.match(text,/&lt;test>/);assert.match(text,/data-work-lesson="1"/);
 assert.match(list,/Cours 1/);assert.doesNotMatch(list,/Cours [23]/);assert.equal(other,"");
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||"/usr/bin/chromium"});
 try{
 const p=await browser.newPage();p.setDefaultTimeout(3000);
 await p.route("**/*",r=>r.abort());
 const source=fs.readFileSync("lib/wat-pilotage.js","utf8");
 for(const name of ["Tabaski","Ramadan"]){
  await p.setContent('<html lang="fr"><div id="root"></div></html>');
  await p.addScriptTag({content:source.replace("function preparation(","window.prepare=preparation;function preparation(")});
  await p.evaluate(name=>{
   window.prepare(document.querySelector("#root"),{name},()=>true,r=>window.saved=r,
    [{name:"Projet",amount:800,status:"actif",category:"projet",year:2026}],
    ["validee","soumise","rejetee"].map(status=>({amount:300,type:"depense",status,date:"2026-11-10"})));
  },name);
  await p.locator("summary").click();
  for(const [i,v] of [10,5,1,5,2,60].entries())await p.locator("input").nth(i).fill(String(v));
  await p.selectOption('select',"0");
  assert.match(await p.locator('[role=status]').innerText(),/4 × 60 = 240 FCFA.*-40 FCFA/);
  await p.locator("button").first().click();
  assert.match(await p.evaluate(()=>saved.objective),/240 FCFA/);
  await p.locator("input").last().fill("-1");assert(await p.locator("button").first().isDisabled());
  await p.locator("button").last().click();assert.equal(await p.inputValue("select"),"");
 }
 console.log("OK corrections, tentative unique, progrès privés, achats projetés des deux campagnes et jalon");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
