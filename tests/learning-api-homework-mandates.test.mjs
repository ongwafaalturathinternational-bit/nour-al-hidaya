import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readHomeworkMandates} from '../workers/learning-api/src/homework-mandates.js';
import {encodeFields} from '../workers/learning-api/src/firestore-rest.js';
test('devoirs · intersection inscription, attribution, période et droits par opération',async()=>{
 const scopes=['learning.assessments.read','learning.assessments.manage'];
 const link={testOnly:true,active:true,approved:true,revoked:false,teacher:'F',learner:'A',start:0,end:4102444800000,
  assignment:'M',structure:'S',group:'G',enrollment:'I',beneficiary:'B',period:'P',program:'N',
  permissions:{formateur:['liste','attribuer','corriger','publier'],apprenant:['liste','remettre']}};
 const assignment={assignmentId:'M',active:true,scopeGrants:scopes,groupIds:['G'],structureIds:['S'],programIds:['N'],validFrom:null,validUntil:'2099-01-01T00:00:00Z'};
 const perimeter={structureId:'S',programId:'N',periodId:'P',status:'active'};
 const data={'learningEnrollments/I':{...perimeter,groupId:'G',beneficiaryId:'B'},'learningGroups/G':{...perimeter,name:'G'},
  'learningStructures/S':{name:'S',type:'school',status:'active'},'programs/N':{status:'active'},
  'staffAccess/F':{active:true,testOnly:true,scopes},'learningStaffAssignments/F':{active:true,assignments:[assignment]}};
 const read=readHomeworkMandates({getDocument:async(c,k)=>({name:'projects/wat-connect-staging/databases/(default)/documents/'+c+'/'+k,fields:encodeFields(data[c+'/'+k])})},async()=>[link]);
 const [g]=await read('F');
 assert.deepEqual(g.permissions.formateur,['liste','attribuer','corriger']);
 assert.equal(g.end,Date.parse(assignment.validUntil));
 await assert.rejects(read('B'));
 for(const [o,k,v] of [[assignment,'active',false],[assignment,'validUntil','2020-01-01T00:00:00Z'],[link,'beneficiary','X'],[data['learningEnrollments/I'],'status','withdrawn'],[data['learningGroups/G'],'periodId','Y'],[data['staffAccess/F'],'testOnly',false]]){
  const prev=o[k];o[k]=v;await assert.rejects(read('A'));o[k]=prev;
 }
});
