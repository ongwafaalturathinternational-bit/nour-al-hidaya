import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {homeworkService} from '../workers/learning-api/src/homework-service.js';
import {sqliteStore,homeworkHandler} from '../workers/learning-api/src/homework-isolated.js';

const table={prof:{role:'teacher'},eleve:{role:'learner'}};
const device=file=>{
  const store=sqliteStore(file);
  const service=homeworkService({store,mandates:async(u,g)=>g==='g1'&&table[u]?{expiresAt:'2099-01-01',...table[u]}:null});
  const handle=homeworkHandler({service,verify:async r=>({uid:r.headers.get('x-test-uid')})});
  const call=async(uid,action,body)=>{ const r=await handle(new Request(`http://test/api/learning/homework/${action}`,{method:'POST',headers:uid?{'x-test-uid':uid}:{},body:JSON.stringify(body)})); return [r.status,await r.json()]; };
  return {store,call};
};

test('persistance, deux appareils, conflit, reprise et révocation',async()=>{
  const file=join(mkdtempSync(join(tmpdir(),'hw-')),'hw.db'), a=device(file), b=device(file);
  assert.equal((await a.call('prof','assign',{requestId:'a1',homeworkId:'h1',groupId:'g1',title:'Fictif',brief:'Consigne',due:'2099-01-01'}))[0],200);
  const twice=await Promise.all([a.call('eleve','submit',{requestId:'b1',homeworkId:'h1',answer:'un'}),b.call('eleve','submit',{requestId:'b2',homeworkId:'h1',answer:'deux'})]);
  assert.deepEqual(twice.map(x=>x[0]).sort(),[200,409]);
  assert.equal((await b.call('prof','correct',{requestId:'c1',homeworkId:'h1',learnerId:'eleve',mark:2,comment:'Bien'}))[0],200);
  a.store.close(); b.store.close();
  const c=device(file);
  assert.equal((await c.call('eleve','result',{homeworkId:'h1'}))[1].submission.correction,undefined);
  assert.equal((await c.call('prof','publish',{requestId:'p1',homeworkId:'h1',learnerId:'eleve'}))[0],200);
  assert.equal((await c.call('eleve','result',{homeworkId:'h1'}))[1].submission.correction.mark,2);
  assert.equal((await c.call(null,'result',{homeworkId:'h1'}))[0],401);
  table.eleve.revoked=true;
  assert.equal((await c.call('eleve','result',{homeworkId:'h1'}))[0],403);
  c.store.close();
});
