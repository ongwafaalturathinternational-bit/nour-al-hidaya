// Les droits sont décidés par la transaction serveur, jamais par le formulaire.
const copy={
 fr:["Édition institutionnelle","Référence (8 à 80 lettres latines, chiffres ou tirets)","Lire","Révision à consulter","Date","Type","Programme","Titre","Texte","Brouillon","Soumettre","Approuver","Publier","Archiver","Restaurer en brouillon","Service de recette indisponible","Accès refusé","Conflit de version ou transition impossible. Relire la fiche.","Relire la version enregistrée avant de poursuivre.","Révision","Référence inconnue","En revue","Approuvée","Publiée","Archivée","Actualité","Partenariat","Volontariat","Confirmer cette action sur la révision affichée ?","Utilisez uniquement des données fictives.","Nouvelle fiche","Vérifiez les champs.","Abandonner les modifications locales ?"],
 en:["Institutional publishing","Reference (8–80 Latin letters, digits or hyphens)","Load","Revision to view","Date","Type","Programme","Title","Text","Draft","Submit","Approve","Publish","Archive","Restore as draft","Staging service unavailable","Access denied","Version conflict or invalid transition. Reload the record.","Reload the saved version before continuing.","Revision","Unknown reference","In review","Approved","Published","Archived","News","Partnership","Volunteering","Confirm action on the displayed revision?","Use fictional data only.","New record","Check the fields.","Discard local edits?"],
 ar:["إدارة النشر المؤسسي","المرجع (٨–٨٠ حرفًا لاتينيًا أو رقمًا أو شرطة)","عرض","رقم النسخة المطلوبة","التاريخ","النوع","البرنامج","العنوان","النص","مسودة","إرسال للمراجعة","اعتماد","نشر","أرشفة","استعادة كمسودة","خدمة الاختبار غير متاحة","الوصول مرفوض","تعارض أو انتقال غير ممكن. أعد تحميل السجل.","أعد تحميل النسخة المحفوظة قبل المتابعة.","النسخة","مرجع غير معروف","قيد المراجعة","معتمدة","منشورة","مؤرشفة","خبر","شراكة","تطوع","تأكيد الإجراء على النسخة المعروضة؟","استخدم بيانات وهمية فقط.","سجل جديد","تحقق من الحقول.","تجاهل التعديلات المحلية؟"]
};
const languageNames={fr:"Français",en:"English",ar:"العربية"};
const types={news:25,partnership:26,volunteer:27,programme:6};
const states={draft:9,submitted:21,approved:22,published:23,archived:24};

export async function requestEdition({session,user,check,send=fetch,current},cmd){
  const valid=()=>current() && session.auth.currentUser===user && user?.emailVerified===true &&
    session.environment==="staging" && session.projectId==="wat-connect-staging";
  if(!valid() || (await session.probeWebAppCheck?.())?.status!=="verified" || !valid()) throw Error("unavailable");
  const [id,app]=await Promise.all([user.getIdToken(),check()]);
  if(!valid() || !id || !app?.token) throw Error("session");
  const r=await send("/api/editorial/manage",{method:"POST",cache:"no-store",credentials:"omit",redirect:"error",
    headers:{"Content-Type":"application/json",Authorization:"Bearer "+id,"X-Firebase-AppCheck":app.token},
    body:JSON.stringify(cmd)});
  if(!valid()) throw Error("session");
  if(!r.ok) return {status:r.status};
  const data=await r.json();
  if(!valid()||data.status!==200||!Number.isSafeInteger(data.revision)) throw Error("response");
  return data;
}

function mount(root,session,user,current){
  const node=(tag,parent,text="")=>{
    const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;
  };
  let lang="fr",record=null,busy=false,dirty=false;
  try{const l=localStorage.getItem("wat-v9-language");if(Object.prototype.hasOwnProperty.call(copy,l))lang=l}catch{}
  const labels=[];
  const label=(el,i)=>{labels.push([el,i]);return el};
  label(node("h2",root),0);
  const languages=node("select",root);
  languages.setAttribute("aria-label","Français / English / العربية");
  for(const [k,v] of Object.entries(languageNames))node("option",languages,v).value=k;
  languages.value=lang;
  label(node("p",root),29);
  const message=node("p",root);message.setAttribute("role","status");
  const form=node("form",root);form.autocomplete="off";form.onsubmit=e=>e.preventDefault();
  const field=(k,tag="input",type="text")=>{
    const wrap=node("label",form);label(node("span",wrap),k);
    const e=node(tag,wrap);if(tag==="input")e.type=type;
    if(tag==="textarea"){e.rows=4;e.style.width="100%"}
    e.required=true;return e;
  };
  const ref=field(1);ref.pattern="[A-Za-z0-9\\-]{8,80}";ref.dir="ltr";
  const version=field(3,"input","number");version.min="1";version.required=false;
  const button=(action,i)=>{
    const b=label(node("button",form),i);b.type="button";b.style.margin="6px";
    b.onclick=()=>run(action);return b;
  };
  button("read",2);button("clear",30);
  const date=field(4,"input","date"),type=field(5,"select"),programme=field(6,"select");
  for(const [k,i] of Object.entries(types))label(node("option",type),i).value=k;
  for(const k of ["nour-al-hidaya","ramadan-solidaire","tabaski","soutien-scolaire","sante-communautaire","seminaire-jeunes-filles","couture"])node("option",programme,k).value=k;
  const fields={};
  for(const [k,name] of Object.entries(languageNames)){
    node("h3",form,name);fields[k]={title:field(7),body:field(8,"textarea")};
    for(const [key,e] of Object.entries(fields[k])){e.lang=k;e.dir=k==="ar"?"rtl":"ltr";e.maxLength=key==="title"?120:2500}
  }
  const actions=["draft","submit","approve","publish","archive","restore"];
  actions.forEach((a,i)=>button(a,9+i));
  const refresh=()=>{
    root.lang=lang;root.dir=lang==="ar"?"rtl":"ltr";
    for(const [el,i] of labels)el.textContent=copy[lang][i];
    programme.disabled=type.value!=="programme";
    message.textContent=record?copy[lang][19]+" "+record.revision+" · "+copy[lang][states[record.state]]:"";
  };
  languages.onchange=()=>{lang=languages.value;try{localStorage.setItem("wat-v9-language",lang)}catch{}refresh()};
  form.oninput=e=>{if(![ref,version].includes(e.target))dirty=true;refresh()};
  function display(data){
    record=data;dirty=false;ref.value=data.id;version.value=data.revision;
    const c=data.content;date.value=c.date;type.value=c.type;programme.value=c.programme||"nour-al-hidaya";
    for(const l in fields)for(const k in fields[l])fields[l][k].value=c[k][l];
    refresh();
  }
  async function run(action){
    if(busy||!current())return;
    const t=copy[lang],fail=i=>message.textContent=t[i];
    if(["clear","read"].includes(action)&&dirty&&!confirm(t[32]))return;
    if(action==="clear"){form.reset();record=null;dirty=false;refresh();return}
    if(!ref.reportValidity()||!version.reportValidity())return;
    const id=ref.value;
    let cmd={id,action,expected:record?.current??0};
    if(action==="read")cmd={id,action,...(version.value?{revision:Number(version.value)}:{})};
    else {
      if((record&&record.id!==id)||Number(version.value)!==(record?.revision??0))return fail(18);
      if(action==="draft"){
        if(!form.reportValidity()||(record&&record.current!==record.revision))return fail(31);
        const content={date:date.value,type:type.value,programme:programme.disabled?"":programme.value,title:{},body:{}};
        for(const l in fields)for(const k in fields[l])content[k][l]=fields[l][k].value.trim();
        cmd.content=content;
      }else{
        if(!record||dirty)return fail(18);
        if(action==="restore")cmd.source=record.revision;
        else if(record.current!==record.revision)return fail(18);
        if(!confirm(t[28]))return;
      }
    }
    busy=true;form.inert=true;
    try{
      const data=await requestEdition({session,user,current,check:()=>window.firebase.appCheck().getToken()},cmd);
      if(!current())return;
      if(data.status!==200){
        if([401,403].includes(data.status)){form.reset();dirty=false;record=null}
        return fail(({400:31,401:16,403:16,404:20,409:17})[data.status]??15);
      }
      if(action==="read")display(data);
      else{record=null;dirty=false;form.reset();ref.value=id;version.value=data.revision;refresh();fail(18)}
    }catch{if(current())fail(15)}finally{busy=false;form.inert=false}
  }
  refresh();
}

if(typeof document!=="undefined"){
  const root=document.getElementById("wat-edition"),session=window.WATFirebase;
  let epoch=0;
  if(root&&session?.ready&&session.environment==="staging"){
    const clear=()=>{epoch++;root.replaceChildren();root.hidden=true};
    session.auth.onAuthStateChanged(user=>{
      clear();if(!user?.emailVerified)return;
      const n=epoch;
      root.hidden=false;
      mount(root,session,user,()=>epoch===n&&session.auth.currentUser===user);
    });
    window.addEventListener("pagehide",clear);
    window.addEventListener("pageshow",event=>{if(event.persisted)location.reload()});
  }
}
