// Usage local sous garde du dépositaire, sans écouteur. L’empreinte approuvée
// et le chemin absolu sont fournis par l’hôte, hors de toute requête utilisateur.
import {openSync,closeSync,constants,fstatSync,readSync} from "node:fs";
import {isAbsolute} from "node:path";
import {createHash} from "node:crypto";
import {calendrierRecette} from "./source158.mjs";
import {ouvrirPoste} from "./session156.mjs";
import {transport} from "./raccord157.mjs";
const check=ok=>{if(!ok)throw Error("source_indisponible")};
export function sourcePrivee({path,digest,approved},purpose){
 check(["calendar","finance","homework"].includes(purpose)&&isAbsolute(path)&&typeof digest==="string"&&/^[0-9a-f]{64}$/.test(digest)&&typeof approved==="function");
 let closed=false;
 return ()=>{
  let fd;
  try{
   check(!closed&&approved(digest,purpose)===true);
   fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);
   const st=fstatSync(fd);
   check(st.isFile()&&st.nlink===1&&(st.mode&0o077)===0&&st.size>0&&st.size<=65536);
   const data=Buffer.alloc(st.size+1);
   check(readSync(fd,data)===st.size);
   const bytes=data.subarray(0,st.size);
   check(createHash("sha256").update(bytes).digest("hex")===digest);
   const doc=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes));
   check(doc.environment==="wat-connect-staging"&&doc.purpose===purpose&&doc.testOnly===true&&doc.approved===true&&
    doc.active===true&&doc.revoked===false&&doc.revokedAt==null&&Number.isSafeInteger(doc.start)&&doc.start<=Date.now());
   check(approved(digest,purpose)===true);
   return doc;
  }catch{closed=true;throw Error("source_indisponible")}
  finally{if(fd!==undefined)closeSync(fd)}
 };
}
export function sourceMentor(host,source){
 const read=sourcePrivee(source,"calendar");
 const get=()=>{
  const d=read();
  check(d.mentor===host.uid&&Number.isSafeInteger(d.end)&&Date.now()<d.end&&d.learner!==host.uid&&
   ["parrain","marraine"].includes(d.role)&&Number.isSafeInteger(d.consentRevision)&&d.consentRevision>0);
  return d;
 };
 return {credentials:host.credentials,current:()=>{try{return host.current()===true&&!!get()}catch{return false}},
  approvedLink:uid=>{check(uid===host.uid);return get()}};
}
export async function calendrierLie(root,config,host,source){
 const trusted=sourceMentor(host,source);
 return datesProposees(host.uid,trusted,await calendrierRecette(root,config,trusted));
}
// Seules les journées proposées par la source sous garde et encore actives
// peuvent être demandées. La restitution renvoie uniquement des dates.
export function datesProposees(uid,trusted,calendar){
 return async function consulter(selection){
  try{
   const current=()=>{check(trusted.current()===true);return trusted.approvedLink(uid)};
   const link=current(),list=link.appointments;
   check(Array.isArray(list)&&list.length<=120);
   const slots=new Map();
   for(const r of list){
    check(r&&typeof r.date==="string"&&/^20[0-9]{2}-[0-9]{2}-[0-9]{2}$/.test(r.date)&&
      new Date(r.date).toISOString().slice(0,10)===r.date&&!slots.has(r.date));
    slots.set(r.date,r);
   }
   const days=structuredClone(selection);
   check(Array.isArray(days)&&days.length<=12&&new Set(days).size===days.length);
   const accepted=days.filter(d=>{
    const slot=slots.get(d);
    return slot?.active===true&&slot.cancelled===false&&slot.assignment===link.assignment&&
      slot.group===link.group&&slot.enrollment===link.enrollment&&slot.consentRevision===link.consentRevision;
   });
   const before=JSON.stringify(link);
   const result=await calendar(accepted);
   check(JSON.stringify(current())===before&&Array.isArray(result)&&result.every(d=>accepted.includes(d)));
   return result;
  }catch{throw Error("accompagnement_indisponible")}
 };
}
export async function controleLie(root,path,config,roster,host,source){
 const retention=sourcePrivee(source,"finance");
 const session=await ouvrirPoste(root,path,config,roster,{...host,retention});
 try{
  check(session.matchesScope(host.key));
  const {list,act,live,close}=session;
  return Object.freeze({list,act,live,close,...(host.role==="prepare"?transport(session,host.key):{})});
 }catch(e){session.close();throw e}
}
