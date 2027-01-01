// Assemble les empreintes sans fabriquer les observations, sans accès distant.
import {createHash} from 'node:crypto';
import {readFileSync,lstatSync,mkdirSync,writeFileSync,copyFileSync,constants} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {comparer} from './pieces-externes.mjs';
const channels=['application','hebergeur','ci','sauvegardes'];
const hash=b=>createHash('sha256').update(b).digest('hex');
export function assembler(read){
 const docs=new Map(),required=new Set();
 const take=name=>{required.add(name);return hash(read(name))};
 const save=(k,v)=>{
  const bytes=Buffer.from(JSON.stringify(v,null,2)+'\n');
  docs.set(k,bytes);
  return hash(bytes);
 };
 const parse=k=>JSON.parse(read(k));
 const link=(d,k,v)=>{
  if(Object.hasOwn(d,k)&&d[k]!==v)throw Error('liaison contradictoire');
  d[k]=v;
 };
 const d=parse('dossier.json'),iso=parse('isolement'),pv=parse('pvPurgeFictive');
 d.preuves??={};iso.pieces??={};pv.observations??={};
 for(const k of ['gratuité','mandat','paquet'])link(d.preuves,k,take(k));
 link(iso,'paquet',d.preuves.paquet);
 for(const k of ['cloisonnement','sorties','destinations'])link(iso.pieces,k,take(k));
 link(d.preuves,'isolement',save('isolement',iso));
 link(pv,'isolement',d.preuves.isolement);
 for(const k of channels){
  const obs=parse(k);
  link(obs,'isolement',d.preuves.isolement);
  obs.pieces??={};
  for(const type of ['parametres','recherche','restauration',obs.collecte?'avant':'nonCollecte'])
   link(obs.pieces,type,take(k+'-'+type));
  link(pv.observations,k,save(k,obs));
 }
 link(d.preuves,'pvPurgeFictive',save('pvPurgeFictive',pv));
 save('dossier.json',d);
 comparer(k=>docs.get(k)??read(k));
 return {docs,required};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
  const src=resolve(process.argv[2]),out=resolve(process.argv[3]);
  if(!lstatSync(src).isDirectory())throw Error();
  const read=(dir,k)=>{
   const p=join(dir,k),st=lstatSync(p);
   if(!st.isFile()||!st.size||st.size>67108864)throw Error();
   return readFileSync(p);
  };
  const {docs,required}=assembler(k=>read(src,k));
  mkdirSync(out,{mode:0o700});
  for(const k of required)copyFileSync(join(src,k),join(out,k),constants.COPYFILE_EXCL);
  for(const [k,v] of docs)writeFileSync(join(out,k),v,{flag:'wx',mode:0o600});
  comparer(k=>read(out,k));
  console.log('Dossier assemblé. Examen indépendant requis. Aucune autorisation.');
 }catch{process.exitCode=1;console.error('Assemblage suspendu. Pièces ou liaisons à vérifier. Ne pas signer le dossier de sortie.')}
}
