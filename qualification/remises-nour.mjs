// Registre autonome de recette, sans route publique, sans accès aux brouillons.
// Groupes, mandats et leçons de test sont alimentés par le banc, jamais par le client.
import {DatabaseSync} from 'node:sqlite';
import {randomUUID,createHash} from 'node:crypto';
export function ouvrir(path,verifier){
 const db=new DatabaseSync(path);
 db.exec(`PRAGMA synchronous=FULL; PRAGMA busy_timeout=2000;
 CREATE TABLE IF NOT EXISTS acces(uid TEXT,groupe TEXT,role TEXT,debut INTEGER,fin INTEGER,actif INTEGER,PRIMARY KEY(uid,groupe));
 CREATE TABLE IF NOT EXISTS lecons(id TEXT PRIMARY KEY,visa INTEGER);
 CREATE TABLE IF NOT EXISTS devoirs(id TEXT PRIMARY KEY,groupe TEXT,formateur TEXT,eleve TEXT,lecon TEXT,consigne TEXT,etat INTEGER,texte TEXT,retour TEXT,note INTEGER);
 CREATE TABLE IF NOT EXISTS actions(cle TEXT PRIMARY KEY,acteur TEXT,empreinte TEXT,devoir TEXT,etape INTEGER,date INTEGER,UNIQUE(devoir,etape));`);
 const get=(sql,...args)=>db.prepare(sql).get(...args);
 const run=(sql,...args)=>db.prepare(sql).run(...args);
 const check=ok=>{if(!ok)throw Error("Accès ou transition refusée")};
 const text=(s,n)=>typeof s==="string"&&s.trim().length>0&&s.length<=n;
 async function action(session,command){
  const c=structuredClone(command),identity=await verifier(session),now=Date.now();
  check(identity?.verified===true&&identity.attested===true&&identity.testOnly===true&&Number.isSafeInteger(identity.until)&&identity.until>now);
  const u=identity.uid;
  db.exec('BEGIN IMMEDIATE');
  try{
   const assigned=c.op==="attribuer";
   const d=assigned?{groupe:c.groupe,eleve:c.eleve,lecon:c.lecon,formateur:u}:get("SELECT * FROM devoirs WHERE id=?",c.id);
   check(d&&[d.groupe,d.eleve,d.lecon,d.formateur].every(k=>text(k,100))&&d.formateur!==d.eleve);
   const role=uid=>get("SELECT role FROM acces WHERE uid=? AND groupe=? AND actif=1 AND debut<=? AND fin>?",uid,d.groupe,now,now)?.role;
   check(get("SELECT visa FROM lecons WHERE id=?",d.lecon)?.visa===1&&role(d.eleve)==="apprenant");
   const student=u===d.eleve;
   check(student||u===d.formateur&&role(u)==="formateur");
   let result;
   if(c.op==="lire"){
    result={id:d.id,lecon:d.lecon,consigne:d.consigne,etat:student&&d.etat===2?1:d.etat,texte:d.texte};
    if(!student||d.etat===3)Object.assign(result,{retour:d.retour,note:d.note});
   }else{
    const step=["attribuer","remettre","corriger","publier"].indexOf(c.op);
    check(step>=0&&student===(step===1)&&text(c.cle,100));
    const fields=[["groupe","eleve","lecon","consigne"],["id","texte","accord"],["id","retour","note"],["id"]][step];
    check(Object.keys(c).every(k=>["op","cle",...fields].includes(k)));
    const hash=createHash("sha256").update(JSON.stringify([c.op,...fields.map(k=>c[k])])).digest("hex");
    const old=get("SELECT * FROM actions WHERE cle=?",c.cle);
    if(old){
     check(old.acteur===u&&old.empreinte===hash);
     result={id:old.devoir,etape:old.etape};
    }else{
     const id=assigned?randomUUID():d.id;
     check(assigned||d.etat===step-1);
     if(assigned){
      check(text(c.consigne,1000));
      run("INSERT INTO devoirs(id,groupe,formateur,eleve,lecon,consigne,etat) VALUES(?,?,?,?,?,?,0)",id,d.groupe,u,d.eleve,d.lecon,c.consigne);
     }else if(step===1){
      check(c.accord===true&&text(c.texte,8000));
      run("UPDATE devoirs SET texte=?,etat=1 WHERE id=?",c.texte,id);
     }else if(step===2){
      check(text(c.retour,2000)&&Number.isInteger(c.note)&&c.note>=0&&c.note<=20);
      run("UPDATE devoirs SET retour=?,note=?,etat=2 WHERE id=?",c.retour,c.note,id);
     }else run("UPDATE devoirs SET etat=3 WHERE id=?",id);
     run("INSERT INTO actions VALUES(?,?,?,?,?,?)",c.cle,u,hash,id,step,now);
     result={id,etape:step};
    }
   }
   db.exec("COMMIT");return result;
  }catch{db.exec("ROLLBACK");throw Error("Accès ou transition refusée")}
 }
 return {action,close:()=>db.close()};
}
