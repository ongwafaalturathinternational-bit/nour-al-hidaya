// Poste de signature local exclusivement. Le terminal d'apksigner gère la saisie.
import {execFileSync} from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import {compatible} from "./android-pilot.mjs";
import {createHash} from "node:crypto";
const [source,store,out,previous]=process.argv.slice(2);
if(process.env.CI||!source||!store||!out||!previous||fs.existsSync(out)||fs.existsSync(out+".json"))throw Error("Poste local, chemins distincts et preuve précédente ou FIRST requis");
const key=fs.realpathSync(store);
const repo=fs.realpathSync(process.cwd());
if(!path.relative(repo,key).startsWith(".."+path.sep))throw Error("Coffre hors du dépôt requis");
const inspect=file=>{
  const info=execFileSync("aapt",["dump","badging",file],{encoding:"utf8"});
  const applicationId=info.match(/^package: name='([^']+)'/m)?.[1];
  const versionCode=Number(info.match(/versionCode='(\d+)'/)?.[1]);
  if(applicationId!=="org.wafaalturath.watconnect.staging.pilote"||!Number.isSafeInteger(versionCode)||versionCode<1||/^application-debuggable/m.test(info))throw Error("Paquet pilote non conforme");
  return {applicationId,versionCode};
};
inspect(source);
const temp=fs.mkdtempSync(path.join(path.dirname(path.resolve(out)),"wat-candidate-"));
const apk=path.join(temp,"candidate.apk");
try{
  execFileSync("apksigner",["sign","--ks",key,"--ks-key-alias","wat-pilot","--out",apk,source],{stdio:"inherit"});
  const proof=execFileSync("apksigner",["verify","--print-certs",apk],{encoding:"utf8"});
  const matches=[...proof.matchAll(/^Signer #\d+ certificate SHA-256 digest: ([a-f0-9]{64})$/gm)];
  if(matches.length!==1)throw Error("Signature ambiguë");
  const next={...inspect(apk),cert:matches[0][1],sha256:createHash("sha256").update(fs.readFileSync(apk)).digest("hex")};
  if(previous!=="FIRST"&&!compatible(JSON.parse(fs.readFileSync(previous,"utf8")),next))throw Error("Remplacement incompatible");
  fs.copyFileSync(apk,out,fs.constants.COPYFILE_EXCL);
  fs.writeFileSync(out+".json",JSON.stringify(next,null,2),{flag:"wx"});
}finally{fs.rmSync(temp,{recursive:true,force:true})}
