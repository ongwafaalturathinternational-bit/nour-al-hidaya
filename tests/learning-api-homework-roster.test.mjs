import test from 'node:test';
import assert from 'node:assert/strict';
import {bindTrialRegistry} from '../workers/learning-api/src/homework-mandates.js';
import {encodeFields} from '../workers/learning-api/src/firestore-rest.js';

test('NH-DO-01 · registre privé, gel du périmètre, refus dès retrait',async()=>{
 const links=[1,2].map(i=>({testOnly:true,lesson:"1",teacher:"TEST-F1",learner:"TEST-A"+i,group:"TEST-G"+i,
  enrollment:"E"+i,beneficiary:"B"+i,mandate:"M"+i,assignment:"S"+i,structure:"S",period:"P",program:"N",
  permissions:{apprenant:["liste","remettre"],formateur:["liste","corriger"]}}));
 const docs=links.map(g=>({...g,approved:true,revoked:false,active:true,start:1,end:260,trial:"NH-DO-01",
  permissions:{formateur:["liste","publier"],apprenant:["liste"]}}));
 let calls=0,now=110;
 const store={async getDocument(c,id){
  calls++;assert.equal(c,"learningBeneficiaryAccess");
  return {name:"projects/wat-connect-staging/databases/(default)/documents/"+c+"/"+id,fields:encodeFields(docs.find(d=>d.mandate===id))};
 }};
 const config={links,start:100,end:200};
 const read=bindTrialRegistry(store,config,()=>now);
 await assert.rejects(read("X"));assert.equal(calls,0);
 const [a]=await read("TEST-A1");assert.equal(calls,1);assert.equal(a.end,200);
 assert.deepEqual(a.permissions,{formateur:["liste"],apprenant:["liste"]});
 assert.equal((await read("TEST-F1")).length,2);
 docs[0].beneficiary="B2";await assert.rejects(read("TEST-A1"));
 docs[0].beneficiary="B1";docs[0].revoked=true;await assert.rejects(read("TEST-A1"));
 assert.equal((await read("TEST-A2")).length,1);
 now=200;await assert.rejects(read("TEST-A2"));
 links[1].beneficiary="B1";assert.throws(()=>bindTrialRegistry(store,config));
});
