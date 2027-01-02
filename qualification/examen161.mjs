// Entrée réservée au dépositaire. Le fichier exporté ne fournit aucun droit.
import {verifierConstat} from "./constat158.mjs";
export function examiner(root,host,bytes,dossier,files){
 if(!(bytes instanceof Uint8Array)||bytes.length>8192)throw Error("examen");
 const r=JSON.parse(new TextDecoder("utf8",{fatal:true}).decode(bytes));
 if(!r?.dossierHash||r.institutional!==false)throw Error("examen");
 return verifierConstat(root,host,r,dossier,files);
}
