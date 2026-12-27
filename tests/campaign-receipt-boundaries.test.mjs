import {test} from 'node:test';
import assert from 'node:assert/strict';
process.env.FIRESTORE_EMULATOR_HOST='127.0.0.1:9999';
const {fixture,command}=await import('./campaign-memory-fixtures.mjs');
const {createCampaignReceipt}=await import('../workers/field-api/src/campaign-receipt.mjs');
const {campaignSources}=await import('../workers/field-api/src/campaign-staging-store.mjs');
const {campaignAuthority}=await import('../workers/field-api/src/campaign-service.mjs');
test('Reçu historique sans acteur, refus sans réparation implicite',async()=>{
 const f=fixture();assert.equal((await f.receive(command)).ok,true);
 delete f.data.get('fieldPurchaseReceipts/ACHAT-1').actorUid;
 const before=f.snapshot();assert.equal((await f.receive(command)).reason,'receipt_conflict');
 assert.deepEqual(f.snapshot(),before);assert.equal(f.commits(),1);
});
test('Contrôleur devenu opérateur entre deux lectures',async()=>{
 const f=fixture();f.hook=async()=>{f.data.get('fieldReceivingEvidence/PREUVE-1').verifiedBy=command.actorUid};
 assert.equal((await f.receive(command)).reason,'proof_unverified');assert.equal(f.commits(),0);
});
test('Tabaski, pièce privée fictive lue avec le fournisseur V42, rejeu unique',async()=>{
 const f=fixture(),projectId='TABASKI-TEST';
 for(const [k,x] of f.data)if(k.startsWith('field'))x.projectId=projectId;
 const {readOriginal}=campaignSources({originals:{get:async key=>{
 assert.equal(key,'campaigns/TABASKI-TEST/receiving/PREUVE-1/1');
 return {key,size:f.bytes().length,arrayBuffer:async()=>f.bytes().buffer}
 }}});
 const receive=createCampaignReceipt({...f.deps,readOriginal}),req={...command,projectId,actorUid:'AGENT-T'};
 for(const replayed of [false,true])assert.deepEqual(await receive(req),{ok:true,lotId:'LOT-1',units:12,replayed});
 assert.equal(f.commits(),1);
});
test('Fin de mandat exclusive et programme disjoint',async()=>{
 const f=fixture(),grant={...command,active:true,programId:'P',startsAt:10,endsAt:20,actions:['receive']};
 let now=10;
 const service=campaignAuthority({...f.deps,clock:()=>now,readMandate:async()=>grant});
 const input={...command,read:async p=>p.startsWith('staffAccess/')?{active:true}:{programId:'P'}};
 assert.equal(await service.authorizeReceipt(input),true);now=20;
 assert.equal(await service.authorizeReceipt(input),false);now=12;grant.programId='Q';
 assert.equal(await service.authorizeReceipt(input),false);
});
