(() => {
  "use strict";
  const el=id=>document.getElementById(id), html=document.documentElement;
  let lang="fr", epoch=0, stop;
  try { lang=localStorage.getItem("wat-v9-language")||lang } catch {}
  if(!["fr","en","ar"].includes(lang))lang="fr";
  html.lang=lang; html.dir=lang==="ar"?"rtl":"ltr";
  const tr=(fr,en,ar)=>({fr,en,ar})[lang];
  const action=id=>document.querySelector('[data-action="'+id+'"]');
  const entry=document.querySelector(".wat-entry"), login=el("connexion");
  const access=action("access9"), site=action("v23:site");
  site.onclick=()=>location.assign("site-institutionnel.html");
  site.title=site.ariaLabel=tr("Découvrir l’ONG","Discover WAT","اكتشف المنظمة");
  access.title=access.ariaLabel=tr("Contraste élevé","High contrast","تباين عالٍ");
  function contrast(high){
    html.dataset.contrast=high?"high":"normal";
    access.setAttribute("aria-pressed",String(high));
  }
  try {contrast(localStorage.getItem("wat-contrast")==="high")}catch{contrast(false)}
  access.onclick=()=>{
    contrast(html.dataset.contrast!=="high");
    try{localStorage.setItem("wat-contrast",html.dataset.contrast)}catch{}
  };
  for(const key of ["fr","en","ar"]){
    const b=action("lang:"+key);
    b.setAttribute("aria-pressed",String(lang===key));
    b.onclick=()=>{if(lang!==key&&(!el("writing").querySelector("form:not([hidden])")||confirm(tr("Changer de langue efface le brouillon. Continuer ?","Changing language discards the draft. Continue?","تغيير اللغة يمسح المسودة. هل تريد المتابعة؟"))))try{localStorage.setItem("wat-v9-language",key);location.reload()}catch{b.disabled=true}};
  }
  document.querySelector(".wat-entry-langs").ariaLabel=tr("Langue","Language","اللغة");
  document.querySelector(".wat-entry-sub").textContent=tr("Siège numérique institutionnel","Institutional digital headquarters","المقر الرقمي المؤسسي");
  document.querySelector(".wat-entry-mission").textContent=tr("Éduquer – Servir – Préserver","Educate – Serve – Preserve","نُعلّم – نخدم – نحافظ");
  action("go:login").lastChild.textContent=tr("Se connecter","Sign in","تسجيل الدخول");
  login.querySelector("h1").textContent=tr("Espace membre WAT","WAT member area","فضاء أعضاء WAT");
  el("find").ariaLabel=el("find").placeholder=tr("Rechercher un module","Find a module","البحث عن وحدة");
  function route(){
    const auth=location.hash==="#connexion";
    html.dataset.watEntry=!auth&&el("workspace").hidden?"yes":"no";
    entry.hidden=auth; login.hidden=!auth;
    el("brand").hidden=!auth&&el("workspace").hidden;
    site.hidden=!el("brand").hidden;
  }
  action("go:login").onclick=()=>{location.hash="connexion";route();el("email").focus()};
  el("brand").onclick=()=>{if(el("workspace").hidden)location.hash="";else el("find").focus()};
  window.addEventListener("hashchange",route);route();
  const splash=el("splash");
  if(!location.hash&&!matchMedia("(prefers-reduced-motion: reduce)").matches){
    splash.hidden=false;
    const end=()=>{splash.hidden=true;splash.querySelector("img").removeAttribute("src")};
    const img=splash.querySelector("img");img.onerror=end;img.src="wat-launch.webp";
    el("skip").onclick=end;el("skip").textContent=tr("Passer","Skip","تخطي");
    setTimeout(end,2400);
  }
  function drawer(open){
    el("sidebar").classList.toggle("open",open);
    el("overlay").classList.toggle("open",open);
    el("drawer").setAttribute("aria-expanded",String(open));
  }
  el("drawer").onclick=()=>{
    if(matchMedia("(min-width:1024px)").matches){
      html.dataset.compact=html.dataset.compact==="yes"?"no":"yes";
      el("drawer").setAttribute("aria-expanded",String(html.dataset.compact!=="yes"));
    }else drawer(!el("sidebar").classList.contains("open"));
  };
  el("overlay").onclick=()=>drawer(false);
  document.addEventListener("keydown",e=>{if(e.key==="Escape")drawer(false)});
  el("find").oninput=()=>{
    const query=el("find").value.trim().toLocaleLowerCase();
    for(const n of document.querySelectorAll("#modules a,#links a"))n.hidden=!n.textContent.toLocaleLowerCase().includes(query);
  };
  function reset(){
    el("writing").hidden=true;
    el("writing").replaceChildren();
    ++epoch;stop?.();stop=null;drawer(false);el("drawer").hidden=true;
    for(const key of ["links","counts","heading","modules","welcome","accountType"])el(key).replaceChildren();
    el("find").value="";el("workspace").hidden=true;route();
  }
  function link(title,status,url){
    for(const id of ["modules","links"]){
      const a=document.createElement("a");a.href=url;a.className=id==="modules"?"navbtn":"btn ghost";
      a.textContent=id==="modules"?title:status;el(id).append(a);
    }
  }
  function show(user,staff){
    const stamp=epoch;
    route();el("drawer").hidden=false;
    html.dataset.compact="no";
    el("drawer").setAttribute("aria-expanded",String(matchMedia("(min-width:1024px)").matches));
    el("welcome").textContent=user.displayName||user.email?.split("@")[0]||"WAT";
    const title=staff?.role==="president"?tr("Présidence","Presidency","الرئاسة"):tr("Mon espace","My workspace","فضائي");
    el("heading").textContent=tr("Tableau de bord — ","Dashboard — ","لوحة المتابعة — ")+title;
    if(lang!=="fr")el("accountType").textContent=title;
    if(!staff)return;
    const scopes=Array.isArray(staff.scopes)?staff.scopes:[];
    const current=()=>epoch===stamp&&WATFirebase.auth.currentUser?.uid===user.uid;
    const hide=()=>{if(current()){reset();WATPilotage.clear();el("public").hidden=false;location.hash="connexion";el("message").hidden=false;el("message").textContent=tr("Accès à vérifier. Reconnectez-vous.","Check access. Sign in again.","تحقق من الصلاحيات وسجل الدخول مجددًا.")}};
    stop=WATFirebase.db.collection("staffAccess").doc(user.uid).onSnapshot({includeMetadataChanges:true},s=>{
      const data=s.data();
      if(s.metadata.hasPendingWrites||(!s.metadata.fromCache&&(data?.active!==true||data.role!==staff.role||!scopes.every(k=>data.scopes?.includes(k)))))hide();
    },hide);
    if(staff.role==="president")compose(user,current,hide);
    for(const [name,page,label] of [
      ["projects","projets",tr("Projets","Projects","المشاريع")],
      ["activities","activites",tr("Activités","Activities","الأنشطة")],
      ["programs","programmes",tr("Programmes","Programmes","البرامج")],
      ["volunteers","club-khuddam",tr("Volontaires","Volunteers","المتطوعون")]]){
      if(!scopes.includes(name+".read")&&!scopes.includes(name+".manage"))continue;
      const card=document.createElement("a"),caption=document.createElement("span"),number=document.createElement("strong");
      card.href=page+".html";card.className="kpi kpi-link5";caption.className="klabel";caption.textContent=label;
      number.className="kvalue";number.textContent="…";card.append(caption,number);el("counts").append(card);
      WATFirebase.db.collection(name).limit(201).get({source:"server"}).then(s=>{
        if(current())number.textContent=s.metadata.fromCache||s.metadata.hasPendingWrites?"—":s.size>200?tr("Plus de 200","Over 200","أكثر من ٢٠٠"):s.size.toLocaleString(lang);
      }).catch(()=>{if(current())number.textContent="—"});
    }
  }
  const templates={fr:[['lettre','Lettre administrative','Madame, Monsieur,\n\n[Présenter l’objet et le contexte.]\n\n[Préciser la demande ou la décision attendue.]\n\nVeuillez agréer, Madame, Monsieur, l’expression de nos salutations distinguées.'],['invitation','Invitation','Madame, Monsieur,\n\nNous avons l’honneur de vous inviter à [activité], le [date] à [heure], à [lieu].\n\n[Préciser les modalités de participation.]\n\nVeuillez agréer nos salutations distinguées.'],['note','Note de service','Contexte :\n\nInstructions :\n\nResponsables :\n\nÉchéance :\n\nSuivi :'],['rapport','Rapport','1. Objet et contexte\n\n2. Activités réalisées\n\n3. Résultats et difficultés\n\n4. Recommandations et suites'],['pv','Procès-verbal','Date et lieu :\nParticipants :\nOrdre du jour :\n\nDéroulement :\n\nDécisions et échéances :']],en:[['lettre','Administrative letter','Dear Sir or Madam,\n\n[State the subject and context.]\n\n[Specify the request or expected decision.]\n\nYours faithfully,'],['invitation','Invitation','Dear Sir or Madam,\n\nWe invite you to [event] on [date] at [time], [venue].\n\n[Participation details.]\n\nYours faithfully,'],['note','Internal memo','Context:\n\nInstructions:\n\nResponsible staff:\n\nDeadline:\n\nFollow-up:'],['rapport','Report','1. Purpose and context\n\n2. Activities\n\n3. Results and challenges\n\n4. Recommendations'],['pv','Minutes','Date and venue:\nAttendees:\nAgenda:\n\nDiscussion:\n\nDecisions and deadlines:']],ar:[['lettre','رسالة إدارية','السيد / السيدة المحترمة،\n\n[الموضوع والسياق]\n\n[الطلب أو القرار المنتظر]\n\nوتفضلوا بقبول فائق الاحترام.'],['invitation','دعوة','السيد / السيدة المحترمة،\n\nندعوكم إلى [النشاط] بتاريخ [التاريخ] في [المكان].\n\n[تفاصيل المشاركة]\n\nمع خالص الاحترام.'],['note','مذكرة داخلية','السياق:\n\nالتعليمات:\n\nالمسؤولون:\n\nالموعد النهائي:\n\nالمتابعة:'],['rapport','تقرير','١. الهدف والسياق\n\n٢. الأنشطة\n\n٣. النتائج والصعوبات\n\n٤. التوصيات'],['pv','محضر','التاريخ والمكان:\nالحضور:\nجدول الأعمال:\n\nالمناقشة:\n\nالقرارات والمواعيد:']]};
  function compose(user,current,hide){
    const root=el("writing");
    root.hidden=false;
    const add=(parent,tag,text,cls)=>{
      const n=document.createElement(tag);
      if(cls)n.className=cls;
      n.textContent=text;
      parent.append(n);
      return n;
    };
    const bar=add(root,"div","","wat24-compose");
    add(bar,"h2",tr("Rédiger","Write","تحرير"));
    const actions=add(bar,"div","","wat24-compose-actions");
    const form=add(root,"form","","panel");
    form.hidden=true;
    const draft=tr("Brouillon local • sans transmission ni archivage","Local draft • no sending or archiving","مسودة محلية دون إرسال أو أرشفة");
    const heading=add(form,"h3","");
    add(form,"p",draft);
    function field(label,tag="input"){
      const box=add(form,"label",label);
      const input=add(box,tag,"");
      input.required=true;
      input.dir="auto";
      input.autocomplete="off";
      return input;
    }
    const to=field(tr("Destinataire ou service","Recipient or department","المستلم أو القسم"));
    const subject=field(tr("Objet","Subject","الموضوع"));
    const body=field(tr("Texte","Text","النص"),"textarea");
    body.rows=10;
    let kind,initial;
    for(const [key,name,model] of templates[lang]){
      const btn=add(actions,"button",name,"btn ghost");
      btn.onclick=()=>{
        if(kind!==key){
          if(kind&&(to.value||subject.value||body.value!==initial)&&!confirm(tr("Remplacer le brouillon ?","Replace draft?","استبدال المسودة؟")))return;
          form.reset();kind=key;initial=body.value=model;heading.textContent=name;
        }
        form.hidden=false;to.focus();
      };
    }
    const download=add(form,"button",tr("Télécharger le brouillon (.txt)","Download draft (.txt)","تنزيل المسودة (.txt)"),"btn");
    const status=add(form,"p",""); status.setAttribute("role","status");
    form.onsubmit=async e=>{
      e.preventDefault();
      if(!current()||download.disabled)return;
      download.disabled=true;status.textContent="";
      try{
        const snap=await WATFirebase.db.collection("staffAccess").doc(user.uid).get({source:"server"});
        if(!current())return;
        if(snap.metadata.fromCache||snap.metadata.hasPendingWrites||snap.data()?.active!==true||snap.data()?.role!=="president")return hide();
        const content=[draft,heading.textContent,to.value,subject.value,body.value].join("\r\n\r\n");
        const a=document.createElement("a");
        a.download="WAT-"+kind+"-"+lang+".txt";
        const url=URL.createObjectURL(new Blob(["\uFEFF",content],{type:"text/plain;charset=utf-8"}));
        a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
      }catch{status.textContent=tr("Vérification impossible. Réessayez en ligne.","Cannot verify access. Retry online.","تعذر التحقق. أعد المحاولة عند الاتصال.")}
      finally{download.disabled=false}
    };
  }
  window.WATSpace={show,reset,link};
})();
