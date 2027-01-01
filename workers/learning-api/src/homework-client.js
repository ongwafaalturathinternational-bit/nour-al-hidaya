// Client avec file d’attente par compte : la demande est conservée avant l’envoi et rejouée avec le même identifiant.
export function homeworkClient({uid,storage,fetchImpl,headers,newId=()=>crypto.randomUUID()}){
  const key=`wat.nour.devoirs.${uid}`;
  const read=()=>JSON.parse(storage.getItem(key)??'{"pending":[],"rejected":[]}');
  const write=v=>storage.setItem(key,JSON.stringify(v));
  let running=null;
  async function drain(){
    for(let item;(item=read().pending[0]);){
      let response;
      try{ response=await fetchImpl(`/api/learning/homework/${item.action}`,{method:'POST',headers:{...await headers(),'content-type':'application/json'},body:JSON.stringify(item.body)}); }
      catch{ break; }
      if(!response.ok&&(response.status>=500||[401,408,429].includes(response.status))) break;
      const state=read(); state.pending.shift();
      if(!response.ok) state.rejected.push({...item,status:response.status});
      write(state);
    }
    const s=read(); return {pending:s.pending.length,rejected:s.rejected.length};
  }
  const flush=()=>running??=drain().finally(()=>{running=null;});
  return {
    flush,
    send(action,body){ const state=read(); state.pending.push({action,body:{...body,requestId:newId()}}); write(state); return flush(); }
  };
}
