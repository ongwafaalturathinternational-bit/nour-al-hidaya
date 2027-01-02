const {chromium}=require("playwright"),fs=require("node:fs"),assert=require("node:assert/strict");
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||"/usr/bin/chromium"});
 try{
  const page=await browser.newPage();
  const html=fs.readFileSync("nour-al-hidaya.html","utf8").replace(/<script src=.*?<\/script>/g,"");
  await page.route("**/*",r=>r.request().isNavigationRequest()?r.fulfill({contentType:"text/html",body:html}):r.abort());
  await page.goto("https://recette.invalid/#nowelcome");
  const result=await page.evaluate(async()=>{
   const uid="fictif",id=AVAIL[0],key=uid+":"+id;
   window.WATFirebase={ready:false,auth:{currentUser:{uid,emailVerified:true}}};
   S.role="apprenant";S.cur=uid;S.learners=[{id:uid,by:"firebase"}];S.set.lang="fr";
   S.done[uid]={[id]:{s:1,t:3}};S.reflect[key]="note-privee";S.practice[key]=[0];
   const hw="personal_"+id+"_"+crypto.randomUUID();
   S.subs=[{hw,text:"texte-secret",u:uid,date:"2026-01-01"},{hw,text:"tiers",u:"autre",date:"2026-03-31"}];
   localStorage.setItem(learningQueueKey(uid),JSON.stringify([{recordId:"p",data:{kind:"practice",itemId:String(id)}}]));
   const view=pendingStudy();
   const checks=[view.includes("data-retry-study"),!view.includes("texte-secret"),!view.includes("note-privee")];
   const button=document.createElement("button");document.body.append(button);
   let reads=0,attempts=0;
   refreshNourNetworkView=()=>{};
   WATFirebase.db={collection:()=>{reads++;return {doc:()=>({collection:()=>({get:async()=>({metadata:{fromCache:false,hasPendingWrites:false},forEach:()=>{}})})})}}};
   syncPendingProgress=async()=>0;
   syncPendingLearning=async()=>{attempts++;throw Error("offline")};
   await refreshLearner(button,true);
   checks.push(attempts===1,reads===0,readLearningQueue(uid,true).length===1);
   syncPendingLearning=async()=>{localStorage.setItem(learningQueueKey(uid),"[]");return 1};
   await refreshLearner(button,true);
   checks.push(reads===1,pendingStudy()==="");
   WATFirebase.auth.currentUser.uid="autre";
   await refreshLearner(button,true);
   checks.push(reads===1,pendingStudy()==="");
   return checks;
  });
  assert.deepEqual(result,Array(10).fill(true));
  console.log("Reprise privée, conservation après échec, actualisation et changement de compte OK");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
