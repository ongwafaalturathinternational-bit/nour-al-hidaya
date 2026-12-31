// Dépositaire sur poste de confiance. Aucun accès réseau, aucune clé privée.
// Arguments : source WAT de référence, ancien APK signé, candidat signé, empreinte publique attendue.
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {lstatSync} from 'node:fs';
export function identity(badging,signature){
 const pkg=badging.match(/^package: name='([^']+)' versionCode='([1-9][0-9]*)'/);
 const signs=[...signature.matchAll(/^Signer #(\d+) certificate SHA-256 digest: ([a-f0-9]{64})\r?$/gmi)];
 if(!pkg||signs.length!==1||signs[0][1]!=="1")throw Error("Identité non établie");
 return {applicationId:pkg[1],versionCode:Number(pkg[2]),cert:signs[0][2].toLowerCase()};
}
function extract(input){
 const file=resolve(input);
 if(!lstatSync(file).isFile())throw Error();
 const run=(cmd,...args)=>execFileSync(cmd,[...args,file],{encoding:"utf8",stdio:["ignore","pipe","pipe"],timeout:60000});
 run("zipalign","-c","4");
 return identity(run("aapt","dump","badging"),run("apksigner","verify","--verbose","--print-certs"));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
  const [root,before,after,pin]=process.argv.slice(2);
  if(!/^[a-f0-9]{64}$/i.test(pin))throw Error();
  const {compatible}=await import(pathToFileURL(resolve(root,"scripts/android-pilot.mjs")));
  const prev=extract(before),next=extract(after);
  if(!compatible(prev,next)||next.cert!==pin.toLowerCase())throw Error();
  console.log("Pilotes compatibles sur identité, certificat, alignement et version",prev.versionCode,next.versionCode);
 }catch{console.error("Mise à jour refusée ou non vérifiable. Conserver le pilote installé.");process.exitCode=1}
}
