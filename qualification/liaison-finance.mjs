// Fabrique non montée. Aucun écouteur HTTP. Le stockage reste limité aux profils fictifs.
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {openRegister} from './registre121.mjs';
export async function stagingProviders(source,config,readStaff){
 if(config.environment!=="staging"||config.firebaseProjectId!=="wat-connect-staging"||typeof readStaff!=="function")throw Error("staging");
 const load=name=>import(pathToFileURL(resolve(source,'workers/learning-api/src',name)));
 const {verifyLearningAppCheck,readLearningAppIds}=await load('app-check.js');
 const {verifyFirebaseIdToken,lookupFirebaseAuthUser}=await load('google-auth.js');
 const ids=readLearningAppIds(config.appIds);
 if(!ids.length)throw Error("app");
 return {
  attest:proof=>verifyLearningAppCheck(proof,ids),
  identity:proof=>verifyFirebaseIdToken(proof,"wat-connect-staging"),
  account:uid=>lookupFirebaseAuthUser(uid,config),
  readStaff
 };
}
export function liaison(path,providers){
 const rights={prepare:["finance.manage"],validate:["finance.validate"],control:["finance.control.read"]};
 async function verify(session,key,role,writing){
  const deny=()=>{throw Error("denied")};
  try{
   if(!Object.hasOwn(rights,role)||!session||!await providers.attest(session.application))deny();
   const id=await providers.identity(session.identity);
   if(!id?.uid||id.emailVerified!==true||!Number.isSafeInteger(id.claims?.auth_time)||!Number.isSafeInteger(id.claims?.exp))deny();
   const [account,staff]=await Promise.all([providers.account(id.uid),providers.readStaff(id.uid,key)]);
   if(account?.uid!==id.uid||account.disabled!==false||account.emailVerified!==true||
      !Number.isSafeInteger(account.validSince)||id.claims.auth_time<account.validSince||
      staff?.uid!==id.uid||staff.active!==true||staff.testOnly!==true||staff.scope!==key||
      !Number.isSafeInteger(staff.start)||staff.start>Date.now()||!Number.isSafeInteger(staff.stop)||
      !Array.isArray(staff.scopes)||!rights[role].every(r=>staff.scopes.includes(r))||
      role==="control"&&writing&&!staff.scopes.includes("finance.control.observe"))deny();
   return {uid:id.uid,testOnly:true,verified:true,attested:true,until:Math.min(staff.stop,id.claims.exp*1000)};
  }catch{deny()}
 }
 return openRegister(path,verify);
}
