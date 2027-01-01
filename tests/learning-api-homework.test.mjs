import test from 'node:test';
import assert from 'node:assert/strict';
import {homeworkService,memoryStore} from '../workers/learning-api/src/homework-service.js';

const m=(role,extra={})=>({role,expiresAt:'2027-12-31T00:00:00Z',...extra});
const table={'prof/g1':m('teacher'),'eleve/g1':m('learner'),'autre/g1':m('learner'),'prof2/g2':m('teacher'),'ancien/g1':m('teacher',{expiresAt:'2026-01-01T00:00:00Z'})};
const make=()=>homeworkService({store:memoryStore(),mandates:async(u,g)=>table[`${u}/${g}`],now:()=>new Date('2027-01-01T10:00:00Z')});
const as=uid=>({uid});
const hw={requestId:'a1',homeworkId:'h1',groupId:'g1',title:'Fictif',brief:'Consigne fictive',due:'2027-01-08'};
const code=c=>e=>e.code===c;

test('parcours complet, rejeu sans doublon et confidentialité',async()=>{
  const s=make(); await s.assign(as('prof'),hw); await s.assign(as('prof'),hw);
  const send={requestId:'b1',homeworkId:'h1',answer:'Réponse fictive'};
  const r=await s.submit(as('eleve'),send); assert.deepEqual(await s.submit(as('eleve'),send),r);
  await s.correct(as('prof'),{requestId:'c1',homeworkId:'h1',learnerId:'eleve',mark:3,comment:'Bravo'});
  assert.equal((await s.result(as('eleve'),{homeworkId:'h1'})).submission.correction,undefined);
  await s.publish(as('prof'),{requestId:'p1',homeworkId:'h1',learnerId:'eleve'});
  assert.equal((await s.result(as('eleve'),{homeworkId:'h1'})).submission.correction.mark,3);
  assert.equal((await s.result(as('autre'),{homeworkId:'h1'})).submission,null);
});
test('refus hors mandat, expiré, doublon et identifiant réutilisé',async()=>{
  const s=make();
  for(const u of ['eleve','prof2','ancien']) await assert.rejects(s.assign(as(u),hw),code('FORBIDDEN'));
  for(const due of ['2027-02-30','2027-13-45']) await assert.rejects(s.assign(as('prof'),{...hw,due}),code('INVALID_DATE'));
  await s.assign(as('prof'),hw);
  await s.submit(as('eleve'),{requestId:'b1',homeworkId:'h1',answer:'x'});
  await assert.rejects(s.submit(as('eleve'),{requestId:'b2',homeworkId:'h1',answer:'y'}),code('ALREADY_SUBMITTED'));
  await assert.rejects(s.submit(as('eleve'),{requestId:'b1',homeworkId:'h1',answer:'y'}),code('REQUEST_REUSED'));
  await assert.rejects(s.correct(as('eleve'),{requestId:'c1',homeworkId:'h1',learnerId:'eleve',mark:3,comment:'x'}),code('FORBIDDEN'));
});
