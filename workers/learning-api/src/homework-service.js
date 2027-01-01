// Devoirs Nour : cœur métier isolé (non raccordé, non déployé). L’identité (actor.uid) doit venir d’un jeton déjà vérifié.
export class HomeworkError extends Error { constructor(code){ super(code); this.code=code; } }
const deny=(ok,code)=>{ if(!ok) throw new HomeworkError(code); };
const text=(v,max)=>{ deny(typeof v==='string'&&v.trim()&&v.length<=max,'INVALID_TEXT'); return v.trim(); };
const id=v=>{ deny(typeof v==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(v),'INVALID_ID'); return v; };

export function memoryStore(){
  let data=new Map(), queue=Promise.resolve();
  return { transaction(fn){ const run=queue.then(async()=>{ const draft=structuredClone(data); const out=await fn(draft); data=draft; return structuredClone(out); }); queue=run.catch(()=>{}); return run; } };
}

export function homeworkService({store,mandates,now=()=>new Date()}){
  async function allow(actor,role,groupId){
    const m=await mandates(actor.uid,groupId);
    deny(m&&m.role===role&&!m.revoked&&Date.parse(m.expiresAt)>now().getTime(),'FORBIDDEN');
  }
  const once=async(db,actor,requestId,payload,make)=>{
    const key=`req/${actor.uid}/${id(requestId)}`, print=JSON.stringify(payload), old=await db.get(key);
    if(old){ deny(old.print===print,'REQUEST_REUSED'); return old.receipt; }
    const receipt=await make(); await db.set(key,{print,receipt}); return receipt;
  };
  const visible=s=>s?{answer:s.answer,submittedAt:s.submittedAt,...(s.publishedAt?{correction:{mark:s.correction.mark,comment:s.correction.comment},publishedAt:s.publishedAt}:{})}:null;
  const load=async(db,homeworkId)=>{ const h=await db.get(`hw/${id(homeworkId)}`); deny(h,'NOT_FOUND'); return h; };
  return {
    async assign(actor,{requestId,homeworkId,groupId,title,brief,due}){
      await allow(actor,'teacher',id(groupId));
      const h={homeworkId:id(homeworkId),groupId,title:text(title,120),brief:text(brief,2000),due};
      deny(/^\d{4}-\d{2}-\d{2}$/.test(due)&&!Number.isNaN(Date.parse(due))&&new Date(due).toISOString().startsWith(due),'INVALID_DATE');
      return store.transaction(db=>once(db,actor,requestId,['assign',h],async()=>{ deny(!await db.has(`hw/${homeworkId}`),'ALREADY_EXISTS'); await db.set(`hw/${homeworkId}`,h); await db.set(`group/${groupId}`,[...(await db.get(`group/${groupId}`)??[]),homeworkId]); return {homeworkId}; }));
    },
    async submit(actor,{requestId,homeworkId,answer}){
      return store.transaction(async db=>{ const h=await load(db,homeworkId); await allow(actor,'learner',h.groupId);
        const body=text(answer,4000), key=`sub/${homeworkId}/${actor.uid}`;
        return once(db,actor,requestId,['submit',homeworkId,body],async()=>{ deny(!await db.has(key),'ALREADY_SUBMITTED'); const at=now().toISOString(); await db.set(key,{answer:body,submittedAt:at}); await db.set(`subs/${homeworkId}`,[...(await db.get(`subs/${homeworkId}`)??[]),actor.uid]); return {homeworkId,submittedAt:at}; }); });
    },
    async correct(actor,{requestId,homeworkId,learnerId,mark,comment}){
      return store.transaction(async db=>{ const h=await load(db,homeworkId); await allow(actor,'teacher',h.groupId);
        const key=`sub/${homeworkId}/${id(learnerId)}`, note=text(comment,2000);
        deny(Number.isInteger(mark)&&mark>=0&&mark<=20,'INVALID_MARK');
        return once(db,actor,requestId,['correct',homeworkId,learnerId,mark,note],async()=>{ const s=await db.get(key); deny(s,'NOT_SUBMITTED'); deny(!s.correction,'ALREADY_CORRECTED'); s.correction={mark,comment:note,by:actor.uid,at:now().toISOString()}; await db.set(key,s); return {homeworkId,learnerId}; }); });
    },
    async publish(actor,{requestId,homeworkId,learnerId}){
      return store.transaction(async db=>{
        const h=await load(db,homeworkId);await allow(actor,'teacher',h.groupId);
        const key='sub/'+homeworkId+'/'+id(learnerId);
        return once(db,actor,requestId,['publish',homeworkId,learnerId],async()=>{
          const s=await db.get(key);deny(s?.correction&&s.correction.by===actor.uid&&!s.publishedAt,'PUBLICATION_DENIED');
          s.publishedAt=now().toISOString();await db.set(key,s);return {homeworkId,learnerId};
        });
      });
    },
    async list(actor,{groupId}){
      const m=await mandates(actor.uid,id(groupId)), role=m?.role==='teacher'?'teacher':'learner'; await allow(actor,role,groupId);
      return store.transaction(async db=>{ const items=[];
        for(const homeworkId of await db.get(`group/${groupId}`)??[]){
          const item={homework:await db.get(`hw/${homeworkId}`)};
          if(role==='learner') item.submission=visible(await db.get(`sub/${homeworkId}/${actor.uid}`));
          else { item.submissions=[]; for(const learnerId of await db.get(`subs/${homeworkId}`)??[]) item.submissions.push({learnerId,...await db.get(`sub/${homeworkId}/${learnerId}`)}); }
          items.push(item); }
        return {role,items}; });
    },
    async result(actor,{homeworkId}){
      return store.transaction(async db=>{ const h=await load(db,homeworkId); await allow(actor,'learner',h.groupId);
        return {homework:h,submission:visible(await db.get(`sub/${homeworkId}/${actor.uid}`))}; });
    }
  };
}
