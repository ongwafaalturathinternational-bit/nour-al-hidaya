// Adaptateur hôte isolé, sans route HTTP. Session créée par ouvrirPoste.
// Le navigateur ne fournit ni le rôle, ni les titres, ni une destination.
export function transport(session,key){
 if(!session.matchesScope(key)||!key||!session.commit||!session.pull)throw Error("scope");
 function check(k){if(!session.live()||k!==key)throw Error("scope")}
 return Object.freeze({
  async push({key:k,base,id,bytes}){
   check(k);
   if(!Array.isArray(bytes)||bytes.length>1048576||bytes.length<49)throw Error("bytes");
   const body=new Uint8Array(bytes.length);
   for(let i=0;i<body.length;i++){
    if(!Number.isInteger(bytes[i])||bytes[i]<0||bytes[i]>255)throw Error("bytes");
    body[i]=bytes[i];
   }
   const r=await session.commit({id,base,bytes:body});
   check(r.key);
   return {id:r.id,key:r.key,base:r.base,number:r.number,hash:r.hash};
  },
  async fetchRevision(k){
   check(k);
   const r=await session.pull();
   check(r.key);
   return {id:r.id,key:r.key,number:r.number,hash:r.hash,bytes:Array.from(r.bytes)};
  }
 });
}

// Montage local par l’hôte sur la page finance. La phrase reste dans le navigateur.
export function raccord(root,aad,valid,port){
 const make=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;root.append(e);return e};
 const send=make("button","Transmettre la révision en attente");
 const phrase=make("input","");phrase.type="password";phrase.autocomplete="off";phrase.setAttribute("aria-label","Phrase de reprise privée");
 const pull=make("button","Recevoir la dernière révision");
 send.type=pull.type="button";
 const status=make("p","Recette isolée · aucune écriture officielle");status.role="status";
 let stopped=false;
 const live=()=>!stopped&&root.isConnected&&valid();
 function clear(){stopped=true;phrase.value="";root.replaceChildren();clearInterval(timer);window.removeEventListener("pagehide",clear)}
 const timer=setInterval(()=>{if(!live())clear()},500);
 window.addEventListener("pagehide",clear);
 async function run(push){
  if(!live())return clear();
  if(send.disabled)return;
  send.disabled=pull.disabled=phrase.disabled=true;
  const secret=phrase.value;phrase.value="";
  status.textContent="Vérification en cours…";
  try{
   if(push){
    const sent=await flushFinanceQueue(aad,live,({key,id,base,bytes})=>port.push({key,id,base,bytes:Array.from(bytes)}));
    if(live())status.textContent=sent?"Reçu vérifié.":"File vide.";
   }else{
    if(!secret)throw Error();
    const state=await pullFinanceRevision(aad,secret,live,async key=>{
     const r=await port.fetchRevision(key);
     if(!live()||!Array.isArray(r.bytes)||r.bytes.length>1048576)throw Error();
     return {...r,bytes:Uint8Array.from(r.bytes)};
    },()=>null);
    if(live())status.textContent=state==="received"?"Révision reçue. Reprenez la version locale dans le coffre.":"Déjà à jour.";
   }
  }catch{if(live())status.textContent="Opération non confirmée. Vérifiez la session, la file et la version locale avant reprise."}
  finally{if(live())send.disabled=pull.disabled=phrase.disabled=false;else clear()}
 }
 send.onclick=()=>run(true);pull.onclick=()=>run(false);
 return clear;
}
