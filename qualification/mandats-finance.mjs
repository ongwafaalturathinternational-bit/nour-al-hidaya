// Lecture seulement. Les habilitations viennent de staffAccess. La table mandates
// du registre reste obligatoire et est relue sous verrou avant chaque opération.
import {DatabaseSync} from 'node:sqlite';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {liaison,stagingProviders} from './liaison-finance.mjs';

export function lecteur(db,firestore,recette){
 const ids=new Set(recette);
 if(!Array.isArray(recette)||!ids.size||[...ids].some(x=>typeof x!=="string"||!/^[a-zA-Z0-9_-]{1,128}$/.test(x)))throw Error("recette");
 const query=db.prepare("SELECT role,start,stop FROM mandates WHERE actor=? AND scope=? AND active=1 AND start<=? AND stop>?");
 return async(uid,key)=>{
  const deny=()=>{throw Error("mandat refusé")};
  if(!ids.has(uid)||typeof key!=="string"||!key.trim())deny();
  const doc=await firestore.getDocument("staffAccess",uid);
  const fields=doc?.fields,values=fields?.scopes?.arrayValue?.values;
  if(doc?.name!=="projects/wat-connect-staging/databases/(default)/documents/staffAccess/"+uid||
     fields?.active?.booleanValue!==true||fields?.testOnly?.booleanValue!==true||
     (fields.uid!==undefined&&fields.uid?.stringValue!==uid)||!Array.isArray(values))deny();
  const scopes=values.map(x=>x?.stringValue);
  if(scopes.some(s=>typeof s!=="string"||!s.length))deny();
  const now=Date.now(),grant=query.get(uid,key,now,now);
  if(!grant||!Number.isSafeInteger(grant.start)||!Number.isSafeInteger(grant.stop))deny();
  const need={prepare:"finance.manage",validate:"finance.validate",control:"finance.control.read"};
  if(!Object.hasOwn(need,grant.role)||!scopes.includes(need[grant.role]))deny();
  return Object.freeze({uid,scope:key,role:grant.role,active:true,testOnly:true,start:grant.start,stop:grant.stop,
   scopes:Object.freeze([need[grant.role],...(grant.role==="control"&&scopes.includes("finance.control.observe")?["finance.control.observe"]:[])])});
 };
}

// Hors routage. Exige un registre existant et une liste de recette fournie par l’hôte.
export async function connecterRecette(source,path,config,recette){
 if(config?.environment!=="staging"||config.firebaseProjectId!=="wat-connect-staging")throw Error("staging");
 const {createFirestoreRestClient}=await import(pathToFileURL(resolve(source,"workers/learning-api/src/firestore-rest.js")));
 const db=new DatabaseSync(path,{readOnly:true});
 try{
  const providers=await stagingProviders(source,config,lecteur(db,createFirestoreRestClient(config),recette));
  const register=liaison(path,providers);
  return {...register,close(){try{register.close()}finally{db.close()}}};
 }catch(e){db.close();throw e}
}
