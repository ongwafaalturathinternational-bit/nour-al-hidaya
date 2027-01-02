// Le contexte, l'identité et la fonction proviennent de l'hôte. Vérification de session par le registre à chaque action.
export function bindReview(register,session,key,mode){
 if(!["prepare","control","validate"].includes(mode))throw Error("role");
 const head=async()=>{
  const {id,hash,events,observation,number}=await register.read(session,key,mode);
  return {revision:{key,id,hash},events,observation,number};
 };
 return {
  async list(cursor=null){
   if(mode==="prepare")return register.corrections(session,key,cursor);
   const {revision,events,observation,number}=await head();
   if(mode==="validate")return {revision,items:[{seq:number,id:revision.id,canValidate:events.length===1}]};
   const {history,cursor:next}=await register.trail(session,key,cursor);
   if((cursor?.head??history[0]?.id)!==revision.id)throw Error("stale");
   return {revision,cursor:next,items:history.map(r=>({
    id:r.id,seq:r.seq,hash:r.hash,link:r.link,proof:r.observation?.proof,code:r.observation?.code,state:r.followup?.state,events:r.followup?.events,
    canObserve:r.id===revision.id&&r.events.length===2,
    canClear:!observation&&events.length===3&&r.followup?.state==="answered"&&r.followup.events.at(-1)?.revision===revision.id
   }))};
  },
  async act({ref,id,operation,proof,code,link}){
   if(ref?.key!==key)throw Error("scope");
   if(mode==="prepare"&&operation==="answer"){
    let cursor=null;
    do{
     const res=await register.corrections(session,key,cursor);
     if(res.revision.id!==ref.id||res.revision.hash!==ref.hash)throw Error("stale");
     if(res.items.some(i=>i.id===id&&i.canAnswer)){
      await register.respond(session,ref,id,proof,"answered",link);return;
     }
     cursor=res.cursor;
    }while(cursor);
   }
   if(mode==="control"&&operation==="clear"){await register.respond(session,ref,id,proof,"cleared",link);return}
   if(id!==ref.id)throw Error("denied");
   if(["check","validate"].includes(operation)&&proof!==ref.hash)throw Error("revision");
   if(mode==="control"&&operation==="observe"){await register.review(session,ref,"control",{code,proof,link});return}
   if(mode==="validate"&&operation==="validate"){await register.review(session,ref,"validate");return}
   if(mode==="control"&&operation==="check"){await register.review(session,ref,"control");return}
   throw Error("denied");
  }
 };
}
