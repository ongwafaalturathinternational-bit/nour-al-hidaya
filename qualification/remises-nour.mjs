// Registre autonome de recette, sans route publique, sans accès aux brouillons.
// Groupes, mandats et leçons de test sont alimentés par le banc, jamais par le client.
import {DatabaseSync} from 'node:sqlite';
import {randomUUID,createHash} from 'node:crypto';
export function ouvrir(path,verifier){
 const db=new DatabaseSync(path);
 db.exec(`PRAGMA synchronous=FULL; PRAGMA busy_timeout=2000;
 CREATE TABLE IF NOT EXISTS acces(uid TEXT,groupe TEXT,role TEXT,debut INTEGER,fin INTEGER,actif INTEGER,PRIMARY KEY(uid,groupe));
 CREATE TABLE IF NOT EXISTS inscriptions(id TEXT PRIMARY KEY,groupe TEXT,eleve TEXT,actif INTEGER,UNIQUE(groupe,eleve));
 CREATE TABLE IF NOT EXISTS lecons(id TEXT PRIMARY KEY,visa INTEGER);
 CREATE TABLE IF NOT EXISTS devoirs(id TEXT PRIMARY KEY,groupe TEXT,formateur TEXT,eleve TEXT,lecon TEXT,consigne TEXT,etat INTEGER,texte TEXT,retour TEXT,note INTEGER);
 CREATE TABLE IF NOT EXISTS actions(cle TEXT PRIMARY KEY,acteur TEXT,empreinte TEXT,devoir TEXT,etape INTEGER,date INTEGER,UNIQUE(devoir,etape));`);
 const get=(sql,...args)=>db.prepare(sql).get(...args);
 const run=(sql,...args)=>db.prepare(sql).run(...args);
 const check=ok=>{if(!ok)throw Error("Accès ou transition refusée")};
 const text=(s,n)=>typeof s==="string"&&s.trim().length>0&&s.length<=n;
 async function action(session,command,scope){
  const c=structuredClone(command),identity=await verifier(session),now=Date.now();
  check(identity?.verified===true&&identity.attested===true&&identity.testOnly===true&&Number.isSafeInteger(identity.until)&&identity.until>now);
  const u=identity.uid;
  db.exec('BEGIN IMMEDIATE');
  try{
   const assigned=c.op==="attribuer";
   if(scope){
    const teacher=scope.role==="formateur";
    check(teacher||scope.role==="apprenant");
    const target=teacher&&get("SELECT * FROM inscriptions WHERE id=? AND groupe=? AND actif=1",scope.enrollment,scope.group);
    if(teacher)check(target&&["1","2","7"].includes(scope.lesson)&&
      get("SELECT visa FROM lecons WHERE id=?",scope.lesson)?.visa===1);
    const authorized=(uid,group,role)=>!!get("SELECT 1 FROM acces WHERE uid=? AND groupe=? AND role=? AND actif=1 AND debut<=? AND fin>?",uid,group,role,now,now);
    if(teacher)check(authorized(u,scope.group,"formateur")&&authorized(target.eleve,scope.group,"apprenant")&&target.eleve!==u);
    if(c.op==="liste"){
     const items=db.prepare(`SELECT d.* FROM devoirs d
      JOIN inscriptions i ON i.groupe=d.groupe AND i.eleve=d.eleve AND i.actif=1
      JOIN lecons l ON l.id=d.lecon AND l.visa=1
      JOIN acces a ON a.uid=d.eleve AND a.groupe=d.groupe AND a.role='apprenant'
      WHERE a.actif=1 AND a.debut<=? AND a.fin>? AND d.lecon IN ('1','2','7') AND ${teacher?"d.formateur=? AND i.id=? AND d.lecon=?":"d.eleve=?"}
      ORDER BY d.rowid DESC`).all(now,now,u,...(teacher?[target.id,scope.lesson]:[])).map(d=>{
       const item={id:d.id,lecon:d.lecon,consigne:d.consigne,etat:!teacher&&d.etat===2?1:d.etat,actions:[]};
       if(d.etat>=1)item.texte=d.texte;
       if(d.etat===3||teacher&&d.etat===2)Object.assign(item,{retour:d.retour,note:d.note});
       if(!teacher&&!d.etat)item.actions.push("remettre");
       if(teacher&&d.etat===1)item.actions.push("corriger");
       if(teacher&&d.etat===2)item.actions.push("publier");
       return item;
     });
     db.exec("COMMIT");return {items,actions:teacher?["attribuer"]:[]};
    }
    if(assigned){
     check(teacher&&c.eleve===target.id&&c.groupe===target.groupe&&c.lecon===scope.lesson);
     c.eleve=target.eleve;
    }else{
     check(teacher?["corriger","publier"].includes(c.op):c.op==="remettre");
     const row=get("SELECT * FROM devoirs WHERE id=?",c.id);
     check(row&&["1","2","7"].includes(row.lecon)&&get("SELECT 1 FROM inscriptions WHERE groupe=? AND eleve=? AND actif=1",row.groupe,row.eleve));
     check(teacher?row.formateur===u&&row.lecon===scope.lesson&&row.eleve===target.eleve&&row.groupe===target.groupe:row.eleve===u);
    }
   }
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
 function transport(session){
  return {
   list:context=>action(session,{op:"liste"},structuredClone(context||{})),
   async send(context,command){
    const request=structuredClone(command);
    check(["attribuer","remettre","corriger","publier"].includes(request?.op));
    const receipt=await action(session,request,structuredClone(context||{}));
    return {...receipt,cle:request.cle};
   }
  };
 }
 return {action,transport,close:()=>db.close()};
}
