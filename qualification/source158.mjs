// Adaptateur privé de recette. L’hôte fournit les références autorisées.
// Aucune route, aucun stockage de titres, aucun droit issu du calendrier personnel.
import {calendrierSousMandat} from "./accompagnement157.mjs";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
const requireScope=ok=>{if(!ok)throw Error("refus")};
const safe=s=>typeof s==="string"&&/^[A-Za-z0-9_-]{1,128}$/.test(s);
const load=(root,name)=>import(pathToFileURL(resolve(root,"workers/learning-api/src",name+".js")));
export async function calendrierPrive(root,{proof,db,approvedLink,credentials,current},clock=Date.now){
 const {decodeFields}=await load(root,"learning-resource-resolver");
 async function identity(){
  const {application,identity}=await credentials();
  requireScope(current()===true&&await proof.attest(application)===true);
  const {uid,emailVerified,claims}=await proof.identity(identity);
  requireScope(safe(uid)&&emailVerified===true&&Number.isSafeInteger(claims.exp)&&Number.isSafeInteger(claims.auth_time));
  const a=await proof.account(uid);
  requireScope(a.uid===uid&&a.disabled===false&&a.emailVerified===true&&Number.isSafeInteger(a.validSince)&&
   claims.auth_time>=a.validSince&&claims.auth_time<=clock()/1000&&claims.exp*1000>clock());
  return {uid,expires:claims.exp*1000};
 }
 return async dates=>{
  try{
   const days=structuredClone(dates);
   const {uid,expires}=await identity();
   let bound,limit;
   const result=await db.runRegistrationTransaction(async tx=>{
    const store={getDocument:(c,k)=>tx.getDocument(c,k)};
    const link=structuredClone(await approvedLink(uid,store));
    requireScope(link?.mentor===uid&&link.testOnly===true&&safe(link.consentRef)&&Number.isSafeInteger(link.consentRevision)&&link.consentRevision>0);
    const path="learningConsentProofs",doc=await store.getDocument(path,link.consentRef);
    requireScope(doc?.name==="projects/wat-connect-staging/databases/(default)/documents/"+path+"/"+link.consentRef);
    const p=decodeFields(doc.fields);
    // Une preuve d’admission ne vaut jamais consentement à l’accompagnement.
    requireScope(p.purpose==="calendar"&&p.testOnly===true&&p.status==="verified"&&safe(p.verifiedBy)&&
     ![uid,link.learner].includes(p.verifiedBy)&&p.revision===link.consentRevision&&
     p.assignment===link.assignment&&p.role===link.role&&p.program===link.program&&p.structure===link.structure&&
     typeof p.expiresAt==="string"&&Date.parse(p.expiresAt)===p.end);
    const calendar=await calendrierSousMandat(root,async()=>({store,link,uid,expires,consent:p,verified:true,attested:true,
     current:async()=>current()===true&&(await identity()).uid===uid&&current()===true}),clock);
    bound=JSON.stringify(link);
    limit=Math.min(expires,link.end,p.end);
    return calendar(days);
   });
   // Un retrait pendant la finalisation de la lecture interdit la restitution.
   requireScope(current()===true&&(await identity()).uid===uid&&
    JSON.stringify(await approvedLink(uid))===bound&&clock()<limit&&current()===true);
   return result;
  }catch{throw Error("accompagnement_indisponible")}
 };
}
export async function calendrierRecette(root,config,host){
 requireScope(config.environment==="staging"&&config.firebaseProjectId==="wat-connect-staging");
 const {firebaseProof}=await load(root,"homework-gateway");
 const {createFirestoreRestClient}=await load(root,"firestore-rest");
 return calendrierPrive(root,{...host,proof:firebaseProof(config),db:createFirestoreRestClient(config)});
}
