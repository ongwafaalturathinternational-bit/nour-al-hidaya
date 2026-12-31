import fs from "node:fs";
import {pathToFileURL} from "node:url";
export function setVersion(source,version){
  if(!/^[1-9]\d{0,8}$/.test(version)||typeof version!=="string")throw Error("Version invalide");
  const line=/^(\s*versionCode\s*(?:=\s*)?)\d+\s*$/gm;
  if(source.match(line)?.length!==1)throw Error("versionCode Gradle ambigu");
  return source.replace(line,(_,prefix)=>prefix+version);
}
export function compatible(previous,next){
  return previous.applicationId==="org.wafaalturath.watconnect.staging.pilote" &&
    next.applicationId===previous.applicationId && /^[a-f0-9]{64}$/.test(previous.cert) &&
    next.cert===previous.cert && Number.isSafeInteger(previous.versionCode) &&
    Number.isSafeInteger(next.versionCode) && next.versionCode>previous.versionCode;
}
export function pilotVersion(n){
 if(!/^[1-9]\d{0,7}$/.test(n))throw Error("Numéro de construction invalide");
 return String(1000000+Number(n));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [, ,action,n]=process.argv;
 if(action==="version"){
   const path="android/app/build.gradle";
   fs.writeFileSync(path,setVersion(fs.readFileSync(path,"utf8"),pilotVersion(n)));
 }else if(action==="pilot"){
   if(fs.existsSync("android")||!fs.readFileSync("web-dist/firebase-init.js","utf8").startsWith('window.WAT_FIREBASE_ENV = "staging";'))
     throw Error("Utiliser une copie de construction vierge avec paquet staging");
   const file="capacitor.config.json",config=JSON.parse(fs.readFileSync(file,"utf8"));
   if(config.appId!=="org.wafaalturath.watconnect")throw Error("Base inattendue");
   config.appId+=".staging.pilote";config.appName+=" Pilote";
   fs.writeFileSync(file,JSON.stringify(config,null,2));
 }else throw Error("Action inconnue");
}
