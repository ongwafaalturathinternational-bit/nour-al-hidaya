// Empreinte de remise et contrôle du retour. Aucun droit de signer ou de lancer.
import {createHash} from "node:crypto";
import {lstatSync,readFileSync} from "node:fs";
import {join,resolve} from "node:path";
import {pathToFileURL} from "node:url";
import {comparer} from "./pieces-externes.mjs";
const sha=data=>createHash("sha256").update(data).digest("hex");
export function empreinte(read){
 const files=new Map();
 const report=comparer(name=>{
  const b=read(name),h=sha(b);
  if(files.has(name)&&files.get(name)!==h)throw Error("changement");
  files.set(name,h);
  return b;
 });
 if(report.liens.length!==19||files.size!==29)throw Error("dossier");
 const rows=[...files.keys()].sort().map(k=>[k,files.get(k)]);
 for(const [k,h] of rows)if(sha(read(k))!==h)throw Error("changement");
 return sha(JSON.stringify(["C8-TX-01",rows]));
}
export function rapprocher(read,avant,pv,reference){
 if(!pv?.length||sha(pv)!==reference||empreinte(read)!==avant)throw Error("retour");
 return {concordance:true,signatureVerifiee:false,autorisation:false};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 try{
  const [dir,...args]=process.argv.slice(2);
  const load=p=>{
   const st=lstatSync(p);
   if(!st.isFile()||!st.size||st.size>67108864)throw Error();
   return readFileSync(p);
  };
  if(!lstatSync(dir).isDirectory())throw Error();
  const read=name=>load(join(dir,name));
  if(args.length===0)console.log("Empreinte de remise C8-TX-01",empreinte(read));
  else if(args.length===3){
   rapprocher(read,args[0],load(args[1]),args[2]);
   console.log("Empreintes concordantes. Vérifier signature et contenu séparément. Aucune autorisation.");
  }else throw Error();
 }catch{console.error("Remise ou retour non confirmé.");process.exitCode=1}
}
