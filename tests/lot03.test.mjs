import {test} from "node:test";
import assert from "node:assert/strict";
import {compatible,setVersion} from "../scripts/android-pilot.mjs";
import {readFileSync} from "node:fs";
import vm from "node:vm";
test("Canal pilote : identité, signature et version strictement croissante",()=>{
 const old={applicationId:"org.wafaalturath.watconnect.staging.pilote",cert:"a".repeat(64),versionCode:7};
 const next={...old,versionCode:8};
 assert.equal(compatible(old,next),true);
 for(const patch of [{applicationId:"org.wafaalturath.watconnect.staging"},{cert:"b".repeat(64)},{versionCode:6},{versionCode:7}]){
   assert.equal(compatible(old,{...next,...patch}),false);
 }
});
test("Version Android unique et bornée",()=>{
 assert.equal(setVersion("    versionCode 1\n    versionName '1'","23"),"    versionCode 23\n    versionName '1'");
 for(const v of ["0","-1","12a","1000000000"])assert.throws(()=>setVersion("versionCode 1",v));
 assert.throws(()=>setVersion("versionCode 1\nversionCode 1","3"));
});
for(const lang of ["fr","en","ar"]){
 test("Navigation partagée "+lang,()=>{
   const el={textContent:"Retour au portail",closest:()=>null};
   const document={documentElement:{lang:"fr",dir:"ltr"},querySelectorAll:()=>[el],getElementById:()=>null};
   vm.runInNewContext(readFileSync("lib/wat-navigation.js","utf8"),{document,localStorage:{getItem:()=>lang}});
   assert.equal(document.documentElement.dir,lang==="ar"?"rtl":"ltr");
   assert.equal(el.textContent,({fr:"Retour au portail",en:"Back to portal",ar:"العودة إلى البوابة"})[lang]);
 });
}
test("Le paquet de navigation est présent dans les neuf entrées concernées",()=>{
 for(const name of ["index","administration","finance","activites","projets","programmes","club-khuddam","club-khuddam-espace","club-khuddam-inscription"])
   assert.match(readFileSync(name+".html","utf8"),/src="lib\/wat-navigation.js"/);
 for(const path of ["sw.js","scripts/prepare-capacitor-web.mjs"])assert.ok(readFileSync(path,"utf8").includes("lib/wat-navigation.js"));
});
