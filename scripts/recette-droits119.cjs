const fs=require("node:fs"),assert=require("node:assert/strict"),{chromium}=require("playwright");
(async()=>{
 const {pilotVersion,compatible}=await import("./android-pilot.mjs");
 const pilot={cert:"1".repeat(64),applicationId:"org.wafaalturath.watconnect.staging.pilote",versionCode:68001};
 assert(compatible(pilot,{...pilot,versionCode:+pilotVersion("755")}));
 assert(+pilotVersion("756")>+pilotVersion("755"));
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||"/usr/bin/chromium"});
 try{
  const p=await b.newPage(),s=fs.readFileSync("index.html","utf8");
  await p.setContent("<main></main>");
  await p.addScriptTag({content:s.slice(s.indexOf("function recipeReadChecks"),s.indexOf("let authGeneration=0"))});
  const result=await p.evaluate(async()=>{
   window.tr=s=>s;
   const root=document.querySelector("main"),calls=[];
   let fake=true,active=true;
   window.WATFirebase={db:{collection:c=>({doc:id=>({get:async options=>{
    if(options.source!=="server")throw Error();
    if(!["staffAccess","users"].includes(c))calls.push(c);
    if(c==="financeControlReports")throw Object.assign(Error(),{code:"permission-denied"});
    return {metadata:{fromCache:c==="financeBudgets",hasPendingWrites:false},data:()=>c==="users"?{testOnly:fake}:{active,scopes:["finance.control.read"]}};
   }})})}};
   recipeReadChecks({uid:"fake"},root,()=>true);
   const check=root.querySelector("button");await check.onclick();
   const rows=[...root.querySelectorAll("p")].map(p=>p.textContent);
   const count=root.querySelectorAll("a").length;
   active=false;await check.onclick();const cleared=!root.querySelector("a");
   fake=false;await check.onclick();
   return {rows,count,calls,cleared,last:root.innerText};
  });
  assert.equal(result.count,2);assert(result.cleared);
  assert.match(result.rows[2],/non confirmée/);assert.match(result.rows[3],/refusée/);
  assert.deepEqual(result.calls,["financeTransactions","financeAccounts","financeBudgets","financeControlReports"]);
  assert.match(result.last,/Profil fictif requis/);
  console.log("OK · lecture seule, droits cumulés, refus distinct, cache, retrait, exclusion réelle et version Android");
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
