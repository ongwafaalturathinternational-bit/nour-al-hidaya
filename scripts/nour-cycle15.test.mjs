import {test} from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {readFileSync} from "node:fs";
import {joinHistory} from "../lib/wat-nour-office.mjs";

test("cumul par apprenant, correction sans doublon et refus des croisements",()=>{
 const page=joinHistory(null,{enrollmentId:"A"},{records:[{sessionId:1,status:"absent"}],after:"suite"});
 const input={enrollmentId:"A",after:"suite"};
 const result={records:[{sessionId:2,status:"absent"},{sessionId:1,status:"present"}],after:null};
 const next=joinHistory(page,input,result);
 assert.equal(next.records.length,2);
 assert.equal(next.records[0].status,"present");
 assert.throws(()=>joinHistory(page,{...input,enrollmentId:"B"},result));
 assert.throws(()=>joinHistory(page,{...input,after:"autre"},result));
});
test("actualisation serveur du seul titulaire, refus des lectures tardives et des conflits locaux",async()=>{
 const html=readFileSync("nour-al-hidaya.html","utf8");
 const source=html.slice(html.indexOf("let refreshingLearner="),html.indexOf("document.addEventListener(\"click\"",html.indexOf("let refreshingLearner=")));
 const user={uid:"A",emailVerified:true},auth={currentUser:user};
 let calls=0,pending=[],writes=0,swap=false;
 const db={collection(k){assert.equal(k,"users");return {doc(id){assert.equal(id,"A");return {collection(name){return {async get({source}){
  assert.equal(source,"server");calls++;if(swap)auth.currentUser=null;
  return {metadata:{},forEach:f=>f({id:"1",data:()=>name==="progress"?{score:2,total:3}:{}})};
 }}}}}}}};
 const S={role:"apprenant",cur:"A",set:{lang:"fr"},done:{A:{}}};
 const refresh=vm.runInNewContext(source+";refreshLearner",{WATFirebase:{auth,db},window:{WATFirebase:{auth,db}},S,navigator:{onLine:true},firebaseAuthGeneration:1,
 isCurrentFirebaseSession:()=>true,toast(){},save(){writes++},AVAIL:[1],progressQueueKey:()=>1,learningQueueKey:()=>2,
 queueReadState:()=>0,queueChangedDuringRead:()=>false,readProgressQueue:()=>pending,readLearningQueue:()=>[],applyLearningRecord(){}});
 pending=[1];await refresh({});assert.equal(calls,0);
 pending=[];swap=true;await refresh({});assert.equal(writes,0);
 swap=false;auth.currentUser=user;await refresh({});assert.equal(writes,1);assert.equal(S.done.A[1].s,2);
});
