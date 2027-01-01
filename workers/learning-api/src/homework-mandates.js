import {trialWindow} from "./homework-window.js";
// No route. The host supplies approved test-only identity links, never client input.
import {decodeFields,resolveLearningEnrollment} from './learning-resource-resolver.js';
import {validateLearningAssignmentRecord} from './learning-schema.js';
import {evaluateLearningAssignment} from './assignment-policy.js';
import {createFirestoreRestClient} from './firestore-rest.js';
import {prepareHomework} from './homework-gateway.js';

const scopes={
 liste:'learning.assessments.read',attribuer:'learning.assessments.manage',
 corriger:'learning.assessments.manage',publier:'learning.results.manage'
};
const requireAccess=ok=>{if(!ok)throw Error('mandate_unavailable')};
export function readHomeworkMandates(store,approvedLinks,clock=Date.now){
 return async uid=>{
  const links=await approvedLinks(uid);
  requireAccess(Array.isArray(links)&&links.length<=6);
  const cache=new Map();
  const reader={async getDocument(collection,key){
   requireAccess(typeof key==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(key));
   const path=collection+'/'+key;
   if(!cache.has(path))cache.set(path,store.getDocument(collection,key));
   const d=await cache.get(path);
   requireAccess(d?.name==='projects/wat-connect-staging/databases/(default)/documents/'+path&&d.fields);
   return d;
  }};
  const get=async(c,k)=>decodeFields((await reader.getDocument(c,k)).fields);
  const result=[];
  for(const link of links){
   const g=structuredClone(link);
   requireAccess(g.testOnly===true&&g.active===true&&g.approved===true&&g.revoked===false&&
    [g.teacher,g.learner].includes(uid)&&g.teacher!==g.learner&&g.start<=clock()&&clock()<g.end);
   const enrollment=await resolveLearningEnrollment(reader,g.enrollment);
   const [group,staff,registry,program]=await Promise.all([get('learningGroups',g.group),
    get('staffAccess',g.teacher),get('learningStaffAssignments',g.teacher),get('programs',g.program)]);
   requireAccess(staff.active===true&&staff.testOnly===true&&Array.isArray(staff.scopes)&&
    registry.active===true&&validateLearningAssignmentRecord(registry).ok&&program.status==='active'&&
    enrollment.groupId===g.group&&enrollment.beneficiaryId===g.beneficiary&&enrollment.periodId===g.period&&
    enrollment.programId===g.program&&group.periodId===g.period&&enrollment.structureId===g.structure);
   const assignment=registry.assignments.find(a=>a.assignmentId===g.assignment);
   requireAccess(assignment?.active===true&&assignment.groupIds?.includes(g.group));
   const formateur=Object.entries(scopes).filter(([op,scope])=>
    Array.isArray(g.permissions?.formateur)&&g.permissions.formateur.includes(op)&&staff.scopes.includes(scope)&&
    evaluateLearningAssignment({assignment,scope,resource:enrollment,now:new Date(clock())}).allowed).map(([op])=>op);
   requireAccess(formateur.includes("liste")&&Array.isArray(g.permissions.apprenant));
   const end=assignment.validUntil===null?g.end:Math.min(g.end,Date.parse(assignment.validUntil));
   requireAccess(end>clock());
   result.push({...g,end,permissions:{formateur,apprenant:g.permissions.apprenant.filter(x=>["liste","remettre"].includes(x))}});
  }
  return result;
 };
}
export function stagingHomework(config,namespace,approvedLinks,{links,start,end}){
 requireAccess(typeof approvedLinks==="function");
 return prepareHomework(config,namespace,readHomeworkMandates(createFirestoreRestClient(config),approvedLinks),trialWindow(namespace,links,start,end));
}
