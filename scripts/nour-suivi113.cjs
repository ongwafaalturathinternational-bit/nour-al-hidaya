const {chromium}=require("playwright"),fs=require("node:fs"),assert=require("node:assert/strict");
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||"/usr/bin/chromium"});
 try{
  const page=await browser.newPage();
  const html=fs.readFileSync("nour-al-hidaya.html","utf8").replace(/<script src=.*?<\/script>/g,"");
  await page.route("**/*",r=>r.request().isNavigationRequest()?r.fulfill({contentType:"text/html",body:html}):r.abort());
  await page.goto("https://recette.invalid/#nowelcome");
  const result=await page.evaluate(()=>{
   const uid="fictif",id=AVAIL[0],key=uid+":"+id;
   window.WATFirebase={ready:false,auth:{currentUser:{uid,emailVerified:true}}};
   S.role="apprenant";S.cur=uid;S.learners=[{id:uid,by:"firebase"}];S.set.lang="fr";
   S.done[uid]={[id]:{s:1,t:3}};S.reflect[key]="note-privee";S.practice[key]=[0];
   const hw="personal_"+id+"_"+crypto.randomUUID();
   S.subs=[{hw,text:"texte-secret",u:uid,date:"2026-01-01"},{hw,text:"tiers",u:"autre",date:"2026-03-31"}];
   localStorage.setItem(learningQueueKey(uid),JSON.stringify([{recordId:"p",data:{kind:"practice",itemId:String(id)}}]));
   const card=privateFollowUp(me());
   const checks=[card.includes(hw),!card.includes("2026-03-31"),!card.includes("texte-secret"),!card.includes("note-privee"),card.includes("En attente de synchronisation")];
   for(const [part,marker] of [[3,"note-privee"],[4,"Ces choix restent"],[6,"Question 1"]]){
    A.resumeStudy(id+"-"+part);checks.push(lessonView().includes(marker));
   }
   checks.push(A.resumeStudy("999-6")===false);
   WATFirebase.auth.currentUser.uid="autre";
   checks.push(privateFollowUp(me())===""&&A.resumeStudy(id+"-3")===false);
   return checks;
  });
  assert.deepEqual(result,Array(10).fill(true));
  console.log("OK · reprise privée par leçon, file, isolation et accès refusé");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
