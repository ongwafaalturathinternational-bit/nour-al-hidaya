// Hôte privé seulement. Ne lie aucun espace distant, ne monte aucune route.
import {sourcePrivee} from "./depositaire159.mjs";
import {preparerRestitution} from "./restitution158.mjs";
const check=x=>{if(!x)throw Error("mandat_indisponible")};
const safe=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{1,128}$/.test(x);
const fields=["teacher","learner","mandate","assignment","group","beneficiary","enrollment","period","program","structure"];
export function liensPrives(source){
 const read=sourcePrivee(source,"homework");
 function resolve(){
  const {start,end,links}=read();
  check(Number.isSafeInteger(end)&&Date.now()<end&&end-start<=7200000&&Array.isArray(links)&&links.length===2);
  const records=links.map(g=>{
   check(g.testOnly===true&&g.approved===true&&g.active===true&&g.revoked===false&&g.revokedAt==null&&
    fields.every(k=>safe(g[k]))&&g.teacher!==g.learner&&g.lesson==="1"&&
    Number.isSafeInteger(g.start)&&Number.isSafeInteger(g.end)&&g.start<=start&&g.end>=end);
   const permissions={};
   for(const [role,allowed] of [["apprenant",["liste","remettre"]],["formateur",["liste","attribuer","corriger","publier"]]]){
    const ops=g.permissions?.[role];
    check(Array.isArray(ops)&&ops.includes("liste")&&ops.every(x=>allowed.includes(x))&&new Set(ops).size===ops.length);
    permissions[role]=[...ops];
   }
   return {...Object.fromEntries(fields.map(k=>[k,g[k]])),lesson:"1",permissions,
    testOnly:true,approved:true,active:true,revoked:false,start,end};
  });
  const [a,b]=records;
  check(a.teacher===b.teacher&&["learner","group","beneficiary","enrollment","mandate"].every(k=>a[k]!==b[k]));
  return {links:records,start,end};
 }
 const window=resolve();
 return {window,approvedLinks:async uid=>{
  const rows=resolve().links.filter(g=>g.teacher===uid||g.learner===uid);
  check(rows.length);return rows;
 }};
}
export async function servicePrive(root,config,namespace,source){
 check(config?.environment==="staging"&&config.firebaseProjectId==="wat-connect-staging");
 const {window,approvedLinks}=liensPrives(source);
 return preparerRestitution(root,config,namespace,approvedLinks,window);
}
