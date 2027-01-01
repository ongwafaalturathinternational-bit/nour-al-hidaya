import test from 'node:test';
import assert from 'node:assert/strict';
import {homeworkService,memoryStore} from '../workers/learning-api/src/homework-service.js';
import {durableStore} from '../workers/learning-api/src/homework-durable-object.js';
import {homeworkHandler} from '../workers/learning-api/src/homework-isolated.js';
import {homeworkClient} from '../workers/learning-api/src/homework-client.js';

const fakeStorage=()=>{ const inner=memoryStore(); return {transaction:fn=>inner.transaction(db=>fn({get:async k=>db.get(k),put:async(k,v)=>{db.set(k,structuredClone(v));}}))}; };

test('coupure après écriture, rejeu unique, listes par rôle',async()=>{
  const service=homeworkService({store:durableStore(fakeStorage()),mandates:async u=>({role:u==='prof'?'teacher':'learner',expiresAt:'2099-01-01'})});
  const handle=homeworkHandler({service,verify:async r=>({uid:r.headers.get('x-test-uid')})});
  await service.assign({uid:'prof'},{requestId:'a1',homeworkId:'h1',groupId:'g1',title:'Fictif',brief:'Consigne',due:'2099-01-01'});
  const saved=new Map(); let lose=true;
  const client=homeworkClient({uid:'eleve',storage:{getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v)},headers:async()=>({'x-test-uid':'eleve'}),
    fetchImpl:async(url,init)=>{ const response=await handle(new Request(`http://test${url}`,init)); if(lose){lose=false;throw new Error('reçu perdu');} return response; }});
  assert.deepEqual(await client.send('submit',{homeworkId:'h1',answer:'Réponse'}),{pending:1,rejected:0});
  assert.deepEqual(await client.flush(),{pending:0,rejected:0});
  const teacher=await service.list({uid:'prof'},{groupId:'g1'});
  assert.equal(teacher.items[0].submissions.length,1);
  assert.equal((await service.list({uid:'autre'},{groupId:'g1'})).items[0].submission,null);
});
