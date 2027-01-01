import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import assert from "node:assert/strict";
import test from "node:test";
const src=readFileSync("lib/wat-nour-office.mjs","utf8");
const lookup=src.slice(src.indexOf("  function lessonLookup("),src.indexOf("  function clearRegisterLinks"));
test("Reprendre le calendrier au curseur interrompu, isolé par session",async()=>{
 const records=["a","b"].map(sessionId=>({sessionId,status:"absent",sessionDate:"2026-02-01"}));
 const calls=[],auth={currentUser:{}},elements=[];
 const ctx={generation:1,state:{auth},historyPage:{records},page:{},navigator:{onLine:true},document:{createElement(){return {hasAttribute(){return false},setAttribute(){},removeAttribute(){},isConnected:true,append(){},replaceChildren(){}}}},
  translate:k=>k,sessionRegister:{},history:{},busy:false,queueBusy:false,queued:false,catalogue:new Map(),
  request:async(_,input)=>{
   calls.push(input.after);
   if(calls.length===2)throw Error("network");
   return {after:input.after?null:"next",records:[{...records[input.after?1:0],lesson:"ref"}]};
  }};
 const run=runInNewContext(lookup+";lessonLookup",ctx);
 run({append(...a){elements.push(...a)}},records,"missedLessons","G");
 const button=elements[0];await button.onclick();
 assert.equal(button.textContent,"resumeCalendar");
 ctx.navigator.onLine=false;await button.onclick();ctx.navigator.onLine=true;
 await button.onclick();assert.deepEqual(calls,[undefined,"next","next"]);
 assert.equal(button.textContent,"missedLessons");
 auth.currentUser={};await button.onclick();assert.equal(calls.length,3);
});
