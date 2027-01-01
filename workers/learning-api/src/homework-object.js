import {reserve} from "./homework-window.js";
import {homeworkService,HomeworkError} from './homework-service.js';
import {durableStore} from './homework-durable-object.js';
// Classe privée. Aucune liaison de déploiement ni route internet.
export class NourHomework {
 constructor(ctx){this.storage=ctx.storage}
 async fetch(req){
  try{
   if(req.url==="https://private.invalid/budget"){
    const ok=await reserve(this.storage,await req.json());
    return new Response(null,{status:ok?204:429});
   }
   const {grant:g,uid,teacher,until,command:c}=await req.json();
   const role=teacher?'formateur':'apprenant',actor={uid};
   if(uid!==(teacher?g.teacher:g.learner)||!Number.isSafeInteger(until)||Date.now()>=until||!g.permissions[role].includes(c?.op||'liste'))return Response.json({}, {status:403});
   const backend=durableStore(this.storage);
   const store={transaction:fn=>backend.transaction(async tx=>{
    if(Date.now()>=until)throw new HomeworkError("EXPIRED");
    if(c?.op==="attribuer"){
     const ids=await tx.get("group/"+g.group);
     if(ids?.length&&ids[0]!==c.cle)throw new HomeworkError("TRIAL_LIMIT");
    }
    const value=await fn(tx);
    if(Date.now()>=until)throw new HomeworkError("EXPIRED");
    return value;
   })};
   const service=homeworkService({store,mandates:async(u,groupId)=>
    u===uid&&groupId===g.group?{role:teacher?'teacher':'learner',expiresAt:new Date(until).toISOString()}:null});
   if(!c){
    const {items}=await service.list(actor,{groupId:g.group});
    return Response.json({items:items.map(({homework:h,submission,submissions})=>{
     const s=teacher?submissions.find(x=>x.learnerId===g.learner):submission;
     const etat=s?.publishedAt?3:s?.correction?2:s?1:0;
     const action=teacher?({1:"corriger",2:"publier"})[etat]:etat===0?"remettre":null;
     const item={id:h.homeworkId,lecon:g.lesson,scope:g.mandate,consigne:h.brief,etat,actions:action&&g.permissions[role].includes(action)?[action]:[]};
     if(s)item.texte=s.answer;
     if(s?.correction){item.note=s.correction.mark;item.retour=s.correction.comment}
     return item;
    })});
   }
   const common={requestId:c.cle,homeworkId:c.id};
   let receipt;
   if(teacher&&c.op==='attribuer'&&c.groupe===g.group&&c.eleve===g.enrollment&&c.lecon===g.lesson){
    receipt=await service.assign(actor,{requestId:c.cle,homeworkId:c.cle,groupId:g.group,title:"Leçon "+g.lesson,brief:c.consigne,due:g.due});
   }else if(!teacher&&c.op==='remettre'&&c.accord===true&&c.scope===g.mandate){
    receipt=await service.submit(actor,{...common,answer:c.texte});
   }else if(teacher&&c.op==='corriger'){
    receipt=await service.correct(actor,{...common,learnerId:g.learner,mark:c.note,comment:c.retour});
   }else if(teacher&&c.op==='publier'){
    receipt=await service.publish(actor,{...common,learnerId:g.learner});
   }else return Response.json({}, {status:403});
   return Response.json({cle:c.cle,id:receipt.homeworkId});
  }catch(e){return Response.json({}, {status:e instanceof HomeworkError?409:503})}
 }
}
