// Les fichiers restent sur le support du témoin. Les noms sont fixes.
import {createHash} from 'node:crypto';
import {lstatSync,readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {constater} from './constat.mjs';

export function comparer(read){
 const digest=data=>createHash("sha256").update(data).digest("hex");
 const parse=name=>JSON.parse(read(name));
 const d=parse("dossier.json"), report=constater(d,read);
 const seen=new Set([...Object.values(d.preuves),...Object.values(parse("pvPurgeFictive").observations)]);
 const links=[];
 const compare=(file,expected)=>{
  const bytes=read(file),hash=digest(bytes);
  if(!bytes.length||seen.has(hash)||expected!==hash)throw Error("pièce manquante ou réutilisée");
  seen.add(hash);links.push({file,hash});
 };
 const iso=parse("isolement");
 for(const name of ["cloisonnement","sorties","destinations"])compare(name,iso.pieces?.[name]);
 for(const {canal} of report.observations){
  const obs=parse(canal);
  for(const kind of ["parametres","recherche","restauration",obs.collecte?"avant":"nonCollecte"])
   compare(canal+"-"+kind,obs.pieces?.[kind]);
 }
 return {...report,liens:links};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
  const root=resolve(process.argv[2]);
  if(!lstatSync(root).isDirectory())throw Error();
  const result=comparer(name=>{
   const path=join(root,name),stat=lstatSync(path);
   if(!stat.isFile()||stat.size>67108864)throw Error();
   return readFileSync(path);
  });
  console.log(JSON.stringify(result));
 }catch{process.exitCode=1;console.error("Dossier incomplet ou incohérent. Constat suspendu.")}
}
