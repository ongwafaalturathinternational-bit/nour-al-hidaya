// Vérification hors ligne avant toute signature, avec le paquet Web du même commit.
import {execFileSync} from "node:child_process";
import {readFileSync,readdirSync,statSync} from "node:fs";
import {join,resolve} from "node:path";
import {pathToFileURL} from "node:url";
import {createHash} from "node:crypto";

export function verifyPilotAssets(apk,web,revision){
  if(!/^[a-f0-9]{40}$/.test(revision))throw Error("Révision invalide");
  const file=resolve(apk);
  const unzip=(...args)=>execFileSync("unzip",args,{maxBuffer:16*1024*1024});
  const entries=unzip("-Z1",file).toString().trim().split(/\r?\n/);
  const prefix="assets/public/";
  const names=entries.filter(n=>n.startsWith(prefix)&&!n.endsWith("/")).map(n=>n.slice(prefix.length));
  if(new Set(names).size!==names.length)throw Error("Ressource Android en double");
  const expected=readdirSync(web,{recursive:true}).filter(n=>statSync(join(web,n)).isFile());
  for(const required of ["index.html","firebase-init.js","sw.js","lib/espace.js","lib/wat-appcheck-web.mjs","nour-al-hidaya.html"]){
    if(!expected.includes(required))throw Error("Paquet Web incomplet : "+required);
  }
  const index=readFileSync(join(web,"index.html"),"utf8");
  if(!index.includes('data-wat-staging-revision="'+revision+'"')||
     !readFileSync(join(web,"firebase-init.js"),"utf8").startsWith('window.WAT_FIREBASE_ENV = "staging";'))
    throw Error("Révision ou environnement différent");
  for(const path of expected){
    const name=path.replaceAll("\\","/");
    if(!/^[A-Za-z0-9._/-]+$/.test(name)||!names.includes(name)||
       !readFileSync(join(web,path)).equals(unzip("-p",file,prefix+name)))throw Error("Ressource divergente : "+name);
  }
  const extras=names.filter(n=>!expected.map(p=>p.replaceAll("\\","/")).includes(n));
  if(extras.some(n=>!["cordova.js","cordova_plugins.js"].includes(n)||unzip("-p",file,prefix+n).length!==0))throw Error("Fichier Web supplémentaire à examiner");
  return {revision,files:expected.length,extras,apkSha256:createHash("sha256").update(readFileSync(file)).digest("hex")};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  console.log(JSON.stringify(verifyPilotAssets(...process.argv.slice(2))));
}
