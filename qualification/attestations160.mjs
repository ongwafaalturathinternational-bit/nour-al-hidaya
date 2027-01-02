// Prévol privé en lecture seule. Aucune route, aucun accès aux écritures ou pièces.
// L’hôte de confiance injecte les titres en mémoire et la décision de chaque titulaire.
import {DatabaseSync} from "node:sqlite";
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
import {sourcePrivee} from "./depositaire159.mjs";
import {bornerSession} from "./conservation158.mjs";
import {lecteur} from "./mandats-finance.mjs";
import {stagingProviders} from "./liaison-finance.mjs";
const deny=()=>{throw Error("qualification_non_confirmee")};
const roles={prepare:"finance.manage",validate:"finance.validate",control:"finance.control.read"};
export async function confronter(sessions,providers){
 const limits=[],initial=[];
 try{
  if(sessions.length!==3||new Set(sessions.map(h=>h.uid)).size!==3||
   new Set(sessions.map(h=>h.key)).size!==1||new Set(sessions.map(h=>h.role)).size!==3)deny();
  for(const h of sessions){
   if(!Object.hasOwn(roles,h.role)||!h.current()||!h.key||Date.now()>=h.until)deny();
   const t=await h.credentials();
   if(await providers.attest(t.application)!==true)deny();
   const id=await providers.identity(t.identity);
   if(id.uid!==h.uid||id.emailVerified!==true||!Number.isSafeInteger(id.claims.auth_time)||
     !Number.isSafeInteger(id.claims.exp)||id.claims.auth_time>Date.now()/1000)deny();
   const account=await providers.account(h.uid);
   if(account.uid!==h.uid||account.disabled!==false||account.emailVerified!==true||
     !Number.isSafeInteger(account.validSince)||account.validSince<0||account.validSince>id.claims.auth_time)deny();
   const grant=await providers.readStaff(h.uid,h.key);
   if(grant.uid!==h.uid||grant.scope!==h.key||grant.role!==h.role||grant.active!==true||grant.testOnly!==true||
     !grant.scopes.includes(roles[h.role])||h.role==="control"&&!grant.scopes.includes("finance.control.observe")||
     !Number.isSafeInteger(grant.start)||!Number.isSafeInteger(grant.stop)||grant.start>Date.now())deny();
   if(!Number.isSafeInteger(h.until))deny();
   initial.push(JSON.stringify(grant));
   limits.push(Math.min(h.until,id.claims.exp*1000,grant.stop));
  }
  // Les trois consultations sont asynchrones. Refuser un registre modifié en cours de lecture.
  for(const [i,h] of sessions.entries()){
   if(h.current()!==true||Date.now()>=Math.min(...limits)||
      JSON.stringify(await providers.readStaff(h.uid,h.key))!==initial[i])deny();
  }
  if(sessions.some(h=>h.current()!==true)||Date.now()>=Math.min(...limits))deny();
  return {roles:Object.keys(roles),instant:Date.now(),autorisation:false};
 }catch{deny()}
}
export async function prevol(root,path,config,hosts){
 if(config.environment!=="staging"||config.firebaseProjectId!=="wat-connect-staging"||hosts.length!==3)deny();
 const sessions=hosts.map(({host,source})=>bornerSession({...host,retention:sourcePrivee(source,"finance")}));
 const db=new DatabaseSync(path,{readOnly:true});
 try{
  const {createFirestoreRestClient}=await import(pathToFileURL(resolve(root,"workers/learning-api/src/firestore-rest.js")));
  const reader=lecteur(db,createFirestoreRestClient(config),sessions.map(s=>s.uid));
  return await confronter(sessions,await stagingProviders(root,config,reader));
 }catch{deny()}finally{db.close()}
}
