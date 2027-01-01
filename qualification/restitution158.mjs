// Réponse retenue jusqu’au second contrôle. Aucune répétition de commande.
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
const load=(root,name)=>import(pathToFileURL(resolve(root,"workers/learning-api/src",name+".js")));
export async function restitution(root,{proof,readMandates,namespace,trial}){
 const {homeworkGateway,reply}=await load(root,"homework-gateway");
 if(!trial?.enter||!trial.mutate||!trial.keys||!Number.isSafeInteger(trial.end))throw Error("trial");
 return async request=>{
  try{
   let snapshot,identity;
   const handle=homeworkGateway({proof:{attest:x=>proof.attest(x),account:u=>proof.account(u),
    identity:async t=>{const i=await proof.identity(t);identity=structuredClone(i);return i}},
    readMandates:async uid=>{
     const rows=await readMandates(uid);snapshot=JSON.stringify(rows);return rows;
    },namespace,trial});
   const result=await handle(request);
   if(!result.ok)return result;
   const {uid,claims}=identity;
   const account=await proof.account(uid);
   if(account.uid!==uid||account.disabled!==false||account.emailVerified!==true||
      !Number.isSafeInteger(account.validSince)||account.validSince<0||account.validSince>claims.auth_time||
      await proof.attest(request.headers.get("x-firebase-appcheck"))!==true)return reply({},403);
   const now=await readMandates(uid);
   if(JSON.stringify(now)!==snapshot||Date.now()>=Math.min(trial.end,claims.exp*1000)||
     now.some(g=>!Number.isSafeInteger(g.end)||g.end<=Date.now()))return reply({},403);
   return result;
  }catch{return reply({},403)}
 };
}
export async function preparerRestitution(root,config,namespace,approvedLinks,{links,start,end}){
 const {firebaseProof}=await load(root,"homework-gateway");
 const {readHomeworkMandates}=await load(root,"homework-mandates");
 const {trialWindow}=await load(root,"homework-window");
 const {createFirestoreRestClient}=await load(root,"firestore-rest");
 return restitution(root,{proof:firebaseProof(config),namespace,trial:trialWindow(namespace,links,start,end),
  readMandates:readHomeworkMandates(createFirestoreRestClient(config),approvedLinks)});
}
