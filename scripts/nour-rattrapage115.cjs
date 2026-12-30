const {chromium}=require("playwright"),fs=require("node:fs"),assert=require("node:assert/strict");
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||"/usr/bin/chromium"});
 try{
  const page=await browser.newPage();
  const src=fs.readFileSync("lib/wat-nour-office.mjs","utf8");
  const html=fs.readFileSync("nour-al-hidaya.html","utf8").replace(/<script src=.*?<\/script>/g,"");
  await page.route("**/*",r=>r.request().isNavigationRequest()?r.fulfill({contentType:"text/html",body:html}):r.abort());
  await page.setContent('<section></section><template><h2>Test</h2></template>');
  await page.addScriptTag({content:`
   const state={auth:{currentUser:{}}},generation=1,page=null,sessionRegister={hidden:false},history={hidden:false},teaching={hidden:false},visibleScopes=["s"],scopes={schedule:"s"},busy=false,queueBusy=false,queued=false,translate=k=>k;
   const records=[{sessionId:"session-fictive",sessionDate:"2025-02-05",status:"absent"}],historyPage={records},ref="RECETTE NOUR WAT-NH-V1-L2";
   const catalogue=new Map([[ref,document.querySelector("template").content]]);
   let broken=false;
   async function request(action,{after}){
    if(action!=="sessionRegister")throw Error("write");
    if(!after)return {records:[{...records[0],lesson:ref}],after:"next"};
    if(broken)throw Error("network");
    return {records:[{sessionId:"other",sessionDate:"2099-01-05",lesson:ref}]};
   }
   ${src.slice(src.indexOf("  function lessonLookup("),src.indexOf("  function clearRegisterLinks("))}
   lessonLookup(document.querySelector("section"),records,"missedLessons","private-group");
  `});
  const lookup=page.getByText("missedLessons",{exact:true});
  await lookup.click();
  assert.match(await page.innerText("section"),/2099-01-05/);
  const link=await page.locator("a").getAttribute("href");
  assert.equal(link,"/nour-al-hidaya#revision-2");
  await page.evaluate(()=>{broken=true});await lookup.click();
  assert.match(await page.innerText("section"),/catchUpCalendar/);
  assert.equal(await page.locator("a").count(),1);
  assert.equal(await page.getByText("catchUp",{exact:true}).count(),0);
  await page.goto("https://recette.invalid"+link);
  const results=await page.evaluate(()=>{
   const uid="fictif";window.WATFirebase={ready:false,auth:{currentUser:{uid,emailVerified:true}}};
   S.role="apprenant";S.cur=uid;S.learners=[{id:uid,by:"firebase",name:"Test"}];
   S.acc={};renderContent();const blocked=!R.lesson;
   S.acc[accKey()]={v:S.rules.v};renderContent();const opened=R.lesson?.id===2&&location.hash==="#parcours";
   R.lesson=null;location.hash="#revision-9";renderContent();
   return [blocked,opened,!R.lesson];
  });
  assert.deepEqual(results,[true,true,true]);
  console.log("OK · calendrier paginé, coupure réseau, lien neutre, règlement et leçons autorisées");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
