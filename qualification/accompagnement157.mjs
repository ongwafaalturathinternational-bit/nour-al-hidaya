// Recette privée. L’hôte fournit le contexte attesté, la décision et le consentement
// à partir d’une vue cohérente. Aucune affectation ou date de mandat fournie par le navigateur.
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
const check=value=>{if(!value)throw Error("accompagnement_indisponible")};
const id=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{1,128}$/.test(x);
export async function calendrierSousMandat(source,host,clock=Date.now){
 const load=name=>import(pathToFileURL(resolve(source,"workers/learning-api/src",name+".js")));
 const {decodeFields,resolveLearningEnrollment}=await load("learning-resource-resolver");
 const {validateLearningAssignmentRecord}=await load("learning-schema");
 const {evaluateLearningAssignment}=await load("assignment-policy");
 return async dates=>{
  check(Array.isArray(dates)&&dates.length<=12);
  const days=[...new Set(dates)].map(s=>{
   check(typeof s==="string"&&/^20\d\d-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().startsWith(s));
   return Date.parse(s);
  }).sort((a,b)=>a-b);
  const {uid,store,link,consent,expires,attested,verified,current}=await host();
  check(id(uid)&&attested===true&&verified===true&&Number.isSafeInteger(expires)&&expires>clock());
  const g=structuredClone(link);
  check(g.testOnly===true&&g.mentor===uid&&id(g.learner)&&uid!==g.learner&&["parrain","marraine"].includes(g.role));
  check([g.mandate,g.assignment,g.enrollment,g.beneficiary,g.period,g.group,g.structure,g.program].every(id));
  for(const right of [g,consent]){
   check(right.active===true&&right.revoked===false&&right.approved===true&&right.revokedAt==null&&
    Number.isSafeInteger(right.start)&&Number.isSafeInteger(right.end)&&right.start<=clock()&&clock()<right.end);
  }
  check(consent.purpose==="calendar"&&["mentor","learner","mandate","enrollment","beneficiary","period","group"].every(k=>g[k]===consent[k]));
  const reader={async getDocument(c,k){
   check(id(k));const d=await store.getDocument(c,k);
   check(d?.name==="projects/wat-connect-staging/databases/(default)/documents/"+c+"/"+k);return d;
  }};
  const get=async(c,k)=>decodeFields((await reader.getDocument(c,k)).fields);
  const e=await resolveLearningEnrollment(reader,g.enrollment);
  check(e.beneficiaryId===g.beneficiary&&e.groupId===g.group&&e.periodId===g.period&&e.structureId===g.structure&&e.programId===g.program);
  const [staff,registry,group,program]=await Promise.all([get("staffAccess",uid),get("learningStaffAssignments",uid),get("learningGroups",g.group),get("programs",g.program)]);
  const scope="learning.groups.read";
  check(program.status==="active"&&group.periodId===e.periodId&&staff.role===g.role&&staff.active===true&&staff.testOnly===true&&Array.isArray(staff.scopes)&&staff.scopes.includes(scope));
  check(registry.active===true&&validateLearningAssignmentRecord(registry).ok);
  const assignment=registry.assignments.find(a=>a.assignmentId===g.assignment);
  const covers=t=>evaluateLearningAssignment({assignment,scope,resource:e,now:new Date(t)}).allowed;
  check(await current()===true);
  const now=clock(),end=Math.min(g.end,consent.end);
  check(now<expires&&now<end&&now>=Math.max(g.start,consent.start)&&covers(now));
  // Journées UTC entières. Restitution limitée aux dates déjà proposées.
  return days.filter(t=>t>=now&&t+86400000<=end&&covers(t)&&covers(t+86399999)).map(t=>new Date(t).toISOString().slice(0,10));
 };
}
