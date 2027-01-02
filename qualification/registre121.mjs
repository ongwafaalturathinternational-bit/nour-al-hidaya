// Adaptateur local de recette Node 24. Aucun écouteur, secret ou connecteur distant.
// verify est fourni par l’hôte de confiance. Aucun rôle n’est accepté du navigateur.
import {DatabaseSync} from "node:sqlite";
import {createHash} from "node:crypto";
export function openRegister(path,verify){
 const db=new DatabaseSync(path);
 db.exec(`PRAGMA foreign_keys=ON; PRAGMA synchronous=FULL; PRAGMA busy_timeout=2500;
 CREATE TABLE IF NOT EXISTS mandates(actor TEXT,scope TEXT,role TEXT,start INTEGER,stop INTEGER,active INTEGER,PRIMARY KEY(actor,scope));
 CREATE TABLE IF NOT EXISTS revisions(id TEXT PRIMARY KEY,scope TEXT,seq INTEGER,body BLOB,UNIQUE(scope,seq));
 CREATE TABLE IF NOT EXISTS receipts(id TEXT PRIMARY KEY REFERENCES revisions,base TEXT,hash TEXT);
 CREATE TABLE IF NOT EXISTS observations(id TEXT PRIMARY KEY REFERENCES revisions,code TEXT,proof TEXT);
 CREATE TABLE IF NOT EXISTS annualLinks(observation TEXT REFERENCES observations,revision TEXT REFERENCES revisions,action TEXT,subject TEXT NOT NULL,original TEXT NOT NULL,PRIMARY KEY(observation,revision,action));
 CREATE TABLE IF NOT EXISTS followups(observation TEXT REFERENCES observations,revision TEXT REFERENCES revisions,action TEXT NOT NULL,actor TEXT NOT NULL,stamp INTEGER NOT NULL,proof TEXT NOT NULL,PRIMARY KEY(observation,revision,action));
 CREATE TABLE IF NOT EXISTS events(id TEXT REFERENCES revisions,actor TEXT,action TEXT,stamp INTEGER,PRIMARY KEY(id,action),UNIQUE(id,actor));`);
 const get=(sql,...args)=>db.prepare(sql).get(...args);
 const write=(sql,...args)=>db.prepare(sql).run(...args);
 const require=(ok,msg="denied")=>{if(!ok)throw Error(msg)};
 const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
 const head=key=>get("SELECT id,scope AS key,seq AS number,base,hash FROM revisions JOIN receipts USING(id) WHERE scope=? ORDER BY seq DESC LIMIT 1",key);
 async function execute(session,key,role,work,writing=true){
  const proof=await verify(session,key,role,writing);
  db.exec("BEGIN IMMEDIATE");
  try{
   const now=Date.now();
   require(proof?.attested===true&&proof.testOnly===true&&proof.verified===true&&Number.isSafeInteger(proof.until)&&now<proof.until);
   const actor=proof.uid;
   const grant=get("SELECT role FROM mandates WHERE actor=? AND scope=? AND active=1 AND start<=? AND stop>?",actor,key,now,now);
   require(grant&&grant.role===role&&["prepare","validate","control"].includes(role));
   const result=work(actor,now);
   db.exec("COMMIT");return result;
  }catch(e){db.exec("ROLLBACK");throw e}
 }
 function commit(session,{key,id,base,bytes}){
  require(bytes instanceof Uint8Array&&bytes.length>=49&&bytes.length<=1048576,"format");
  const body=Buffer.from(bytes);
  require(body.subarray(0,5).toString()==="WATB1"&&typeof id==="string"&&/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(id),"format");
  return execute(session,key,"prepare",(actor,now)=>{
   const last=head(key),hash=digest(body);
   if(last?.id===id){
    require(last.base===base&&last.hash===hash&&get("SELECT actor FROM events WHERE id=? AND action='prepare'",id)?.actor===actor,"collision");
    return last;
   }
   require((last?.id||"")===base,"stale");
   write("INSERT INTO revisions VALUES(?,?,?,?)",id,key,(last?.number||0)+1,body);
   write("INSERT INTO receipts VALUES(?,?,?)",id,base,hash);
   write("INSERT INTO events VALUES(?,?,?,?)",id,actor,"prepare",now);
   return head(key);
  });
 }
 function read(session,key,role){
  return execute(session,key,role,actor=>{
   const row=head(key);require(row,"empty");
   if(role==="prepare"){
    require(get("SELECT actor FROM events WHERE id=? AND action='prepare'",row.id).actor===actor);
    row.bytes=get("SELECT body FROM revisions WHERE id=?",row.id).body;
    require(digest(row.bytes)===row.hash,"integrity");
   }
   row.events=db.prepare("SELECT action,stamp FROM events WHERE id=? ORDER BY rowid").all(row.id);
   row.observation=get("SELECT code,proof FROM observations WHERE id=?",row.id);
   return row;
  },false);
 }
 // Les références déclarées ne valent pas authentification des documents.
 const linkAt=(obs,id,action)=>get("SELECT subject,original FROM annualLinks WHERE observation=? AND revision=? AND action=?",obs,id,action);
 function linkStep(obs,id,action,hash,link,replay){
  const first=linkAt(obs,obs,"open");
  if(!link){require(!first,"missing_link");return}
  require(link.format==="WAT-controle-1"&&link.revision===hash&&typeof link.year==="string"&&/^20[0-9]{2}$/.test(link.year)&&
    typeof link.piece==="string"&&/^(Opération|Transfert) [a-zA-Z0-9_-]{1,128}$/.test(link.piece)&&
    typeof link.original==="string"&&/^[0-9a-f]{64}$/.test(link.original),"link");
  const subject=digest(JSON.stringify([link.year,link.piece]));
  if(action!=="open")require(first?.subject===subject,"subject");
  if(action==="cleared")require(linkAt(obs,id,"answered")?.original===link.original,"answer");
  if(replay){
   const prev=linkAt(obs,id,action);
   require(prev?.subject===subject&&prev.original===link.original,"collision");
  }else write("INSERT INTO annualLinks VALUES(?,?,?,?,?)",obs,id,action,subject,link.original);
 }
 function review(session,{key,id,hash},action,observation){
  const link=structuredClone(observation?.link);
  const code=observation?.code,proof=observation?.proof;
  if(observation!==undefined)require(action==="control"&&["piece","solde","imputation","perimetre"].includes(code)&&typeof proof==="string"&&/^[0-9a-f]{64}$/.test(proof),"observation");
  require(action==="validate"||action==="control");
  return execute(session,key,action,(actor,now)=>{
   const last=head(key);
   require(last?.id===id&&last.hash===hash,"stale");
   require(digest(get("SELECT body FROM revisions WHERE id=?",id).body)===hash,"integrity");
   require(get("SELECT 1 FROM events WHERE id=? AND action=?",id,action==="validate"?"prepare":"validate"),"order");
   const prior=get("SELECT actor FROM events WHERE id=? AND action=?",id,action);
   if(prior){
    require(prior.actor===actor);
    const stored=get("SELECT code,proof FROM observations WHERE id=?",id);
    require(stored?.code===code&&stored?.proof===proof,"collision");
   }
   else{
    require(!get("SELECT 1 FROM events WHERE id=? AND actor=?",id,actor),"separation");
    write("INSERT INTO events VALUES(?,?,?,?)",id,actor,action,now);
    if(observation!==undefined)write("INSERT INTO observations VALUES(?,?,?)",id,code,proof);
   }
   if(observation)linkStep(id,id,"open",hash,link,prior);
   return last;
  });
 }
 // Contrôle indépendant, pagination rattachée à une tête stable. Aucun original dans la réponse.
 function followup(id){
  const events=db.prepare("SELECT revision,action,stamp,proof FROM followups WHERE observation=? ORDER BY rowid").all(id);
  const initial=linkAt(id,id,"open");
  if(initial)for(const e of events){
   const l=linkAt(id,e.revision,e.action);
   require(l?.subject===initial.subject,"integrity");
   e.original=l.original;
   e.hash=get("SELECT hash FROM receipts WHERE id=?",e.revision).hash;
  }
  return {state:events.at(-1)?.action??"open",events};
 }
 function respond(session,{key,id,hash},observation,proof,action,record){
  const link=structuredClone(record);
  require(["answered","cleared"].includes(action)&&typeof proof==="string"&&/^[a-f0-9]{64}$/.test(proof)&&!/^0+$/.test(proof),"format");
  const clearing=action==="cleared";
  return execute(session,key,clearing?"control":"prepare",(actor,now)=>{
   const top=head(key);
   require(top?.id===id&&top.hash===hash,"stale");
   const original=get("SELECT seq,proof,body,hash FROM observations JOIN revisions USING(id) JOIN receipts USING(id) WHERE id=? AND scope=?",observation,key);
   require(original&&original.seq<top.number&&original.proof!==proof,"scope");
   require(digest(original.body)===original.hash&&digest(get("SELECT body FROM revisions WHERE id=?",id).body)===hash,"integrity");
   const event=(rid,type)=>get("SELECT actor FROM events WHERE id=? AND action=?",rid,type)?.actor;
   const prior=get("SELECT actor,proof FROM followups WHERE observation=? AND revision=? AND action=?",observation,id,action);
   linkStep(observation,id,action,hash,link,prior);
   if(prior){
    require(prior.actor===actor&&prior.proof===proof,"collision");
    return followup(observation);
   }
   require(followup(observation).state!=="cleared","closed");
   const author=event(id,"prepare"),controller=event(observation,"control");
   require(author&&controller&&author!==controller,"separation");
   if(clearing){
    const reply=get("SELECT actor,proof FROM followups WHERE observation=? AND revision=? AND action='answered'",observation,id);
    require(reply?.actor===author&&reply.proof!==proof&&event(id,"validate")&&event(id,"control")===actor,"order");
    require(actor!==author&&actor!==event(observation,"prepare")&&actor!==event(observation,"validate"),"separation");
    require(!get("SELECT 1 FROM observations WHERE id=?",id),"new_observation");
   }else require(author===actor&&!event(id,"validate"),"author");
   write("INSERT INTO followups VALUES(?,?,?,?,?,?)",observation,id,action,actor,now,proof);
   return followup(observation);
  });
 }
 function trail(session,key,cursor=null){
  return execute(session,key,"control",()=>{
   const top=head(key);require(top,"empty");
   const total=get("SELECT COUNT(*) AS n FROM revisions WHERE scope=?",key).n;
   require(total===top.number,"integrity");
   if(cursor)require(cursor.head===top.id&&cursor.hash===top.hash&&Number.isSafeInteger(cursor.before)&&
     cursor.before>1&&cursor.before<=top.number,"stale");
   const before=cursor?.before??top.number+1;
   const rows=db.prepare("SELECT seq,id,base,hash FROM revisions JOIN receipts USING(id) WHERE scope=? AND seq<? ORDER BY seq DESC LIMIT 20").all(key,before);
   require(rows.length===Math.min(20,before-1),"integrity");
   let expected=cursor?.next??top.id;
   const history=rows.map((row,i)=>{
    require(row.seq===before-i-1&&row.id===expected&&
     digest(get("SELECT body FROM revisions WHERE id=?",row.id).body)===row.hash,"integrity");
    expected=row.base;
    const events=db.prepare("SELECT action,stamp FROM events WHERE id=? ORDER BY rowid").all(row.id);
    const observation=get("SELECT code,proof FROM observations WHERE id=?",row.id);
    require(events.length>=1&&events.length<=3&&events.every((e,j)=>e.action===["prepare","validate","control"][j])&&
      (!observation||events.length===3),"integrity");
    return {...row,events,link:linkAt(row.id,row.id,"open"),observation:observation??null,followup:observation?followup(row.id):null};
   });
   const last=rows.at(-1);
   require(last.seq===1?expected==="":get("SELECT id FROM revisions WHERE scope=? AND seq=?",key,last.seq-1)?.id===expected,"integrity");
   return {history,cursor:last.seq===1?null:{head:top.id,hash:top.hash,before:last.seq,next:expected}};
  },false);
 }
 // File de réponse du préparateur. Ne restitue ni original, ni empreinte de pièce, ni identité.
 function corrections(session,key,cursor=null){
  return execute(session,key,"prepare",actor=>{
   const top=head(key);
   require(top&&get("SELECT actor FROM events WHERE id=? AND action='prepare'",top.id)?.actor===actor);
   const before=cursor===null?top.number+1:cursor.before;
   require(cursor===null||(cursor.head===top.id&&Number.isSafeInteger(before)&&before>0&&before<=top.number),"stale");
   const validated=!!get("SELECT 1 FROM events WHERE id=? AND action='validate'",top.id);
   const rows=db.prepare(`SELECT r.id,r.seq,o.code,t.hash FROM revisions r
     JOIN observations o USING(id) JOIN receipts t USING(id) JOIN events e USING(id)
     WHERE r.scope=? AND r.seq<? AND e.action='prepare' AND e.actor=? ORDER BY r.seq DESC LIMIT 21`).all(key,before,actor);
   const items=rows.slice(0,20).map(({id,seq,code,hash})=>{
    require(digest(get("SELECT body FROM revisions WHERE id=?",id).body)===hash,"integrity");
    const last=get("SELECT revision,action FROM followups WHERE observation=? ORDER BY rowid DESC LIMIT 1",id);
    const state=last?.action??"open";
    return {id,seq,code,state,link:linkAt(id,id,"open"),canAnswer:!validated&&seq<top.number&&state!=="cleared"&&last?.revision!==top.id};
   });
   return {revision:{key,id:top.id,hash:top.hash},items,cursor:rows.length>20?{head:top.id,before:items.at(-1).seq}:null};
  },false);
 }
 return {commit,read,review,trail,respond,corrections,close:()=>db.close()};
}
