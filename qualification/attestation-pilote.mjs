// Prévol local sur poste de garde. Ne transmet aucun fichier et ne lit aucune clé privée.
import {readFileSync,lstatSync} from "node:fs";
import {pathToFileURL} from "node:url";
import {identity} from "./continuite-pilote.mjs";
import {execFileSync} from "node:child_process";
const pkg="org.wafaalturath.watconnect.staging.pilote";
export function preflight(apk,google,record){
 const clients=google.client?.filter(c=>c.client_info?.android_client_info?.package_name===pkg);
 const project=google.project_info;
 const id=clients?.[0]?.client_info?.mobilesdk_app_id;
 const pin=record?.sha256;
 return apk.applicationId===pkg&&Number.isSafeInteger(apk.versionCode)&&apk.versionCode>1000000&&
  typeof pin==="string"&&/^[0-9a-f]{64}$/.test(pin)&&apk.cert===pin&&
  project?.project_id==="wat-connect-staging"&&project.project_number==="180737630773"&&
  clients?.length===1&&typeof id==="string"&&/^1:180737630773:android:[a-f0-9]{6,64}$/.test(id)&&
  record.appId===id&&record.packageName===pkg&&record.provider==="playIntegrity";
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
  const [apk,g,r]=process.argv.slice(2);
  for(const file of [apk,g,r])if(!lstatSync(file).isFile())throw Error();
  const json=file=>{if(lstatSync(file).size>1048576)throw Error();return JSON.parse(readFileSync(file,"utf8"))};
  const run=(cmd,...args)=>execFileSync(cmd,[...args,apk],{encoding:"utf8",stdio:["ignore","pipe","pipe"],timeout:60000});
  const candidate=identity(run("aapt","dump","badging"),run("apksigner","verify","--verbose","--print-certs"));
  if(!preflight(candidate,json(g),json(r)))throw Error();
  console.log("Identité locale cohérente. Verdict Play Integrity et attestation native non établis.");
 }catch{process.exitCode=1;console.error("Attestation suspendue. Vérifier le pilote, le certificat et la configuration staging.");}
}
