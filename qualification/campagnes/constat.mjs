// Lecture locale de preuves anonymisées. Aucun lancement, accès réseau ou effacement.
import {reserves} from './prevol.mjs';
import {readFileSync,lstatSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
export function constater(d,read,now=Date.now()){
 const check=(test,label)=>{if(!test)throw Error(label)};
 check(!reserves(d).length,"prévol");
 const used=new Set();
 function piece(name,hash){
  const data=read(name);
  check(data.length>0&&createHash('sha256').update(data).digest('hex')===hash&&!used.has(hash),name);
  used.add(hash);
  return data;
 }
 for(const key of ['gratuité','paquet','mandat'])piece(key,d.preuves[key]);
 const scope=JSON.parse(piece('isolement',d.preuves.isolement));
 check(scope.scenario===d.scenario&&scope.paquet===d.preuves.paquet&&scope.stockageDedie===true&&scope.donneesFictives===true&&scope.accesProduction===false&&scope.sortiesBloquees===true&&scope.secretsReels===false,'isolement');
 const pv=JSON.parse(piece('pvPurgeFictive',d.preuves.pvPurgeFictive));
 check(pv.temoin===d.temoin&&pv.isolement===d.preuves.isolement&&pv.scenario===d.scenario&&/^[a-f0-9]{64}$/.test(pv.trace),'liaison du constat');
 const time=t=>{
  const n=Date.parse(t);
  check(typeof t==='string'&&Number.isFinite(n)&&new Date(n).toISOString()===t&&n<=now,'horodatage UTC');
  return n;
 };
 const start=time(pv.creation);
 const result=[];
 for(const name of ['application','hebergeur','ci','sauvegardes']){
  const h=d.retentionHeures[name];
  const obs=JSON.parse(piece(name,pv.observations[name]));
  check(obs.canal===name&&obs.trace===pv.trace&&obs.isolement===pv.isolement&&obs.restaurationPossible===false&&obs.apres===0,name);
  const first=time(obs.debut),end=time(obs.fin);
  check(first>=start&&end>first&&end-start<=168*3600000,name);
  if(h===0)check(obs.collecte===false&&obs.avant===0,name);
  else check(obs.collecte===true&&Number.isSafeInteger(obs.avant)&&obs.avant>0&&end-start<=h*3600000,name);
  result.push({canal:name,mesure:h?'absence après collecte':'collecte désactivée',secondes:Math.ceil((end-start)/1000)});
 }
 return {scenario:d.scenario,empreintePV:d.preuves.pvPurgeFictive,observations:result,decision:"Contrôle documentaire uniquement. Constat indépendant requis."};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
  const root=resolve(process.argv[2]);
  function read(name){
   const path=join(root,name),stat=lstatSync(path);
   if(!stat.isFile()||stat.size>64*1024*1024)throw Error();
   return readFileSync(path);
  }
  console.log(JSON.stringify(constater(JSON.parse(read('dossier.json')),read),null,2));
 }catch{console.error("Bloqué. Vérifier les pièces, leurs empreintes, le périmètre et les délais. Aucun essai lancé.");process.exitCode=1}
}
