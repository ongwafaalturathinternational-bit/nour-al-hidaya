// Contrôle documentaire local, sans requête réseau ni capacité de lancement.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
export function reserves(d){
 const errors=[];
 if(d?.scenario!=='C8-TX-01'||d?.fictif!==true||d?.montantReel!==0||d?.coutFCFA!==0||d?.production!==false)errors.push('périmètre');
 const roles=[d?.operateur,d?.valideur,d?.temoin];
 if(!roles.every(x=>typeof x==='string'&&/^R-[0-9]{3}$/.test(x))||new Set(roles).size!==3)errors.push('indépendance');
 for(const k of ['isolement','gratuité','mandat','paquet','pvPurgeFictive']){
  if(typeof d?.preuves?.[k]!=='string'||!/^[a-f0-9]{64}$/.test(d?.preuves?.[k]??'')||/^0+$/.test(d.preuves[k]))errors.push(k);
 }
 for(const k of ['application','hebergeur','ci','sauvegardes']){
  const h=d?.retentionHeures?.[k];
  if(!Number.isInteger(h)||h<0||h>168)errors.push(k);
 }
 return errors;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const errors=reserves(JSON.parse(readFileSync(process.argv[2],'utf8')));
 console.log(errors.length?'Bloqué · '+errors.join(', '):'Forme recevable. Contrôle indépendant des preuves obligatoire. Aucune autorisation délivrée.');
 if(errors.length)process.exitCode=1;
}
