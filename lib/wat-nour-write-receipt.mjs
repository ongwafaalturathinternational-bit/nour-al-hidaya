const operationPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const recordPattern = /^[A-Za-z0-9_-]{1,128}$/;

function stableData(value) {
  if (Array.isArray(value)) return value.map(stableData);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, stableData(value[key])]));
  }
  return value;
}

export async function writeNourWithReceipt({
  db, uid, collection, recordId, operationId, data, serverTimestamp, isCurrent
}) {
  if (!["progress", "learning"].includes(collection) || !recordPattern.test(recordId) ||
      !operationPattern.test(operationId)) throw new Error("Identifiant de synchronisation Nour invalide.");
  const payload = stableData(data);
  const bytes = new TextEncoder().encode(JSON.stringify([collection, recordId, operationId, payload]));
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  const fingerprint = Array.from(digest, byte => byte.toString(16).padStart(2, "0")).join("");
  const owner = db.collection("users").doc(uid);
  const target = owner.collection(collection).doc(recordId);
  const receipt = owner.collection("nourWriteReceipts").doc(operationId);
  return db.runTransaction(async transaction => {
    if (!isCurrent()) throw new Error("Session Nour modifiée.");
    const saved = await transaction.get(receipt);
    if (!isCurrent()) throw new Error("Session Nour modifiée.");
    if (saved.exists) {
      const previous = saved.data();
      if (previous.collection !== collection || previous.recordId !== recordId || previous.fingerprint !== fingerprint) {
        throw new Error("Le reçu Nour correspond à une autre saisie.");
      }
      const current = await transaction.get(target);
      if (!isCurrent()) throw new Error("Session Nour modifiée.");
      return { replayed: true, current: current.exists ? current.data() : null };
    }
    transaction.set(target, { ...payload, updatedAt: serverTimestamp() });
    transaction.set(receipt, { collection, recordId, fingerprint, createdAt: serverTimestamp() });
    return { replayed: false };
  });
}

// Aucun transport distant activé. L’adaptateur doit vérifier chaque mandat côté serveur.
// Une activation nécessite une publication distincte et un service habilité côté serveur.
const homeworkRemote=false;
export function homeworkTransport(state,current,fetcher=fetch){
 const user=state?.auth?.currentUser;
 const session=()=>current()&&state?.projectId==="wat-connect-staging"&&state.auth.currentUser===user&&user?.emailVerified===true;
 async function call(context,command){
  if(!session())throw Error("session");
  const [auth,attestation]=await Promise.all([user.getIdToken(),state.webAppCheck.getToken()]);
  if(!session()||!auth||!attestation?.token)throw Error("session");
  const {role,group,enrollment,lesson}=context;
  let response;
  try{
   response=await fetcher("/api/learning/homework/session",{method:"POST",cache:"no-store",credentials:"omit",redirect:"error",
    headers:{Authorization:"Bearer "+auth,"X-Firebase-AppCheck":attestation.token,"Content-Type":"application/json"},
    body:JSON.stringify({role,group,enrollment,lesson,command})});
  }catch{throw Object.assign(Error("interruption"),{retry:true})}
  if(!session())throw Error("session");
  if(!response.ok)throw Object.assign(Error("service"),{retry:response.status>=500||[408,429].includes(response.status)});
  const result=await response.json();
  if(!session())throw Error("session");
  return result;
 }
 return {list:context=>call(context),send:call};
}
// Le composant ne reçoit ni notes, ni brouillons, ni résultats de quiz.
export function homeworkPanel(root,context,current,transport=null,revise=null){
 const {role,lang,lesson,title}=context;
 const teacher=role==="formateur";
 if(!current()||!root.isConnected||(!teacher&&role!=="apprenant")||(teacher&&!["1","2","7"].includes(lesson)))return;
 const tr=(fr,en,ar)=>lang==="ar"?ar:lang==="en"?en:fr;
 const live=()=>root.isConnected&&current();
 const node=(parent,tag,text="")=>{
  const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;
 };
 const action=(parent,label,fn)=>{
  const b=node(parent,"button",label);b.type="button";b.className="btn secondary";
  b.onclick=()=>{if(live()&&b.isConnected&&!b.disabled)fn(b)};
  return b;
 };
 const edit=(parent,label,max)=>{
  const input=node(node(parent,"label",label),"textarea");
  input.maxLength=max;input.rows=4;input.autocomplete="off";return input;
 };
 const box=node(root,"details");
 node(box,"summary",teacher?tr("Préparer un devoir","Prepare homework","إعداد واجب"):tr("Remises au formateur","Teacher submissions","تسليم الواجبات"));
 const status=node(box,"p");status.setAttribute("role","status");
 const work=node(box,"div");
 if(!transport&&homeworkRemote&&location.origin==="https://wat-connect-staging.ongwafaalturathinternational.workers.dev")transport=homeworkTransport(window.WATFirebase,live);
 const user=globalThis.WATFirebase?.auth?.currentUser;
 const privateMode=user?.uid&&globalThis.WATFirebase.projectId==="wat-connect-staging"&&(teacher||transport);
 let pass,storedDraft;
 const vault=async()=>{const {homeworkVault}=await import("./wat-nour-office-queue.mjs");return homeworkVault(user.uid,context,()=>live()&&box.open&&globalThis.WATFirebase.auth.currentUser===user)};
 if(privateMode){
  const label=node(box,"label",tr("Phrase locale de 12 caractères minimum, distincte du mot de passe","Separate local passphrase, at least 12 characters","عبارة محلية مستقلة من 12 حرفًا على الأقل"));
  pass=node(label,"input");pass.type="password";pass.autocomplete="new-password";pass.maxLength=1024;
  node(box,"p",tr("Une sauvegarde chiffrée par contexte. Lecture limitée à 24 h. Nettoyage des brouillons à la connexion. Les envois non confirmés sont conservés. Appareil de confiance uniquement.","One encrypted entry per context. Readable for 24 h. Expired drafts clear at sign-in. Unconfirmed sends are retained. Trusted devices only.","قراءة لمدة 24 ساعة. تُحذف المسودات المنتهية عند الدخول وتُحفظ الإرسالات غير المؤكدة."));
 }
 const available=transport&&typeof transport.list==="function"&&typeof transport.send==="function";
 const notice=tr("Aucune remise distante activée. Les travaux personnels restent privés.","Remote submissions are disabled. Personal work stays private.","التسليم عن بعد غير مفعّل. تبقى أعمالك الشخصية خاصة.");
 const failure=tr("Accès non confirmé. Actualisez avant toute autre action.","Access not confirmed. Refresh before continuing.","لم يتم تأكيد الوصول. حدّث الصفحة.");
 if(!available)status.textContent=notice;
 const retry=action(box,tr("Réessayer le même envoi","Retry the same submission","إعادة محاولة الإرسال نفسه"),()=>{
  if(pending&&!busy)refresh(pending);
 });
 retry.hidden=true;
 let generation=0,busy=false,pending=null;
 const valid=t=>live()&&box.open&&generation===t;
 // Le brouillon privé est séparé de la file de commandes et du brouillon de consigne.
 function privateCopy(card,item,text,agree=null){
  if(!privateMode||typeof item.scope!=="string"||!item.scope)return;
  const ticket=generation;
  const current=()=>valid(ticket)&&card.isConnected&&globalThis.WATFirebase.auth.currentUser===user;
  const draftContext={...context,privateItem:[item.scope,item.id,item.lecon,item.etat,item.consigne]};
  let prior,locked=false;
  const info=node(card,"p",tr("Brouillon privé de 24 h. Ni la note ni le consentement ne sont enregistrés.","Private draft for 24 hours. Grade and consent are not saved.","مسودة خاصة لمدة ٢٤ ساعة دون الدرجة أو الموافقة."));
  info.setAttribute("role","status");
  function local(label,op){
   action(card,label,async()=>{
    if(locked||busy||!current())return;
    locked=true;
    try{
     const {homeworkVault}=await import("./wat-nour-office-queue.mjs");
     const v=await homeworkVault(user.uid,draftContext,current);
     if(!current())return;
     const phrase=pass.value;pass.value="";
     if(op==="save"){
      if(!text.value.trim())throw Error();
      const c={op:"draft",cle:crypto.randomUUID(),consigne:text.value};
      await v.save(c,phrase,prior);
      if(!current())return;
      prior=c.cle;info.textContent=tr("Copie locale chiffrée, sans envoi.","Encrypted locally, not sent.","حُفظت محلياً دون إرسال.");
     }else{
      const c=await v.restore(phrase);
      if(!current()||c.op!=="draft")return;
      if(op==="read"){
       if(text.value&&text.value!==c.consigne&&!confirm(tr("Remplacer le texte affiché ?","Replace displayed text?","استبدال النص الحالي؟")))return;
       text.value=c.consigne;prior=c.cle;
       if(agree)agree.checked=false;else card.querySelector("input[type=number]").value="";
       info.textContent=tr("Relisez avant l’envoi.","Review before sending.","راجع قبل الإرسال.");
      }else if(prior===c.cle&&confirm(tr("Effacer le brouillon local relu ?","Delete the reviewed local draft?","حذف المسودة المحلية المقروءة؟"))){
       await v.forget(prior);prior=undefined;
       if(current())info.textContent=tr("Brouillon local retiré.","Local draft removed.","حُذفت المسودة المحلية.");
      }else if(prior!==c.cle)throw Error();
     }
    }catch{if(current())info.textContent=tr("Vérifiez la phrase et relisez la dernière sauvegarde avant remplacement.","Check the passphrase and load the latest draft before replacement.","تحقق من العبارة واستعد آخر مسودة قبل الاستبدال.")}
    finally{locked=false}
   });
  }
  local(tr("Chiffrer ce brouillon","Encrypt draft","تشفير المسودة"),"save");
  local(tr("Relire ce brouillon","Load draft","قراءة المسودة"),"read");
  local(tr("Effacer ce brouillon","Delete draft","حذف المسودة"),"delete");
 }
 async function refresh(command,prior){
  if(!available||busy||!live()||!box.open)return;
  if(pending&&command!==pending)return;
  busy=true;retry.hidden=true;work.inert=true;
  const ticket=++generation;
  try{
   if(command){
    pending=Object.freeze({...command});
    if(privateMode&&pass.value.trim().length<12){status.textContent=tr("Saisissez la phrase locale.","Enter the local passphrase.","أدخل العبارة المحلية.");pending=null;return}
    const receipt=privateMode?await (await vault()).send(pending,pass.value,transport,prior):await transport.send(context,pending);
    if(pass)pass.value="";
    if(!valid(ticket))return;
    if(!receipt||receipt.cle!==command.cle||!recordPattern.test(receipt.id)||command.id&&receipt.id!==command.id)throw Error();
   }
   pending=null;
   const result=await transport.list(context);
   if(!valid(ticket))return;
   if(!Array.isArray(result?.items)||!Array.isArray(result?.actions))throw Error();
   storedDraft=null;work.replaceChildren();
   status.textContent=tr("Registre actualisé","Register updated","تم التحديث");
   if(teacher&&result.actions.includes("attribuer"))prepare(true);
   for(const item of result.items){
    if(typeof item.id!=="string"||!recordPattern.test(item.id)||!Array.isArray(item.actions))throw Error();
    const card=node(work,"section");
    if(["1","2","7"].includes(item.lecon))node(card,"p",tr("Leçon ","Lesson ","الدرس ")+item.lecon);
    node(card,"h4",item.consigne);
    if(!teacher&&typeof revise==="function"&&["1","2","7"].includes(item.lecon))
     action(card,tr("Réviser cette leçon","Review this lesson","مراجعة الدرس"),()=>revise(Number(item.lecon)));
    node(card,"p",[tr("À remettre","To submit","للتسليم"),tr("Copie remise","Submitted","تم التسليم"),tr("À publier","Awaiting publication","بانتظار النشر"),tr("Résultat publié","Published","نُشرت النتيجة")][item.etat]);
    const submit=(op,body)=>refresh({op,id:item.id,...(item.scope?{scope:item.scope}:{}),...body,cle:crypto.randomUUID()});
    if(!teacher&&item.etat===0&&item.actions.includes("remettre")){
     const text=edit(card,tr("Copie à remettre","Submission","نسخة للتسليم"),4000);
     const agree=node(node(card,"label",tr("Je partage uniquement cette copie.","Share only this copy.","أشارك هذه النسخة فقط.")),"input");
     agree.type="checkbox";privateCopy(card,item,text,agree);
     action(card,tr("Remettre","Submit","تسليم"),()=>{
      if(text.value.trim()&&agree.checked)submit("remettre",{texte:text.value,accord:true});
     });
    }
    if(item.etat>=1)node(card,"p",item.texte);
    if(teacher&&item.etat===1&&item.actions.includes("corriger")){
     const feedback=edit(card,tr("Correction","Feedback","تصحيح"),2000);
     const grade=node(node(card,"label",tr("Note sur 20","Grade out of 20","الدرجة من 20")),"input");
     privateCopy(card,item,feedback);
     grade.type="number";grade.min=0;grade.max=20;grade.required=true;
     action(card,tr("Enregistrer la correction","Save feedback","حفظ التصحيح"),()=>{
      if(grade.reportValidity()&&feedback.value.trim())submit("corriger",{retour:feedback.value,note:grade.valueAsNumber});
     });
    }
    if(item.etat===3||teacher&&item.etat===2){
     node(card,"p",item.retour);node(card,"p",item.note+" / 20");
    }
    if(teacher&&item.etat===2&&item.actions.includes("publier"))
     action(card,tr("Publier à l’apprenant","Publish to learner","نشر للمتعلم"),()=>submit("publier",{}));
   }
  }catch(error){
   if(valid(ticket)){
    work.replaceChildren();
    if(privateMode&&pending){
     pending=null;pass.value="";
     status.textContent=tr("Envoi non confirmé. Vérifiez la phrase et reprenez la sauvegarde avant un nouvel envoi.","Unconfirmed. Check your passphrase and resume before sending again.","تحقق من العبارة واستأنف الحفظ قبل الإرسال.");
    }else if(pending&&(navigator.onLine===false||error.retry===true)){
     retry.hidden=false;
     status.textContent=tr("Envoi incertain. Gardez cette fenêtre ouverte. Réessayez après reconnexion ou fermez pour oublier la copie locale.","Delivery uncertain. Keep this window open. Retry online or close to forget the local copy.","الإرسال غير مؤكد. أعد المحاولة عند الاتصال أو أغلق النافذة لنسيان النسخة المحلية.");
    }else{pending=null;status.textContent=failure}
   }
  }finally{if(generation===ticket){busy=false;work.inert=false}}
 }
 if(privateMode&&available)action(box,tr("Reprendre l’envoi chiffré","Resume encrypted submission","استئناف الإرسال المشفر"),async()=>{
  if(busy||!box.open)return;
  try{
   const c=await (await vault()).restore(pass.value);
   if(!["attribuer","remettre","corriger","publier"].includes(c.op))throw Error();
   if(live()&&box.open&&confirm(tr("Renvoyer la même opération ?","Retry the same action?","إعادة نفس العملية؟")))await refresh(c);
  }catch{status.textContent=failure}
 });
 function prepare(mayAssign){
  const prompt=edit(work,tr("Consigne sans donnée personnelle","Instruction without personal data","التعليمات دون بيانات شخصية"),1000);
  const preview=node(work,"p");
  if(privateMode){
   const run=(name,fn)=>action(work,name,async b=>{
    b.disabled=true;
    try{await fn(await vault());if(pass)pass.value=""}
    catch{preview.textContent=tr("Opération refusée. Vérifiez la phrase ou reprenez le brouillon existant.","Check the passphrase or resume the existing draft.","تحقق من العبارة أو استعد المسودة.")}
    finally{b.disabled=false}
   });
   run(tr("Conserver la consigne chiffrée","Save encrypted instructions","حفظ مشفر"),async v=>{
    if(!prompt.value.trim())throw Error();
    const c={op:"draft",cle:crypto.randomUUID(),consigne:prompt.value};
    const prior=storedDraft||undefined;
    if(prior&&!confirm(tr("Remplacer votre consigne locale par cette révision ?","Replace local instructions with this revision?","استبدال التعليمات المحلية بهذه المراجعة؟")))return;
    await v.save(c,pass.value,prior);if(!prompt.isConnected||!live())return;storedDraft=c.cle;preview.textContent=tr("Consigne chiffrée sur cet appareil.","Encrypted on this device.","تم حفظها على هذا الجهاز.");
   });
   const version=node(node(work,"label",tr("Version locale à relire","Local version to review","الإصدار المحلي للمراجعة")),"select");
   for(const title of [tr("Dernière","Latest","الأحدث"),tr("Précédente","Previous","السابق"),tr("Deux versions en arrière","Two versions back","قبل إصدارين")]){
    version.add(new Option(title,String(version.length)));
   }
   run(tr("Restaurer la consigne","Restore instructions","استعادة التعليمات"),async v=>{
    const c=await v.restore(pass.value,Number(version.value));
    if(!live()||!prompt.isConnected||c.op!=="draft"||prompt.value&&!confirm(tr("Remplacer la saisie ?","Replace your entry?","استبدال الإدخال؟")))throw Error();
    storedDraft=c.cle;prompt.value=c.consigne;
    preview.textContent=tr("Version relue. Enregistrez pour créer une nouvelle révision.","Version loaded. Save to create a revision.","تمت القراءة. احفظ لإنشاء مراجعة جديدة.");
   });
   run(tr("Effacer la sauvegarde locale","Delete local backup","حذف الحفظ المحلي"),async v=>{
    const c=await v.restore(pass.value);
    if(c.op==="draft"&&c.cle===storedDraft&&confirm(tr("Effacer toutes les versions locales de cette consigne ?","Delete all local versions of these instructions?","حذف جميع النسخ المحلية لهذه التعليمات؟"))){
     await v.forget(c.cle);storedDraft=null;preview.textContent=tr("Sauvegarde retirée.","Backup removed.","تم الحذف.");
    }
   });
  }
  action(work,tr("Télécharger la consigne","Download instructions","تنزيل التعليمات"),()=>{
   if(!prompt.value.trim())return;
   const body=title+"\n\n"+prompt.value.trim()+"\n\n"+"/nour-al-hidaya#revision-"+lesson;
   const a=document.createElement("a"),url=URL.createObjectURL(new Blob([body],{type:"text/plain;charset=utf-8"}));
   a.href=url;a.download="Nour-consigne-"+lesson+".txt";a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
   preview.textContent=tr("Consigne locale, sans attribution.","Local instructions only, no assignment.","تعليمات محلية دون إسناد.");
  });
  if(!mayAssign)action(work,tr("Copier la consigne et le lien de révision","Copy instructions and revision link","نسخ التعليمات ورابط المراجعة"),async()=>{
  if(!prompt.value.trim())return;
  try{
   const target=new URL("/nour-al-hidaya#revision-"+lesson,location.origin);
   if(target.protocol!=="https:")throw Error();
   await navigator.clipboard.writeText(title+"\n\n"+prompt.value.trim()+"\n\n"+target.href);
   if(live()&&preview.isConnected)preview.textContent=tr("Consigne copiée, sans attribution.","Copied without assignment.","تم النسخ دون إسناد.");
  }catch{if(live()&&preview.isConnected)preview.textContent=tr("Utilisez le téléchargement.","Use the download.","استخدم التنزيل.")}
 });
 if(mayAssign)action(work,tr("Attribuer","Assign","إسناد"),()=>{
   if(prompt.value.trim()&&(!storedDraft||confirm(tr("Transformer cette révision en attribution et l’envoyer ?","Convert this revision to an assignment and send it?","تحويل هذه المراجعة إلى واجب وإرساله؟"))))refresh({op:"attribuer",cle:crypto.randomUUID(),consigne:prompt.value.trim(),lecon:lesson,groupe:context.group,eleve:context.enrollment},storedDraft||undefined);
  });
 }
 box.ontoggle=()=>{
  if(!box.open){if(pass)pass.value="";storedDraft=null;generation++;busy=false;pending=null;retry.hidden=true;work.inert=false;work.replaceChildren();return}
  if(available)refresh();
  else if(teacher&&!work.childElementCount)prepare(false);
 };
 if(available)action(box,tr("Actualiser les devoirs","Refresh assignments","تحديث الواجبات"),()=>refresh());
}
