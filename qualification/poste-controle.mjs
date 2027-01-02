// Poste navigateur de recette. L'hôte fournit un transport lié à la session, jamais de rôle dans une requête.
export function poste(root,mode,port,valid){
 const active=()=>root.isConnected&&valid()&&(!port.live||port.live());
 let epoch=0;
 function el(parent,tag,label){
  const n=document.createElement(tag);n.textContent=label;parent.append(n);return n;
 }
 async function load(cursor=null,expected=null){
  if(!active())return;
  const n=++epoch;
  const current=()=>n===epoch&&active();
  root.replaceChildren();
  const status=el(root,"p","Lecture de la révision…");status.role="status";
  try{
   const page=await port.list(cursor);
   if(!current())return;
   const ref=page.revision;
   if(!ref?.id||expected&&(expected.id!==ref.id||expected.hash!==ref.hash))throw Error();
   status.textContent="Dossier de recette · "+ref.id;
   const action=(parent,label,operation,id,code,required=false)=>{
    let sheet,original;
    if(["observe","answer","clear"].includes(operation)&&(required||operation==="observe")){
     const field=el(parent,"fieldset","");
     el(field,"legend",required?"Fiche annuelle et original requis":"Rapprocher une pièce annuelle (facultatif)");
     sheet=el(field,"input","");sheet.type="file";sheet.accept=".json";sheet.setAttribute("aria-label","Fiche annuelle");
     original=el(field,"input","");original.type="file";original.setAttribute("aria-label","Original à rapprocher");
    }
    const file=el(parent,"input","");file.type="file";file.setAttribute("aria-label","Justificatif · "+label);
    const button=el(parent,"button",label);button.type="button";
    button.onclick=async()=>{
     if(!current()||button.disabled)return;
     const f=file.files[0];
     if(!f?.size||f.size>10485760){status.textContent="Choisir une pièce de 1 octet à 10 Mio.";return}
     button.disabled=true;
     try{
      const digest=await crypto.subtle.digest("SHA-256",await f.arrayBuffer());
      if(!current()||f!==file.files[0])return;
      const proof=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
      let link;
      if(required||sheet?.files.length||original?.files.length){
       const json=sheet.files[0],doc=original.files[0];
       if(!json?.size||json.size>4096||!doc?.size||doc.size>10485760)throw Error();
       link=JSON.parse(await json.text());
       const actual=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",await doc.arrayBuffer())),b=>b.toString(16).padStart(2,"0")).join("");
       if(!current()||sheet.files[0]!==json||original.files[0]!==doc||file.files[0]!==f||
        link.revision!==ref.hash||link.original!==actual)throw Error();
      }
      await port.act({ref,id,operation,proof,code:code?.value,link});
      if(current())await load();
     }catch{if(current())status.textContent="Action non confirmée. Relire le dossier avant reprise."}
     finally{button.disabled=false}
    };
   };
   for(const r of page.items){
    const card=el(root,"section",""),state={open:"Ouverte",answered:"Réponse apportée",cleared:"Levée validée"};
    el(card,"h4","Révision "+r.seq+" · "+(r.code||"Sans observation")+" · "+(state[r.state]||"À examiner"));
    if(r.link)el(card,"p","Cible "+r.link.subject+" · original "+r.link.original+(r.hash?" · révision "+r.hash+" · constat "+r.proof:""));
    for(const e of r.events||[])el(card,"p",new Date(e.stamp).toISOString()+" · "+state[e.action]+" · "+e.proof+(e.original?" · original "+e.original+" · révision "+e.hash:""));
    if(mode==="prepare"&&r.canAnswer)action(card,"Répondre sans lever","answer",r.id,null,!!r.link);
    if(mode==="control"&&r.canClear)action(card,"Lever après contrôle indépendant","clear",r.id,null,!!r.link);
    if(r.canObserve||r.canValidate)el(card,"p","Après examen, sélectionner la révision .watb correspondante pour confirmer son empreinte. Simulation sans effet institutionnel.");
    if(mode==="validate"&&r.canValidate)action(card,"Valider la révision examinée","validate",r.id);
    if(mode==="control"&&r.canObserve)action(card,"Contrôler sans nouvelle observation","check",r.id);
    if(mode==="control"&&r.canObserve){
     const code=el(card,"select","");for(const c of ["piece","solde","imputation","perimetre"])code.add(new Option(c,c));
     action(card,"Consigner une observation","observe",r.id,code);
    }
   }
   if(page.cursor)el(root,"button","Suite").onclick=()=>{if(current())void load(page.cursor,ref)};
   el(root,"button","Actualiser").onclick=()=>{if(current())void load()};
  }catch{if(n===epoch)root.replaceChildren(document.createTextNode("Accès ou révision à vérifier."))}
 }
 const clear=()=>{epoch++;root.replaceChildren();clearInterval(timer)};
 const timer=setInterval(()=>{if(!active())clear()},1000);
 void load();
 return clear;
}
