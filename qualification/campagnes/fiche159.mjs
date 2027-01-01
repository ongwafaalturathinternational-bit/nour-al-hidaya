// Produit une feuille de rapprochement non signée pour le témoin déjà désigné.
// Aucune écriture sur le support des preuves, aucun appel distant.
import {lstatSync,readFileSync} from "node:fs";
import {join,resolve} from "node:path";
import {pathToFileURL} from "node:url";
import {createHash} from "node:crypto";
import {comparer} from "./pieces-externes.mjs";
export function feuille(read){
 const report=comparer(read);
 if(report.liens.length!==19||report.observations.length!==4)throw Error("incomplet");
 const refs=report.liens.map(({file,hash})=>file+" "+hash).sort();
 const hash=createHash("sha256").update([report.empreintePV,...refs].join("\n")+"\n").digest("hex");
 const lines=["# C8-TX-01 · feuille de constat non signée","",
  "Aucun essai ni visa. Vérifier les originaux sur le support privé. Conserver les réserves du témoin.",
  "","Empreinte du PV "+report.empreintePV,"Empreinte de la liste et du PV "+hash,"",
  "## Vérifications indépendantes","","- [ ] Cloisonnement, sorties bloquées et destinations vérifiés sur l’hôte.",
  "- [ ] Même trace fictive et même période dans les quatre canaux.",
  "- [ ] Durées configurées et observées dans le délai autorisé, au plus sept jours.",
  "- [ ] Recherche et restauration examinées séparément sur chaque canal.",""];
 for(const o of report.observations){
  lines.push("### "+o.canal,"",o.mesure+" · "+o.secondes+" s selon le dossier.",
   "","Source consultée, heure UTC, limites du relevé et conclusion du témoin à compléter.","");
 }
 lines.push("## Liste des pièces","",...refs.map(r=>"- [ ] "+r),"",
  "## Réserves et constat du témoin","","À remplir et à signer séparément sous garde privée. Une absence de fichier ne démontre aucune purge.","");
 return lines.join("\n");
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
  const dir=resolve(process.argv[2]);
  if(!lstatSync(dir).isDirectory())throw Error();
  const text=feuille(name=>{
   const f=join(dir,name),stat=lstatSync(f);
   if(!stat.isFile()||!stat.size||stat.size>67108864)throw Error();
   return readFileSync(f);
  });
  process.stdout.write(text);
 }catch{process.exitCode=1;console.error("Pièces incomplètes ou discordantes. Aucun constat produit.")}
}
