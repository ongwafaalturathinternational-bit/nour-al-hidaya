// Réseau simulé, véritable stockage Durable Object SQLite local. Identités injectées seulement ici.
import {Miniflare} from 'miniflare';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {homeworkGateway} from '../workers/learning-api/src/homework-gateway.js';
import {homeworkTransport} from '../lib/wat-nour-write-receipt.mjs';
const root="workers/learning-api/src/";
const modules=["homework-object.js","homework-durable-object.js","homework-service.js"].map(name=>({type:"ESModule",path:root+name,contents:readFileSync(root+name,"utf8")}));
const mf=new Miniflare({modules:[{type:"ESModule",path:root+"direct.js",contents:'export {NourHomework} from "./homework-object.js";export default {fetch(){return new Response(null,{status:404})}}'},...modules],compatibilityDate:"2025-09-01",durableObjects:{HOMEWORK:{className:"NourHomework",useSQLite:true}},outboundService:()=>new Response(null,{status:403})});
try{
 const ns=await mf.getDurableObjectNamespace("HOMEWORK");
 const g={group:"G1",enrollment:"I1",learner:"A",teacher:"F",lesson:"1",approved:true,testOnly:true,active:true,revoked:false,mandate:"M1",start:0,end:Date.now()+60000,due:"2099-01-01",permissions:{formateur:["liste","attribuer","corriger","publier"],apprenant:["liste","remettre"]}};
 const other={...g,group:"G2",learner:"B",enrollment:"I2",mandate:"M2"};
 const origin="https://wat-connect-staging.ongwafaalturathinternational.workers.dev";
 const proof={attest:async x=>x==="test",identity:async uid=>({uid,claims:{auth_time:1,exp:4102444800},emailVerified:true}),account:async uid=>({uid,emailVerified:true,disabled:false,validSince:0})};
 const handle=homeworkGateway({proof,readMandates:async()=>[g,other],namespace:ns});
 const client=(uid,att="test")=>homeworkTransport({projectId:"wat-connect-staging",auth:{currentUser:{emailVerified:true,getIdToken:async()=>uid}},webAppCheck:{getToken:async()=>({token:att})}},()=>true,(url,init)=>handle(new Request(origin+url,{...init,headers:{...init.headers,origin}})));
 const t=client("F"),a=client("A"),b=client("B"),ctx={role:"formateur",group:"G1",enrollment:"I1",lesson:"1"},student={role:"apprenant"};
 await assert.rejects(client("F","absent").list(ctx));await assert.rejects(a.list(ctx));
 const receipt=await t.send(ctx,{op:"attribuer",groupe:"G1",eleve:"I1",lecon:"1",cle:"D1",consigne:"Fictif"});
 const command={op:"remettre",id:receipt.id,scope:"M1",accord:true,texte:"Copie",cle:"R1"};
 await assert.rejects(b.send(student,command));await assert.rejects(a.send(student,{...command,accord:false}));
 const one=await a.send(student,command);
 assert.deepEqual(await client("A").send(student,command),one);
 assert.equal((await b.list(student)).items.length,0);
 await t.send(ctx,{op:"corriger",id:"D1",cle:"C1",note:17,retour:"Bien"});
 assert(!JSON.stringify(await a.list(student)).includes("Bien"));
 await t.send(ctx,{op:"publier",id:"D1",cle:"P1"});
 assert.equal((await client("A").list(student)).items[0].note,17);
 g.revoked=true;await assert.rejects(a.list(student));
 console.log("workerd SQLite local · deux groupes, reprise, publication distincte et révocation OK");
}finally{await mf.dispose()}
