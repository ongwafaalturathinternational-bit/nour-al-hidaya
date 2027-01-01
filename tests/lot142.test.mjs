import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const src=readFileSync(new URL('../lib/wat-pilotage.js',import.meta.url),'utf8');
test('Lot · transaction, doublon, retrait, absence de noms et présence contradictoire',async()=>{
 const nodes=[];
 const el=(root,type,textContent)=>{const n={type,textContent,isConnected:true,dataset:{},setAttribute(){},add(){},replaceChildren(){}};nodes.push(n);return n};
 const ref=path=>({collection:k=>ref(path+'/'+k),doc:k=>ref(path+'/'+k),path});
 const stock={id:'s',source:'SHA256 '+'a'.repeat(64),code:'STOCK-AAAAAAAAAAAA'};
 const task={status:'confirme',volunteerId:'v1',id:'v1',volunteerName:'Personne fictive',assignmentRole:'Accueil'};
 const activity={id:'a',projectId:'p',status:'planifiee',activityDate:'2027-02-01'};
 const db={'projects/p/milestones/s':stock,'projects/p/volunteers/v1':task,'volunteers/v1':{status:'actif'},'activities/a':activity};
 const writes=[];
 const tx={get:async r=>({exists:!!db[r.path],data:()=>db[r.path]}),set:(r,d)=>{writes.push(d);db[r.path]=d}};
 const ctx={el,crypto,TextEncoder,ui:x=>x,Option:class{},WATFirebase:{db:{collection:ref,runTransaction:fn=>fn(tx)}},firebase:{firestore:{FieldValue:{serverTimestamp:()=>1}}}};
 const {lotPanel,lotStatus}=runInNewContext(src.slice(src.indexOf("  const fingerprint="),src.indexOf("  const campaignEntry"))+src.slice(src.indexOf("  async function lotKey"),src.indexOf("  function project(p,user"))+";({lotPanel,lotStatus})",ctx);
 async function select(){
  nodes.length=0;
  lotPanel({}, {uid:"operator"},{id:"p"},[stock],[task],[activity],true,false,async()=>true,()=>true,async()=>{});
  const [a,b]=nodes.filter(n=>n.type==="select");a.value=b.value="0";await a.onchange();
  return nodes.find(n=>n.type==="button");
 }
 await (await select()).onclick();await (await select()).onclick();
 assert.equal(writes.length,1);assert.match(writes[0].code,/^LOT-[A-F0-9]{28}$/);
 assert.ok(!JSON.stringify(writes[0]).includes(task.volunteerName));
 activity.activityDate="2027-02-02";
 const button=await select();db['volunteers/v1'].status="inactif";await button.onclick();assert.equal(writes.length,1);
 const entry={activityId:"a",participantType:"benevole",participantRef:"v1",status:"present"};
 assert.equal(lotStatus([entry,{...entry,status:"absent"}],"a","v1"),"conflict");
});
