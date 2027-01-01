// Hors routage. Le service privé reçoit uniquement le périmètre résolu par l'hôte.
import {scopeKey} from "./homework-window.js";
import {verifyFirebaseIdToken,lookupFirebaseAuthUser} from './google-auth.js';
import {readLearningAppIds,verifyLearningAppCheck} from './app-check.js';
const origin="https://wat-connect-staging.ongwafaalturathinternational.workers.dev";
const safe=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(x);
const check=x=>{if(!x)throw Error('denied')};
export const reply=(body,status=200)=>Response.json(body,{status,headers:{'cache-control':'private, no-store'}});
export function firebaseProof(config){
 check(config.environment==='staging'&&config.firebaseProjectId==='wat-connect-staging');
 const apps=readLearningAppIds(config.appIds);check(apps.length);
 return {
  identity:t=>verifyFirebaseIdToken(t,config.firebaseProjectId),
  attest:t=>verifyLearningAppCheck(t,apps),
  account:uid=>lookupFirebaseAuthUser(uid,config)
 };
}
export function homeworkGateway({proof,readMandates,namespace,trial}){
 return async request=>{
  try{
   const url=new URL(request.url);
   if(url.origin!==origin||url.pathname!=='/api/learning/homework/session'||request.method!=='POST'||!namespace)return reply({},404);
   if(trial)await trial.enter();
   check(request.headers.get('origin')===origin&&request.headers.get('content-type')==='application/json');
   const app=request.headers.get('x-firebase-appcheck'),auth=/^Bearer (\S+)$/.exec(request.headers.get('authorization')||'');
   check(app&&auth&&await proof.attest(app)===true);
   const id=await proof.identity(auth[1]);
   check(safe(id.uid)&&id.emailVerified===true&&Number.isSafeInteger(id.claims.auth_time)&&Number.isSafeInteger(id.claims.exp));
   const account=await proof.account(id.uid);
   check(account.uid===id.uid&&account.disabled===false&&account.emailVerified===true&&Number.isSafeInteger(account.validSince)&&account.validSince>=0&&id.claims.auth_time>=account.validSince);
   const reader=request.body?.getReader();check(reader);
   const decoder=new TextDecoder("utf-8",{fatal:true});
   let raw="",size=0;
   for(;;){
    const {value,done}=await reader.read();if(done)break;
    size+=value.byteLength;
    if(size>24576){await reader.cancel();return reply({},413)}
    raw+=decoder.decode(value,{stream:true});
   }
   raw+=decoder.decode();
   const {role,group,enrollment,lesson,command}=JSON.parse(raw);
   const teacher=role==='formateur';check(teacher||role==='apprenant');
   const now=Date.now(),grants=await readMandates(id.uid);
   check(Array.isArray(grants)&&grants.length<=32);
   const usable=grants.filter(g=>g.testOnly===true&&g.active===true&&g.revoked===false&&
    [g.group,g.enrollment,g.teacher,g.learner,g.mandate].every(safe)&&g.teacher!==g.learner&&
    Number.isSafeInteger(g.start)&&Number.isSafeInteger(g.end)&&g.start<=now&&g.end>now&&
    ['1','2','7'].includes(g.lesson)&&g.approved===true&&
    (teacher?g.teacher===id.uid&&g.group===group&&g.enrollment===enrollment&&g.lesson===lesson:g.learner===id.uid));
   check(usable.length&&new Set(usable.map(g=>g.mandate)).size===usable.length);
   if(teacher)check(usable.length===1);
   const selected=command?usable.filter(g=>teacher||g.mandate===command.scope):usable;
   check(!command||selected.length===1);
   if(trial){
    check(selected.every(g=>trial.keys.has(scopeKey(g))));
    if(command)await trial.mutate(size);
   }
   const items=[];
   for(const g of selected){
    const op=command?.op||'liste';
    check(Array.isArray(g.permissions?.[role])&&g.permissions[role].includes(op));
    const until=Math.min(g.end,id.claims.exp*1000,trial?.end??Infinity);check(until>Date.now());
    const target=trial?trial.target(scopeKey(g)):namespace.idFromName(scopeKey(g));
    const res=await namespace.get(target).fetch("https://private.invalid/",{method:"POST",body:JSON.stringify({
      uid:id.uid,until,teacher,grant:g,command
    })});
    if(!res.ok)return reply({},res.status);
    const result=await res.json();
    check(until>Date.now());
    if(command)return reply(result);
    items.push(...result.items);
   }
   return reply({items,actions:teacher&&usable.length===1&&usable[0].permissions[role].includes('attribuer')?['attribuer']:[]});
  }catch{return reply({},403)}
 };
}

// Le lecteur est celui du dépositaire, hors portée du navigateur.
// Le déploiement V137 n’instancie pas cette fabrique.
export function prepareHomework(config,namespace,readMandates,trial){
 check(trial?.enter&&trial.mutate&&trial.keys);
 check(typeof readMandates==="function"&&namespace?.idFromName&&namespace?.get);
 return homeworkGateway({proof:firebaseProof(config),namespace,readMandates,trial});
}
