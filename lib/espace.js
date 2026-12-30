(() => {
  "use strict";
  const el=id=>document.getElementById(id), html=document.documentElement;
  let lang="fr", epoch=0, stop;
  try { lang=localStorage.getItem("wat-v9-language")||lang } catch {}
  if(!["fr","en","ar"].includes(lang))lang="fr";
  html.lang=lang; html.dir=lang==="ar"?"rtl":"ltr";
  const tr=(fr,en,ar)=>({fr,en,ar})[lang];
  const localized=new Map();
  function translation(node,key,render){
    const properties=localized.get(node)||new Map();
    const value=render();
    node[key]=value;
    properties.set(key,{value,render});
    localized.set(node,properties);
  }
  function setLanguage(key){
    if(!["fr","en","ar"].includes(key)||lang===key)return;
    lang=key;
    html.lang=lang;html.dir=lang==="ar"?"rtl":"ltr";
    for(const [node,properties] of localized){
      if(!node.isConnected){localized.delete(node);continue}
      for(const [property,binding] of properties){
        if(node[property]!==binding.value){properties.delete(property);continue}
        binding.value=node[property]=binding.render();
      }
    }
    for(const code of ["fr","en","ar"])action("lang:"+code).setAttribute("aria-pressed",String(lang===code));
    route();
    if(publicSearch.open)showSearchResults();
    if(!el("workspace").hidden&&calendarMonth)renderCalendar();
    document.dispatchEvent(new Event("wat-language-change"));
  }
  const action=id=>document.querySelector('[data-action="'+id+'"]');
  const entry=document.querySelector(".wat-entry"), login=el("connexion");
  const access=action("access9"), site=action("v23:site");
  site.onclick=()=>location.assign("site-institutionnel.html");
  translation(site,"title",()=>tr("Découvrir l’ONG","Discover WAT","اكتشف المنظمة"));
  translation(site,"ariaLabel",()=>tr("Découvrir l’ONG","Discover WAT","اكتشف المنظمة"));
  translation(access,"title",()=>tr("Contraste élevé","High contrast","تباين عالٍ"));
  translation(access,"ariaLabel",()=>tr("Contraste élevé","High contrast","تباين عالٍ"));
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
    b.onclick=()=>{
      try{localStorage.setItem("wat-v9-language",key)}catch{}
      setLanguage(key);
    };
  }
  window.addEventListener("storage",event=>{
    if(event.key==="wat-v9-language")setLanguage(event.newValue||"fr");
  });
  translation(document.querySelector(".wat-entry-langs"),"ariaLabel",()=>tr("Langue","Language","اللغة"));
  translation(document.querySelector(".wat-entry-sub"),"textContent",()=>tr("Siège numérique institutionnel","Institutional digital headquarters","المقر الرقمي المؤسسي"));
  translation(document.querySelector(".wat-entry-mission"),"textContent",()=>tr("Éduquer – Servir – Préserver","Educate – Serve – Preserve","نُعلّم – نخدم – نحافظ"));
  translation(action("go:login").lastChild,"textContent",()=>tr("Se connecter","Sign in","تسجيل الدخول"));
  translation(login.querySelector("h1"),"textContent",()=>tr("Espace membre WAT","WAT member area","فضاء أعضاء WAT"));
  translation(el("loginProfileLabel"),"textContent",()=>tr("Profil","Profile","الملف"));
  const profileOptions=el("loginProfile").options;
  translation(profileOptions[0],"textContent",()=>tr("Choisir un profil","Choose a profile","اختر ملفًا"));
  for(const option of Array.from(profileOptions).slice(1)){
    const fr=option.textContent;
    translation(option,"textContent",()=>tr(fr,option.dataset.en,option.dataset.ar));
  }
  const requestedRoles={pres:"president",sg:"secretaire_general",treasury:"responsable_financier",
    control:"controleur_financier",project:"responsable_projet",field:"agent",social:"agent_social",
    trainer:"formateur",learner:"apprenant",pedagogy:"administrateur_pedagogique",volunteer:"volontaire",
    docs:"documentation",stock:"responsable_stock",partners:"responsable_partenariats",
    islamicOrientation:"responsable_formation_islamique"};
  translation(el("loginProfileHelp"),"textContent",()=>tr("Espace souhaité. Le compte et les mandats vérifiés déterminent vos accès.","Requested workspace. Your account and verified mandates determine access.","المساحة المطلوبة. يحدد حسابك والتفويضات المتحقق منها صلاحياتك."));
  translation(el("loginEmailLabel"),"textContent",()=>tr("Adresse e-mail","Email address","عنوان البريد الإلكتروني"));
  translation(el("loginPasswordLabel"),"textContent",()=>tr("Mot de passe","Password","كلمة المرور"));
  function signInLabel(node){translation(node,"textContent",()=>tr("Se connecter","Sign in","تسجيل الدخول"))}
  signInLabel(el("loginButtonLabel"));
  translation(el("loginHomeLabel"),"textContent",()=>tr("Accueil","Home","الرئيسية"));
  translation(el("forgotButton"),"textContent",()=>tr("Mot de passe oublié ?","Forgot password?","هل نسيت كلمة المرور؟"));
  if(window.WAT_LOCAL_RECIPE===true&&location.hostname==="127.0.0.1"){
    const notice=el("loginEnvironment");
    translation(notice,"textContent",()=>tr("Recette locale · Utilisez le compte fictif fourni.","Local testing · Use the supplied test account.","اختبار محلي · استخدم الحساب التجريبي المقدم."));
    notice.hidden=false;
    el("forgotButton").hidden=true;
  }
  translation(el("find"),"ariaLabel",()=>tr("Rechercher un module","Find a module","البحث عن وحدة"));
  translation(el("find"),"placeholder",()=>tr("Rechercher un module","Find a module","البحث عن وحدة"));
  if(window.ResizeObserver)new ResizeObserver(()=>html.style.setProperty("--header-height",el("header").offsetHeight+"px")).observe(el("header"));
  translation(el("skipContent"),"textContent",()=>tr("Aller au contenu","Skip to content","تخطَّ إلى المحتوى"));
  translation(el("checkWebButton"),"textContent",()=>tr("Vérifier App Check","Verify App Check","تحقق من App Check"));
  el("skipContent").onclick=event=>{
    event.preventDefault();
    el(el("skipContent").hash.slice(1)).focus();
  };
  function route(){
    delete html.dataset.watDirectLogin;
    const guest=el("workspace").hidden,auth=guest&&location.hash==="#connexion";
    el("skipContent").href=guest?(auth?"#loginMain":"#entryMain"):"#main";
    el("loginMain").hidden=!auth;
    el("tools").classList.toggle("entryTools",guest&&!auth);
    action("profile").hidden=guest;
    action("search").hidden=false;
    if(guest){
      action("notifications").hidden=true;
      translation(el("context"),"textContent",()=>tr("Siège numérique","Digital headquarters","المقر الرقمي"));
    }
    el("context").hidden=guest&&!auth;
    html.dataset.surface11=guest?"entry":"work";
    html.dataset.watEntry=!auth&&el("workspace").hidden?"yes":"no";
    entry.hidden=auth; login.hidden=!auth;
    el("brand").hidden=!auth&&el("workspace").hidden;
    site.hidden=!el("brand").hidden;
  }
  action("go:login").onclick=()=>{location.hash="connexion";route();el("email").focus()};
  el("brand").onclick=()=>{if(el("workspace").hidden)location.hash="";else focus("main")};
  window.addEventListener("hashchange",route);route();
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
    for(const n of document.querySelectorAll("#modules a,#links a"))n.hidden=!(n.ariaLabel||n.textContent).toLocaleLowerCase().includes(query);
  };
  const unavailable=tr("Données indisponibles","Data unavailable","البيانات غير متاحة");
  const descriptions=[
    ()=>tr("Piloter les programmes, anticiper les échéances et suivre les décisions institutionnelles.", "Manage programmes, track deadlines and follow institutional decisions.", "إدارة البرامج ومتابعة المواعيد والقرارات المؤسسية."),
    ()=>tr("Registre des membres, personnel, gouvernance et accès institutionnels.", "Members, staff, governance and institutional access.", "سجل الأعضاء والموظفين والحوكمة والصلاحيات."),
    ()=>tr("Pilotage budgétaire, trésorerie, comptabilité et contrôle des opérations.", "Budget management, cash flow, accounting and transaction controls.", "إدارة الميزانية والسيولة والمحاسبة ومراقبة العمليات."),
    ()=>tr("Structurer les interventions par objectifs, jalons et résultats attendus.", "Plan interventions around objectives, milestones and expected results.", "تنظيم التدخلات حسب الأهداف والمراحل والنتائج المتوقعة."),
    ()=>tr("Planifier les activités, enregistrer la participation et suivre les missions de terrain.", "Plan activities, record attendance and monitor field assignments.", "تخطيط الأنشطة وتسجيل الحضور ومتابعة المهام الميدانية."),
    ()=>tr("Évaluer les besoins, instruire les demandes et assurer le suivi des aides.", "Assess needs, review requests and track assistance.", "تقييم الاحتياجات ودراسة الطلبات ومتابعة المساعدات."),
    ()=>tr("Apprendre, accompagner et piloter la formation coranique, arabe et islamique.", "Learn, teach and manage Quranic, Arabic and Islamic studies.", "التعلم والإشراف على تعليم القرآن والعربية والعلوم الإسلامية."),
    ()=>tr("Accueillir les volontaires, organiser les missions et suivre les engagements.", "Welcome volunteers, organise assignments and track commitments.", "استقبال المتطوعين وتنظيم المهام ومتابعة الالتزامات."),
    ()=>tr("Organiser le patrimoine documentaire, les réunions et la traçabilité des décisions.", "Manage documents, meetings and the decisions register.", "تنظيم الوثائق والاجتماعات وتتبع القرارات."),
    ()=>tr("Suivre les demandes d’achat, les entrées et sorties de stock et les biens de l’ONG.", "Track purchases, inventory movements and assets.", "متابعة المشتريات وحركة المخزون والممتلكات."),
    ()=>tr("Suivre les relations institutionnelles, les contributions et le calendrier éditorial.", "Manage partnerships, contributions and editorial schedules.", "متابعة الشراكات والمساهمات والتقويم التحريري.")
  ];
  const subjectByRole={"president": 0, "secretaire_general": 1, "responsable_financier": 2, "controleur_financier": 2, "responsable_projet": 3, "agent": 4, "agent_social": 5, "formateur": 6, "apprenant": 6, "administrateur_pedagogique": 6, "volontaire": 7, "documentation": 8, "responsable_stock": 9, "responsable_partenariats": 10, "responsable_formation_islamique": 6, "responsable_administratif": 1, "responsable_programme": 3};
  const labels={
    controleur_financier:()=>tr("Contrôle financier","Financial control","الرقابة المالية"),
    responsable_projet:()=>tr("Responsable de projet","Project manager","مسؤول المشروع"),
    agent_social:()=>tr("Agent social","Social worker","الأخصائي الاجتماعي"),
    administrateur_pedagogique:()=>tr("Administration pédagogique","Academic administration","الإدارة التربوية"),
    volontaire:()=>tr("Volontaire","Volunteer","متطوع"),
    documentation:()=>tr("Documentation","Documentation","التوثيق"),
    responsable_stock:()=>tr("Achats et stocks","Purchasing and inventory","المشتريات والمخزون"),
    responsable_partenariats:()=>tr("Partenariats et communication","Partnerships and communication","الشراكات والتواصل"),
    apprenant:()=>tr("Apprenant","Learner","متعلم"),
    president:()=>tr("Présidence","Presidency","الرئاسة"),
    responsable_administratif:()=>tr("Administration","Administration","الإدارة"),
    secretaire_general:()=>tr("Secrétariat général","General Secretariat","الأمانة العامة"),
    responsable_financier:()=>tr("Trésorerie et comptabilité","Treasury and accounting","الخزينة والمحاسبة"),
    administrateur_systeme:()=>tr("Administration système","System administration","إدارة النظام"),
    responsable_programme:()=>tr("Responsable de programme","Programme manager","مسؤول البرنامج"),
    coordonnateur:()=>tr("Coordination","Coordination","التنسيق"),
    formateur:()=>tr("Formateur","Instructor","المعلم"),
    agent:()=>tr("Agent de terrain","Field officer","الموظف الميداني"),
    commissaire_aux_comptes:()=>tr("Commissaire aux comptes","Auditor","مدقق الحسابات"),
    bureau:()=>tr("Bureau exécutif","Executive board","المكتب التنفيذي"),
    responsable_formation_islamique:()=>tr("Responsable formation islamique et orientations","Islamic education and guidance","مسؤول التكوين الإسلامي والتوجيه")
  };
  const focus=id=>{
    const node=el(id);
    node.tabIndex=-1;
    node.focus({preventScroll:true});
    if(id==="main")window.scrollTo(0,0);
    else node.scrollIntoView({block:"start"});
  };
  el("homeButton").onclick=()=>location.hash="";
  const publicSearch=el("wat25-public-search"), searchInput=el("wat25-q");
  const searchResults=el("wat25-search-results");
  const publicSections=[
    ["Accueil","Home","الرئيسية","#accueil"],
    ["À propos","About","من نحن","#/a-propos"],
    ["Nos axes","Our focus areas","محاور تدخلنا","#/axes"],
    ["Programmes","Programmes","البرامج","#/programmes"],
    ["S’engager","Get involved","شارك معنا","#/engagement"],
    ["Actualités","News","الأخبار","#/actualites"],
    ["Transparence","Transparency","الشفافية","#/transparence"],
    ["Contact","Contact","اتصل بنا","#/contact"],
    ["Faire un don","Donate","تبرع","#/dons"],
    ["Nour Al-Hidaya","Nour Al-Hidaya","نور الهداية","#/programmes/nour-al-hidaya"],
    ["Club Khuddam","Khuddam Club","نادي خدام التراث","#/engagement/club-khuddam"]
  ];
  const normalizeSearch=value=>value.normalize("NFD").replace(/\p{M}/gu,"").toLocaleLowerCase().trim();
  let moduleSearch=false;
  function showSearchResults(){
    const query=normalizeSearch(searchInput.value);
    searchResults.replaceChildren();
    const entries=moduleSearch
      ?[...el("modules").querySelectorAll("a[href]")].map(a=>({label:a.ariaLabel||a.textContent.trim(),route:a.getAttribute("href"),source:a}))
      :publicSections.map(([fr,en,ar,anchor])=>({label:tr(fr,en,ar),route:"site-institutionnel.html"+anchor,terms:[fr,en,ar].join(" ")}));
    for(const {label,route,terms,source} of entries){
      if(!normalizeSearch(terms||label).includes(query))continue;
      const button=document.createElement("button");
      button.type="button";button.className="action";button.textContent=label;
      button.onclick=()=>{
        publicSearch.close();
        if(source?.isConnected&&el("workspace").hidden===false)source.click();
        else if(!source)location.assign(route);
      };
      searchResults.append(button);
    }
    if(!searchResults.children.length)searchResults.textContent=tr("Aucun résultat","No results","لا توجد نتائج");
  }
  translation(el("wat25-search-title"),"textContent",()=>tr("Rechercher sur le site Web","Search the website","البحث في الموقع"));
  translation(el("wat25-search-label"),"textContent",()=>tr("Rechercher une rubrique","Find a section","ابحث عن قسم"));
  translation(el("wat25-search-close"),"ariaLabel",()=>tr("Fermer la fenêtre","Close window","أغلق النافذة"));
  el("wat25-search-close").onclick=()=>publicSearch.close();
  translation(searchInput,"placeholder",()=>tr("Programme, actualité, contact…","Programme, news, contact…","برنامج، أخبار، اتصال…"));
  searchInput.addEventListener("input",showSearchResults);
  publicSearch.addEventListener("keydown",event=>{
    if(event.key==="Escape"){event.preventDefault();publicSearch.close();}
  });
  publicSearch.addEventListener("close",()=>action("search").focus({preventScroll:true}));
  action("search").ariaLabel=action("search").title=tr("Rechercher","Search","بحث");
  action("search").onclick=()=>{
    moduleSearch=!el("workspace").hidden;
    el("wat25-search-title").textContent=moduleSearch
      ?tr("Rechercher dans mon espace","Search my workspace","ابحث في مساحتي")
      :tr("Rechercher sur le site Web","Search the website","البحث في الموقع");
    el("wat25-search-label").textContent=moduleSearch
      ?tr("Rechercher un module","Find a module","ابحث عن وحدة")
      :tr("Rechercher une rubrique","Find a section","ابحث عن قسم");
    searchInput.placeholder=moduleSearch?el("wat25-search-label").textContent
      :tr("Programme, actualité, contact…","Programme, news, contact…","برنامج، أخبار، اتصال…");
    searchInput.value="";
    showSearchResults();
    publicSearch.showModal();
    searchInput.focus();
  };
  action("notifications").onclick=()=>{selectPresidencyTab("overview");focus("alerts")};
  action("profile").onclick=()=>{drawer(true);html.dataset.compact="no";el("logoutButton").focus()};
  action("density11").onclick=e=>{
    const compact=html.dataset.density11!=="compact";
    html.dataset.density11=compact?"compact":"";
    e.currentTarget.setAttribute("aria-pressed",String(compact));
  };
  action("favorite11").onclick=e=>{
    const on=e.currentTarget.getAttribute("aria-pressed")!=="true";
    try{localStorage.setItem("wat-favorite-home",String(on));e.currentTarget.setAttribute("aria-pressed",String(on))}
    catch{e.currentTarget.disabled=true}
  };
  const destinations={"tab:overview":"main","tab:decisions":"decisions","tab:agenda":"agenda","tab:review":"priorities",
    "goTab5:pres:review":"priorities","goTab5:docs:decisions":"decisions",roleTasks5:"alerts","tab:cycles":"campaigns",
    "x17:agenda":"agenda","goTab5:agenda:calendar":"agenda",govOpen12:"main", "s18:hub":"writing"};
  const decisionHome=el("decisions").parentElement,agendaHome=el("agenda").parentElement;
  const presTabByAction={"goTab5:pres:review":"review","goTab5:docs:decisions":"decisions",
    "goTab5:agenda:calendar":"agenda",roleTasks5:"review"};
  function selectPresidencyTab(tab){
    const pane=el("presDetail");
    const review=el("presReview");
    decisionHome.insertBefore(el("decisions"),el("metrics"));
    agendaHome.append(el("agenda"));
    el("decisions").querySelector("h2").textContent=tab==="decisions"
      ?tr("Décisions","Decisions","القرارات"):tr("Décisions et validations","Decisions and approvals","القرارات والموافقات");
    review.hidden=tab!=="review";
    el("presBoard").hidden=tab!=="overview";
    pane.hidden=tab==="overview";
    if(tab==="decisions")pane.append(el("decisions"));
    if(tab==="agenda")pane.append(el("agenda"));
    if(tab==="review")renderPresidencyReview();
    for(const button of el("presTabs").querySelectorAll("button"))button.setAttribute("aria-pressed",String(button.dataset.action==="tab:"+tab));
    const heading=el("heading");
    translation(heading,"textContent",()=>tab==="overview"?tr("Tableau de bord — Présidence","Dashboard — Presidency","لوحة المتابعة — الرئاسة")
      :tr("Tableau de bord de la Présidence","Presidency dashboard","لوحة متابعة الرئاسة"));
  }
  for(const btn of document.querySelectorAll('#presBoard button[data-action],#presTabs button')){
    const target=destinations[btn.dataset.action];
    if(target)btn.onclick=()=>{
      const tab=btn.closest("#presTabs")?btn.dataset.action.slice(4):presTabByAction[btn.dataset.action];
      if(tab){selectPresidencyTab(tab);focus("main");return}
      focus(target);
    };
    else if(!btn.dataset.action.startsWith("x17:")&&!btn.closest("#decisions"))btn.disabled=true;
  }
  // Rubriques de la référence V2.5. Aucun de ces libellés n'accorde de droit.
  const sections={
    president:[0, 1, 2, 3],
    secretaire_general:[0, 4, 5, 6, 7, 8],
    responsable_financier:[0, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18],
    controleur_financier:[0, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18],
    responsable_projet:[0, 19, 20, 21, 22],
    agent:[0, 23, 24, 25],
    agent_social:[0, 26, 27, 28, 29, 30],
    formateur:[0, 31, 32, 24, 33],
    apprenant:[0, 31, 32],
    administrateur_pedagogique:[0, 31, 32, 24, 33],
    volontaire:[0, 34, 35, 36, 37],
    documentation:[0, 38, 39, 1, 40, 41],
    responsable_stock:[0, 42, 43, 44, 45, 46],
    responsable_partenariats:[0, 47, 48, 49, 50, 51],
    responsable_formation_islamique:[0, 31, 32, 24, 33],
    responsable_administratif:[0, 4, 5, 6, 7, 8],
    responsable_programme:[0, 19, 20, 21, 22]
  };
  const captions=[
    ()=>tr("Vue d’ensemble", "Overview", "نظرة عامة"),
    ()=>tr("Décisions", "Decisions", "القرارات"),
    ()=>tr("Échéances", "Deadlines", "المواعيد"),
    ()=>tr("Suivi transversal", "Cross-programme review", "المتابعة الشاملة"),
    ()=>tr("Membres & personnel", "Members & staff", "الأعضاء والموظفون"),
    ()=>tr("Comptes & habilitations", "Accounts & permissions", "الحسابات والصلاحيات"),
    ()=>tr("Gouvernance", "Governance", "الحوكمة"),
    ()=>tr("Historique", "History", "السجل"),
    ()=>tr("Dossiers & mandats", "Files & mandates", "الملفات والتفويضات"),
    ()=>tr("Budgets", "Budgets", "الميزانيات"),
    ()=>tr("Opérations", "Transactions", "العمليات"),
    ()=>tr("Plan de comptes", "Chart of accounts", "دليل الحسابات"),
    ()=>tr("Journal", "Journal", "اليومية"),
    ()=>tr("Grand livre", "General ledger", "دفتر الأستاذ"),
    ()=>tr("Balance", "Trial balance", "ميزان المراجعة"),
    ()=>tr("Rapprochement", "Reconciliation", "المطابقة"),
    ()=>tr("Contrôle", "Control", "الرقابة"),
    ()=>tr("Clôture", "Closing", "الإقفال"),
    ()=>tr("Synthèse", "Summary", "الملخص"),
    ()=>tr("Portefeuille", "Portfolio", "محفظة المشاريع"),
    ()=>tr("Jalons & indicateurs", "Milestones & indicators", "المراحل والمؤشرات"),
    ()=>tr("Objectifs & risques", "Objectives & risks", "الأهداف والمخاطر"),
    ()=>tr("Circuits opérationnels", "Workflows", "مسارات العمل"),
    ()=>tr("Activités", "Activities", "الأنشطة"),
    ()=>tr("Présences", "Attendance", "الحضور"),
    ()=>tr("Calendrier", "Calendar", "التقويم"),
    ()=>tr("Bénéficiaires & ménages", "Beneficiaries & households", "المستفيدون والأسر"),
    ()=>tr("Demandes & enquêtes", "Requests & surveys", "الطلبات والاستبيانات"),
    ()=>tr("Distributions", "Distributions", "التوزيعات"),
    ()=>tr("Suivi", "Follow-up", "المتابعة"),
    ()=>tr("Dossiers des ménages", "Household files", "ملفات الأسر"),
    ()=>tr("Cours & parcours", "Courses & learning paths", "الدروس والمسارات"),
    ()=>tr("Devoirs & évaluations", "Assignments & assessments", "الواجبات والتقييمات"),
    ()=>tr("Inscriptions", "Registration", "التسجيل"),
    ()=>tr("Candidatures", "Applications", "الطلبات"),
    ()=>tr("Volontaires", "Volunteers", "المتطوعون"),
    ()=>tr("Missions & affectations", "Missions & assignments", "المهام والتكليفات"),
    ()=>tr("Heures de volontariat", "Volunteer hours", "ساعات التطوع"),
    ()=>tr("Documents", "Documents", "الوثائق"),
    ()=>tr("Réunions", "Meetings", "الاجتماعات"),
    ()=>tr("Archives", "Archives", "الأرشيف"),
    ()=>tr("Versions & classement", "Versions & filing", "الإصدارات والتصنيف"),
    ()=>tr("Demandes d’achat", "Purchase requests", "طلبات الشراء"),
    ()=>tr("Stocks", "Inventory", "المخزون"),
    ()=>tr("Mouvements", "Movements", "الحركات"),
    ()=>tr("Patrimoine", "Assets", "الممتلكات"),
    ()=>tr("Fiches patrimoine", "Asset records", "بطاقات الممتلكات"),
    ()=>tr("Partenaires & donateurs", "Partners & donors", "الشركاء والمانحون"),
    ()=>tr("Contributions", "Contributions", "المساهمات"),
    ()=>tr("Campagnes", "Campaigns", "الحملات"),
    ()=>tr("Publications", "Publications", "المنشورات"),
    ()=>tr("Fiches partenaires", "Partner records", "ملفات الشركاء")
  ];
  const tabsByPage={
    "administration.html":{4:"app"},"projets.html":{19:"app"},
    "activites.html":{23:"app",24:"attendancePanel"},
    "finance.html":{9:"budgetArea",10:"ledgerArea",15:"reconciliationArea"},
    "institutionnel.html":{1:"decision-section"},
    "club-khuddam.html":{35:"app"}
  };
  function profileTabs(role){
    const root=el("roleTabs");root.replaceChildren();
    if(!Object.prototype.hasOwnProperty.call(sections,role)||role==="president")return;
    for(const index of sections[role]){
      const tab=document.createElement("button");
      tab.className="tab";translation(tab,"textContent",captions[index]);tab.dataset.section=String(index);
      tab.setAttribute("aria-pressed",String(!index));
      if(index){tab.disabled=true;tab.title=unavailable;tab.ariaLabel=tab.textContent+" · "+unavailable}
      else tab.onclick=()=>focus("main");
      root.append(tab);
    }
  }
  const measures=[
    ()=>tr("Membres actifs", "Active members", "الأعضاء النشطون"),
    ()=>tr("Personnel", "Staff", "الموظفون"),
    ()=>tr("Comptes à activer", "Accounts awaiting activation", "حسابات بانتظار التفعيل"),
    ()=>tr("Dossiers à compléter", "Incomplete files", "ملفات ناقصة"),
    ()=>tr("Budget", "Budget", "الميزانية"),
    ()=>tr("Recettes validées", "Approved income", "الإيرادات المعتمدة"),
    ()=>tr("Dépenses validées", "Approved expenses", "النفقات المعتمدة"),
    ()=>tr("Trésorerie", "Cash balance", "السيولة"),
    ()=>tr("Projets en cours", "Active projects", "المشاريع الجارية"),
    ()=>tr("Programmes", "Programmes", "البرامج"),
    ()=>tr("Jalons ouverts", "Open milestones", "المراحل المفتوحة"),
    ()=>tr("Projets et programmes", "Projects and programmes", "المشاريع والبرامج"),
    ()=>tr("Activités planifiées", "Planned activities", "الأنشطة المخططة"),
    ()=>tr("Participations saisies", "Participations logged", "المشاركات المسجلة"),
    ()=>tr("Présences saisies", "Attendance recorded", "الحضور المسجل"),
    ()=>tr("Saisies en attente", "Pending entries", "إدخالات معلقة"),
    ()=>tr("Ménages enregistrés", "Registered households", "الأسر المسجلة"),
    ()=>tr("Demandes ouvertes", "Open requests", "الطلبات المفتوحة"),
    ()=>tr("Demandes à examiner", "Requests for review", "طلبات للمراجعة"),
    ()=>tr("Enregistrements de distribution", "Distribution records", "سجلات التوزيع"),
    ()=>tr("Inscriptions", "Enrolments", "التسجيلات"),
    ()=>tr("Cours actifs", "Active courses", "الدروس النشطة"),
    ()=>tr("Devoirs à examiner", "Assignments to review", "واجبات للمراجعة"),
    ()=>tr("Progression moyenne", "Average progress", "متوسط التقدم"),
    ()=>tr("Volontaires actifs", "Active volunteers", "المتطوعون النشطون"),
    ()=>tr("Candidatures à traiter", "Pending applications", "طلبات التطوع المعلقة"),
    ()=>tr("Missions ouvertes", "Open missions", "المهام المفتوحة"),
    ()=>tr("Missions terminées", "Completed missions", "المهام المنجزة"),
    ()=>tr("Documents", "Documents", "الوثائق"),
    ()=>tr("Réunions prévues", "Upcoming meetings", "الاجتماعات القادمة"),
    ()=>tr("Décisions à examiner", "Decisions for review", "قرارات للمراجعة"),
    ()=>tr("Archives", "Archives", "الأرشيف"),
    ()=>tr("Références de stock", "Stock items", "أصناف المخزون"),
    ()=>tr("Sous le seuil", "Below threshold", "دون الحد"),
    ()=>tr("Biens inventoriés", "Inventoried assets", "الأصول المجرودة"),
    ()=>tr("Relations suivies", "Relationships tracked", "العلاقات المتابعة"),
    ()=>tr("Promesses", "Pledges", "التعهدات"),
    ()=>tr("Campagnes actives", "Active campaigns", "الحملات النشطة"),
    ()=>tr("Publications à relire", "Publications for review", "منشورات للمراجعة"),
    ()=>tr("Cours et parcours", "Courses and pathways", "الدروس والمسارات"),
    ()=>tr("Inscriptions", "Enrolments", "التسجيلات"),
    ()=>tr("Devoirs et évaluations", "Assignments and assessments", "الواجبات والتقييمات"),
    ()=>tr("Séances rattachées", "Linked sessions", "الحصص المرتبطة")
  ];
  const measureSets={
    secretaire_general:[[0, 4], [1, 5], [2, 6], [3, 7]],
    responsable_financier:[[4, 8], [5, 9], [6, 5], [7, 8]],
    controleur_financier:[[4, 8], [5, 9], [6, 5], [7, 8]],
    responsable_projet:[[8, 10], [9, 11], [10, 12], [11, 13]],
    agent:[[12, 12], [13, 4], [14, 14], [15, 15]],
    agent_social:[[16, 4], [17, 7], [18, 16], [19, 17]],
    formateur:[[20, 4], [21, 11], [22, 7], [23, 14]],
    apprenant:[],
    administrateur_pedagogique:[[20, 4], [21, 11], [22, 7], [23, 14]],
    volontaire:[[24, 4], [25, 7], [26, 12], [27, 14]],
    documentation:[[28, 7], [29, 12], [30, 14], [31, 17]],
    responsable_stock:[[18, 7], [32, 17], [33, 16], [34, 5]],
    responsable_partenariats:[[35, 4], [36, 8], [37, 13], [38, 18]],
    responsable_formation_islamique:[[39, 19], [40, 20], [41, 21], [42, 3], [20, 4], [21, 11], [22, 7], [23, 14]],
    responsable_administratif:[[0, 4], [1, 5], [2, 6], [3, 7]],
    responsable_programme:[[8, 10], [9, 11], [10, 12], [11, 13]]
  };
  function profileCards(role){
    const cards=el("roleCards"),education=el("education");
    cards.replaceChildren();education.replaceChildren();
    education.hidden=cards.hidden=true;
    if(!Object.prototype.hasOwnProperty.call(measureSets,role))return;
    const learning=document.createElement("div");
    learning.className="kpis";
    for(const [measure,icon] of measureSets[role]){
      const card=document.createElement("article");
      card.className="kpi";card.dataset.measure=String(measure);
      const label=document.createElement("div");label.className="klabel";
      const svg=el("icons").content.querySelector("#kpi"+icon);
      if(svg){const copy=svg.cloneNode(true);copy.removeAttribute("id");label.append(copy)}
      const text=document.createElement("span");translation(text,"textContent",measures[measure]);label.append(text);
      const number=document.createElement("div");number.className="knum";number.textContent="—";
      const note=document.createElement("small");note.textContent=unavailable;
      card.append(label,number,note);
      (measure>=39?learning:cards).append(card);
    }
    cards.hidden=!cards.childElementCount;
    if(learning.childElementCount){
      const h=document.createElement("h2");
      h.textContent=tr("Indicateurs de formation","Education indicators","مؤشرات التكوين");
      education.append(h,learning);education.hidden=false;
    }
  }
  function updateMeasure(name,snapshot){
    const criteria={members:[0,"actif"],projects:[8,"en_cours"],programs:[9,null],activities:[12,"planifiee"],volunteers:[24,"actif"]};
    const [measure,status]=criteria[name];
    const card=el("roleCards").querySelector('[data-measure="'+measure+'"]');
    if(!card)return;
    const number=status?snapshot.docs.filter(d=>d.data().status===status).length:snapshot.size;
    card.querySelector(".knum").textContent=number.toLocaleString(lang);
    card.querySelector("small").textContent=tr("Registre accessible","Accessible register","السجل المتاح");
  }
  function dashboard(staff,application){
    const pres=staff?.role==="president";
    profileCards(staff?.role);
    profileTabs(staff?.role||(!application?"apprenant":""));
    el("roleTabs").hidden=!el("roleTabs").childElementCount;
    document.querySelector(".headtext .moduleicon").hidden=!pres;
    const title=()=>!staff?(application?tr("Candidature Khuddam","Khuddam application","طلب خدام"):tr("Apprenant","Learner","متعلم")):
      Object.prototype.hasOwnProperty.call(labels,staff.role)?labels[staff.role]():tr("Mon espace","My workspace","فضائي");
    for(const key of ["context","accountType"])translation(el(key),"textContent",title);
    translation(action("profile"),"ariaLabel",title);
    translation(action("profile"),"title",title);
    action("notifications").hidden=!pres;
    translation(el("heading"),"textContent",()=>tr("Tableau de bord — ","Dashboard — ","لوحة المتابعة — ")+title());
    const requested=el("loginProfile").selectedOptions[0];
    const requestNote=el("roleRequestNote");
    const assignedRole=staff?.role||(!application?"apprenant":"");
    requestNote.hidden=!requested?.value||requestedRoles[requested.value]===assignedRole;
    translation(requestNote,"textContent",()=>requestNote.hidden?"":tr(
      `Espace demandé : ${requested.textContent}. Votre compte ouvre l’espace ${title()}.`,
      `Requested workspace: ${requested.textContent}. Your account opens ${title()}.`,
      `المساحة المطلوبة: ${requested.textContent}. يفتح حسابك مساحة ${title()}.`
    ));
    translation(document.querySelector(".trail11"),"textContent",()=>tr("Siège numérique","Digital headquarters","المقر الرقمي")+" / "+title());
    const role=staff?.role||(!application?"apprenant":"");
    const description=document.querySelector(".headtext p");
    translation(description,"textContent",()=>Object.prototype.hasOwnProperty.call(subjectByRole,role)?descriptions[subjectByRole[role]]():"");
    description.hidden=!description.textContent;
    el("roleShortcuts").hidden=pres;
    const shortcuts=el("roleShortcuts"), learner=!staff&&!application;
    if(learner){
      const original=el("learnerShortcutsV25").content.firstElementChild.cloneNode(true);
      original.querySelector("p").textContent=tr("Cours, devoirs et progression personnelle.","Courses, assignments and personal progress.","الدروس والواجبات والتقدم الشخصي.");
      for(const [key,anchor,label] of [
        ["courses","parcours",tr("Mes cours","My courses","دروسي")],
        ["homework","devoirs",tr("Mes devoirs","My assignments","واجباتي")]
      ]){
        const button=original.querySelector('[data-action="goTab5:nour:'+key+'"]');
        button.lastChild.textContent=label;
        button.onclick=()=>location.assign("nour-al-hidaya.html#"+anchor);
      }
      shortcuts.replaceChildren(...original.children);
      shortcuts.dataset.learnerV25="yes";
      localize(shortcuts);
    }else{
      delete shortcuts.dataset.learnerV25;
      const header=shortcuts.querySelector("div:first-child");
      header.querySelector("p")?.remove();
      if(!pres)shortcuts.querySelector(".quick5").textContent=unavailable;
    }
    if(staff&&Object.prototype.hasOwnProperty.call(sections,role)&&!["apprenant","volontaire","president","responsable_administratif","secretaire_general"].includes(role)){
      const box=el("writing");box.hidden=false;
      box.append(el("composeLayout").content.cloneNode(true));localize(box);
      for(const button of box.querySelectorAll("button")){
        button.disabled=true;button.title=unavailable;button.ariaLabel=button.textContent+" · "+unavailable;
      }
    }
    el("presBoard").hidden=el("presTabs").hidden=el("presidenceServices").hidden=!pres;
    if(pres)selectPresidencyTab("overview");
    (pres?el("metrics"):el("otherMetrics")).append(el("counts"));
    try{action("favorite11").setAttribute("aria-pressed",String(localStorage.getItem("wat-favorite-home")==="true"))}catch{}
    for(const item of document.querySelectorAll(".missing"))item.textContent=unavailable;
    for(const item of document.querySelectorAll(".pilot5 .knum,.chart-row5 strong")){
      item.textContent="—";item.ariaLabel=unavailable;
      if(item.className==="knum")item.nextElementSibling.title=unavailable;
    }
    for(const key of ["priorities","warnings"])el(key).textContent=unavailable;
    clearPresidencyData();
    for(const item of document.querySelectorAll(".chart-track5 span"))item.style.width="0%";
  }
  // Chaque source a son propre emplacement. Une réponse tardive ne remplace pas les autres.
  function sourcePanel(key,source,label){
    const root=el(key);
    if(!root.childElementCount)root.replaceChildren();
    let panel=root.querySelector('[data-source="'+source+'"]');
    if(!panel){
      panel=document.createElement("section");panel.dataset.source=source;root.append(panel);
    }
    panel.textContent=label;
    return panel;
  }
  function appendRegistryRow(root,entry,template="presPriorityRow"){
    const row=el(template).content.firstElementChild.cloneNode(true);
    row.querySelector("strong").textContent=entry.label;
    row.querySelector("small").textContent=entry.detail||"";
    const button=row.querySelector("button");
    button.ariaLabel=tr("Consulter","Open","عرض")+" · "+entry.label;
    button.title=button.ariaLabel;
    button.onclick=()=>location.assign(entry.href);
    root.append(row);
  }
  function connectionStatus(){
    const status=el("presSyncStatus");
    if(!navigator.onLine)status.textContent=tr("Connexion hors ligne","Offline connection","الاتصال غير متاح");
    else if(window.WATFirebase?.persistenceStatus==="enabled")status.textContent=tr("En ligne · Cache disponible","Online · Local cache available","متصل · التخزين المؤقت متاح");
    else status.textContent=tr("En ligne · État du cache indisponible","Online · Cache status unavailable","متصل · حالة التخزين المؤقت غير متاحة");
    el("serviceSyncStatus").textContent=status.textContent;
  }
  for(const event of ["online","offline"])window.addEventListener(event,connectionStatus);
  action("pres:sync").disabled=false;
  action("pres:sync").onclick=connectionStatus;
  function projects(rows){
    const today=new Intl.DateTimeFormat("sv-SE",{timeZone:"Africa/Porto-Novo"}).format(new Date());
    const dated=rows.filter(r=>r.endDate&&r.status!=="termine").sort((a,b)=>a.endDate.localeCompare(b.endDate));
    const total=document.querySelector(".pilot5 .knum");
    total.removeAttribute("aria-label");
    total.nextElementSibling.removeAttribute("title");
    total.textContent=rows.filter(r=>r.status==="en_cours").length.toLocaleString(lang);
    setCalendarSource("projects",dated.map(item=>({date:item.endDate,label:item.name,href:"projets.html#fiche="+encodeURIComponent(item.id)})));
    setReviewSource(tr("Projets","Projects","المشاريع"),dated.map(item=>({label:item.endDate+" · "+item.name,href:"projets.html#fiche="+encodeURIComponent(item.id)})));
    for(const [key,list] of [["warnings",dated.filter(r=>r.endDate<today)],["priorities",dated.slice(0,5)]]){
      const root=sourcePanel(key,"projects",tr("Projets","Projects","المشاريع")+" · "+list.length.toLocaleString(lang));
      for(const item of list){
        appendRegistryRow(root,{label:item.name,detail:item.endDate,href:"projets.html#fiche="+encodeURIComponent(item.id)});
      }
    }
  }
  function activities(all){
    const today=new Intl.DateTimeFormat("sv-SE",{timeZone:"Africa/Porto-Novo"}).format(new Date());
    const planned=all.filter(a=>a.status==="planifiee"&&/^\d{4}-\d{2}-\d{2}$/.test(a.activityDate)).sort((a,b)=>a.activityDate.localeCompare(b.activityDate));
    setCalendarSource("activities",planned.map(item=>({date:item.activityDate,label:item.title,href:"activites.html#statut=planifiee&mois="+item.activityDate.slice(0,7)})));
    setReviewSource(tr("Activités","Activities","الأنشطة"),planned.map(item=>({label:item.activityDate+" · "+item.title,href:"activites.html#statut=planifiee&mois="+item.activityDate.slice(0,7)})));
    translation(el("activityChartStatus"),"textContent",()=>tr("Registre des activités","Activity register","سجل الأنشطة")+" · "+all.length.toLocaleString(lang));
    for(const [id,list] of [["warnings",planned.filter(a=>a.activityDate<today)],["priorities",planned.slice(0,5)]]){
      const panel=sourcePanel(id,"activities",tr("Activités","Activities","الأنشطة")+" · "+list.length.toLocaleString(lang));
      for(const item of list){
        appendRegistryRow(panel,{label:item.title,detail:item.activityDate,href:"activites.html#statut=planifiee&mois="+item.activityDate.slice(0,7)});
      }
    }
    const period=el("chartPeriod5");
    const months=new Set(all.map(a=>/^\d{4}-(0[1-9]|1[0-2])-\d{2}$/.test(a.activityDate)?a.activityDate.slice(0,7):"undated"));
    for(const m of [...months].sort()){
      const name=m==="undated"?tr("Sans date","Undated","دون تاريخ"):new Intl.DateTimeFormat(lang,{month:"long",year:"numeric",timeZone:"UTC"}).format(new Date(m+"-01T00:00:00Z"));
      period.add(new Option(name,m));
    }
    period.disabled=false;
    period.onchange=()=>{
      const month=period.value;
      const rows=all.filter(a=>!month||(month==="undated"?!/^\d{4}-(0[1-9]|1[0-2])-\d{2}$/.test(a.activityDate):a.activityDate?.startsWith(month)));
      renderActivities(rows);
    };
    period.onchange();
  }
  function renderActivities(rows){
    const keys=["planifiee",null,"realisee"];
    document.querySelectorAll(".chart-row5").forEach((row,i)=>{
      if(!keys[i]){
        row.disabled=true;row.title=unavailable;
        row.querySelector("strong").textContent="—";
        return;
      }
      const count=rows.filter(r=>r.status===keys[i]).length;
      row.onclick=()=>location.assign("activites.html#statut="+keys[i]+(el("chartPeriod5").value?"&mois="+el("chartPeriod5").value:""));
      row.querySelector("strong").removeAttribute("aria-label");
      row.querySelector("strong").textContent=count.toLocaleString(lang);
      row.querySelector(".chart-track5 span").style.width=(100*count/(rows.length||1))+"%";
    });
  }
  const calendarSources=new Map();
  const todayInBenin=()=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Africa/Porto-Novo"}).format(new Date());
  let calendarMonth="",selectedDay="";
  function setCalendarSource(source,events){
    calendarSources.set(source,events.filter(item=>/^\d{4}-(0[1-9]|1[0-2])-\d{2}$/.test(item.date)));
    renderCalendar();
  }
  function renderCalendar(){
    const monthFormat=new Intl.DateTimeFormat(lang,{month:"long",year:"numeric",timeZone:"UTC"});
    const weekDay=new Intl.DateTimeFormat(lang,{weekday:"short",timeZone:"UTC"});
    const first=new Date(calendarMonth+"-01T00:00:00Z");
    const days=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).getUTCDate();
    const grid=el("agendaGrid");
    const events=[...calendarSources.values()].flat().filter(item=>item.date.startsWith(calendarMonth));
    el("presCalendarStatus").textContent=calendarSources.size
      ?events.length.toLocaleString(lang)+" · "+tr("Échéances accessibles","Accessible deadlines","المواعيد المتاحة"):unavailable;
    el("agendaMonth").textContent=monthFormat.format(first);
    grid.replaceChildren();
    for(let index=0;index<7;index++){
      const label=document.createElement("span");
      label.textContent=weekDay.format(new Date(Date.UTC(2026,0,5+index)));
      grid.append(label);
    }
    for(let index=0;index<(first.getUTCDay()+6)%7;index++)grid.append(document.createElement("span"));
    for(let day=1;day<=days;day++){
      const date=calendarMonth+"-"+String(day).padStart(2,"0");
      const button=document.createElement("button");
      button.type="button";button.textContent=day.toLocaleString(lang);
      button.setAttribute("aria-pressed",String(date===selectedDay));button.ariaLabel=date;
      const count=events.filter(event=>event.date===date).length;
      if(count){
        button.className="event";
        const badge=document.createElement("small");badge.textContent=count.toLocaleString(lang);button.append(badge);
        button.ariaLabel=date+" · "+count.toLocaleString(lang);
      }
      button.onclick=()=>{selectedDay=date;renderCalendar();grid.querySelector('[aria-pressed="true"]')?.focus()};
      grid.append(button);
    }
    const list=el("dates");
    el("agendaSelection").textContent=selectedDay||tr("Événements du mois","Events this month","أحداث الشهر");
    list.textContent=calendarSources.size?tr("Aucune échéance dans les registres accessibles","No deadlines in accessible registers","لا مواعيد في السجلات المتاحة"):unavailable;
    const visible=events.filter(item=>!selectedDay||item.date===selectedDay).sort((a,b)=>a.date.localeCompare(b.date));
    if(visible.length)list.replaceChildren();
    for(const item of visible)appendRegistryRow(list,{...item,detail:item.date},"presAgendaRow");
  }
  for(const [id,offset] of [["x17:month:-1",-1],["x17:month:1",1],["x17:today",0],["x17:all",null]]){
    action(id).onclick=()=>{
      if(offset===0)calendarMonth=todayInBenin().slice(0,7);
      else if(offset!==null){
        const first=new Date(calendarMonth+"-01T00:00:00Z");
        first.setUTCMonth(first.getUTCMonth()+offset);calendarMonth=first.toISOString().slice(0,7);
      }
      selectedDay="";renderCalendar();
    };
  }
  const decisionTable=el("decisions");
  const decisionControls=[...decisionTable.querySelectorAll("input,select,[data-action^='page5:'],[data-action='sortDir5']")];
  const decisionColumns=["reference","title","kind","status"];
  const decisionSortColumns={id:"reference",name:"title",kind:"kind",status:"status"};
  let availableDecisions=null,decisionPage=0,decisionDirection=1;
  function renderDecisionTable(){
    const cols=decisionColumns.filter(col=>col!=="reference"||el("decisions-ref5").checked)
      .filter(col=>col!=="kind"||el("decisions-kind5").checked);
    const headings=[...decisionTable.querySelectorAll("th")];
    decisionColumns.forEach((col,index)=>{headings[index].hidden=!cols.includes(col)});
    const sort=decisionSortColumns[el("decisions-sort5").value]||"reference";
    const status=el("decisionStatus").value,kind=el("decisions-type5").value;
    const query=normalizeSearch(el("decisionQuery").value);
    const rows=(availableDecisions||[]).filter(row=>(!status||row.status===status)&&(!kind||row.kind===kind)
      &&(!query||normalizeSearch(row.reference+" "+row.title).includes(query)));
    rows.sort((a,b)=>decisionDirection*a[sort].localeCompare(b[sort],lang));
    const size=5;
    decisionPage=Math.max(0,Math.min(decisionPage,Math.ceil(rows.length/size)-1));
    const start=decisionPage*size;
    const out=el("decisionRows");out.replaceChildren();
    for(const entry of rows.slice(start,start+size)){
      const row=out.insertRow();
      for(const [index,col] of decisionColumns.entries()){
        const cell=row.insertCell();
        cell.hidden=!cols.includes(col);cell.dataset.label=headings[index].textContent;
        cell.textContent=entry[col]||"—";
      }
      const link=document.createElement("a");link.href="institutionnel.html";
      link.className="ghost";link.textContent=tr("Consulter","Open","عرض");row.insertCell().append(link);
    }
    el("decisionPage").textContent=rows.length?(start+1)+"–"+Math.min(start+size,rows.length)+" / "+rows.length:"—";
    el("decisionTableStatus").textContent=availableDecisions===null?unavailable
      :rows.length?tr("Décisions accessibles","Accessible decisions","القرارات المتاحة"):tr("Aucune décision pour ces filtres","No decisions match these filters","لا قرارات مطابقة");
    for(const control of decisionControls)control.disabled=availableDecisions===null;
    action("page5:-1").disabled=decisionPage===0;
    action("page5:1").disabled=start+size>=rows.length;
  }
  function setDecisions(records){
    availableDecisions=records;
    decisionPage=0;decisionDirection=1;
    action("sortDir5").textContent="A → Z";
    el("decisionQuery").value="";
    for(const [id,key] of [["decisionStatus","status"],["decisions-type5","kind"]]){
      const select=el(id);select.replaceChildren(select.firstElementChild);
      for(const value of new Set((records||[]).map(row=>row[key]).filter(Boolean)))select.add(new Option(value,value));
    }
    renderDecisionTable();
  }
  for(const field of decisionTable.querySelectorAll("input,select"))field.addEventListener("input",()=>{decisionPage=0;renderDecisionTable()});
  action("sortDir5").onclick=e=>{decisionDirection*=-1;e.currentTarget.textContent=decisionDirection===1?"A → Z":"Z → A";renderDecisionTable()};
  action("page5:-1").onclick=()=>{decisionPage--;renderDecisionTable()};
  action("page5:1").onclick=()=>{decisionPage++;renderDecisionTable()};
  function clearPresidencyData(){
    el("refreshPendingRegisters")?.remove();
    setDecisions(null);
    reviewSources.clear();
    const filter=el("presReviewFilter0");
    filter.replaceChildren(filter.firstElementChild);filter.disabled=true;
    el("presReviewFilter1").value="";el("presReviewFilter1").disabled=true;
    renderPresidencyReview();
    calendarSources.clear();calendarMonth=todayInBenin().slice(0,7);selectedDay="";
    renderCalendar();
    el("activityChartStatus").textContent=unavailable;
  }
  let disconnect;
  const reviewSources=new Map();
  function setReviewSource(source,items){
    reviewSources.set(source,items);
    const select=el("presReviewFilter0");
    const active=select.value;
    select.replaceChildren(select.firstElementChild);
    for(const key of reviewSources.keys())select.add(new Option(key,key));
    select.value=reviewSources.has(active)?active:"";
    select.disabled=el("presReviewFilter1").disabled=false;
    renderPresidencyReview();
  }
  function renderPresidencyReview(){
    const source=el("presReviewFilter0").value;
    const query=normalizeSearch(el("presReviewFilter1").value);
    const found=[...reviewSources].filter(([name])=>!source||source===name).flatMap(([,rows])=>rows)
      .filter(item=>normalizeSearch(item.label).includes(query));
    const out=el("presReviewRows");out.replaceChildren();
    el("presReviewStatus").textContent=reviewSources.size
      ?tr("Suivi des registres accessibles","Follow-up from accessible registers","متابعة السجلات المتاحة"):unavailable;
    el("presReviewCount").textContent=reviewSources.size?found.length.toLocaleString(lang):"—";
    for(const item of found)appendRegistryRow(out,item);
  }
  for(const id of ["presReviewFilter0","presReviewFilter1"])el(id).addEventListener("input",renderPresidencyReview);
  async function decisions(current){
    if(WATFirebase.environment!=="staging"||WATFirebase.projectId!=="wat-connect-staging"||window.WAT_ENABLE_INSTITUTIONAL_READ!==true)return;
    try{
      const {bindInstitutionalSession}=await import("./wat-institutional-client.mjs");
      if(!current())return;
      const session=bindInstitutionalSession({auth:WATFirebase.auth,showStatus(){},showWorkspace(data){
        if(!current())return;
        const captions={
          verified:tr("Adoption vérifiée","Adoption verified","تم التحقق من الاعتماد"),
          unverified:tr("Adoption non vérifiée","Adoption unverified","اعتماد غير مؤكد"),
          pending:tr("En attente","Pending","قيد الانتظار"),
          withdrawn:tr("Retirée","Withdrawn","مسحوبة"),
          recorded:tr("Enregistrée","Recorded","مسجلة"),
          expired:tr("Expirée","Expired","منتهية"),
          scheduled:tr("À venir","Scheduled","قادمة")
        };
        const label=tr("Décisions","Decisions","القرارات");
        for(const key of ["warnings","priorities"])sourcePanel(key,"decisions",label+" · "+unavailable);
        setDecisions(null);
        reviewSources.delete(label);renderPresidencyReview();
        calendarSources.delete("decisions");renderCalendar();
        const docs=tr("Registres institutionnels","Institutional registers","السجلات المؤسسية");
        const namedAreas=[
          ["mandates",tr("Mandats et délégations","Mandates and delegations","التكليفات والتفويضات")],
          ["correspondence",tr("Courrier et GED","Correspondence and records","المراسلات والوثائق")],
          ["meetings",tr("Réunions","Meetings","الاجتماعات")]
        ].filter(([key])=>Array.isArray(data?.areas)&&data.areas.includes(key));
        if(namedAreas.length)setReviewSource(docs,[{label:docs,detail:namedAreas.map(([,name])=>name).join(" · "),href:"institutionnel.html"}]);
        else if(reviewSources.has(docs)){
          reviewSources.delete(docs);
          const filter=el("presReviewFilter0");
          for(const option of Array.from(filter.options))if(option.value===docs)option.remove();
          renderPresidencyReview();
        }
        if(!data?.areas?.includes("decisions")||!Array.isArray(data.decisions))return;
        const list=data.decisions.slice().sort((a,b)=>(a.dueOn||"9999").localeCompare(b.dueOn||"9999"));
        const incomplete=d=>d.adoption!=="verified"||d.authorization!=="recorded"||d.execution!=="recorded";
        const review=list.filter(incomplete);
        const warnings=list.filter(d=>d.adoption!=="verified"||["withdrawn","expired"].includes(d.authorization));
        for(const [key,subset] of [["warnings",warnings],["priorities",review]]){
          const panel=sourcePanel(key,"decisions",label+" · "+subset.length.toLocaleString(lang));
          for(const d of subset){
            appendRegistryRow(panel,{label:d.reference,detail:[d.dueOn,captions[d.authorization]].filter(Boolean).join(" · "),href:"institutionnel.html"});
          }
        }
        setDecisions(list.map(d=>({reference:d.reference,title:"",kind:"",
          status:[captions[d.adoption],captions[d.authorization],captions[d.execution]].filter(Boolean).join(" / ")})));
        setCalendarSource("decisions",list.filter(d=>d.dueOn).map(d=>({date:d.dueOn,label:d.reference,href:"institutionnel.html"})));
        setReviewSource(label,review.map(d=>({label:d.reference+" · "+(captions[d.authorization]||unavailable),href:"institutionnel.html"})));
      }});
      disconnect=()=>session.close();
    }catch{if(current())setDecisions(null)}
  }

  function reset(){
    if(moduleSearch&&publicSearch.open)publicSearch.close();
    el("roleShortcuts").querySelector(".quick5").replaceChildren();
    document.querySelector(".headtext p").textContent="";
    profileCards(null);
    disconnect?.();disconnect=null;
    el("roleTabs").replaceChildren();
    el("roleTabs").hidden=true;
    document.querySelector(".trail11").textContent="";
    action("profile").title=action("profile").ariaLabel="";
    for(const tab of document.querySelectorAll("#presTabs button"))tab.setAttribute("aria-pressed",String(tab.dataset.action==="tab:overview"));
    el("presDetail").hidden=true;
    const period=el("chartPeriod5");
    period.onchange=null;period.disabled=true;
    period.replaceChildren(new Option(tr("Toutes les activités","All activities","كل الأنشطة"),""));
    for(const id of ["priorities","warnings","context"])el(id).replaceChildren();
    clearPresidencyData();
    for(const service of el("presidenceServices").querySelectorAll("button")){
      service.disabled=true;service.onclick=null;service.title=unavailable;
    }
    for(const btn of document.querySelectorAll("#presBoard button")){
      if(btn.dataset.action&&btn.dataset.action!=="pres:sync"&&!destinations[btn.dataset.action]&&!btn.dataset.action.startsWith("x17:")&&!btn.closest("#decisions")){btn.disabled=true;btn.onclick=null}
    }
    for(const n of document.querySelectorAll(".pilot5 .knum,.chart-row5 strong"))n.textContent=unavailable;
    for(const row of document.querySelectorAll(".chart-track5 span"))row.style.width="0%";
    el("find").hidden=true;el("links").parentElement.open=false;
    el("mentor-calendar")?.remove();
    el("writing").querySelector("form")?.dispatchEvent(new Event("reset"));
    el("writing").hidden=true;
    el("writing").replaceChildren();
    for(const node of localized.keys())if(!node.isConnected)localized.delete(node);
    ++epoch;stop?.();stop=null;drawer(false);el("drawer").hidden=true;
    for(const key of ["links","counts","heading","modules","welcome","accountType"])el(key).replaceChildren();
    el("find").value="";el("workspace").hidden=true;route();
  }
  const groups=[()=>tr("Pilotage","Management","القيادة"),()=>tr("Ressources et action sociale","Resources and social action","الموارد والعمل الاجتماعي"),()=>tr("Programmes et engagement","Programmes and engagement","البرامج والمشاركة"),()=>tr("Coordination et administration","Coordination and administration","التنسيق والإدارة")];
  const routes={
    "administration.html":[0,"admin",()=>tr("Administration & RH","Administration & HR","الإدارة والموارد البشرية")],
    "projets.html":[0,"projects",()=>tr("Projets & programmes","Projects & programmes","المشاريع والبرامج")],
    "activites.html":[0,"activities",()=>tr("Activités & présences","Activities & attendance","الأنشطة والحضور")],
    "finance.html":[1,"finance",()=>tr("Finance & comptabilité","Finance & accounting","المالية والمحاسبة")],
    "nour-al-hidaya.html":[2,"nour","Nour Al-Hidaya"],
    "nour-admissions.html":[2,"nour",()=>tr("Admissions Nour","Nour admissions","قبول نور الهداية")],
    "club-khuddam.html":[2,"khuddam","Club Khuddam Al-Turath"],
    "club-khuddam-espace.html":[2,"khuddam",()=>tr("Mon espace candidat","My application","مساحة الترشح")],
    "programmes.html":[2,"projects",()=>tr("Programmes","Programmes","البرامج")],
    "institutionnel.html":[3,"docs",()=>tr("Documents & décisions","Documents & decisions","الوثائق والقرارات")],
    "site-institutionnel.html":[3,"site",()=>tr("Site institutionnel","Website","الموقع الرسمي")]
  };
  function navItem(url,title){
    const [group,key,routeLabel]=routes[url]||[0,"pres",()=>el("accountType").textContent||title];
    const label=()=>typeof routeLabel==="function"?routeLabel():routeLabel;
    const original=[...el("modules").querySelectorAll("[data-pres-route]")].find(node=>node.dataset.presRoute===url);
    if(original){
      const link=document.createElement("a");
      link.className=original.className;link.ariaLabel=original.ariaLabel;link.href=url;
      link.append(...original.childNodes);
      if(url==="#main"){
        link.setAttribute("aria-current","page");
        link.onclick=event=>{event.preventDefault();selectPresidencyTab("overview");drawer(false);focus("main")};
      }
      original.replaceWith(link);
      return;
    }
    let section=el("group"+group);
    if(!section){
      section=document.createElement("section");section.className="nav-group5";section.id="group"+group;
      const toggle=document.createElement("button");toggle.className="navtoggle11";translation(toggle,"textContent",groups[group]);
      toggle.setAttribute("aria-expanded","true");
      toggle.onclick=()=>toggle.setAttribute("aria-expanded",String(!section.classList.toggle("collapsed11")));
      section.append(toggle);
      const parent=el("modules");
      parent.insertBefore(section,[...parent.children].find(n=>n.id>section.id)||null);
    }
    const a=document.createElement("a");
    a.className="navbtn";a.href=url;translation(a,"ariaLabel",label);
    if(url==="#main"){
      a.setAttribute("aria-current","page");
      a.onclick=e=>{e.preventDefault();drawer(false);focus("main")};
    }
    const svg=el("icons").content.querySelector("#icon-"+key);
    if(svg){const copy=svg.cloneNode(true);copy.removeAttribute("id");a.append(copy)}
    const span=document.createElement("span");
    if(["nour","khuddam"].includes(key)){
      span.className="nav-brand"+(key==="khuddam"?" nav-brand-club":"");
      const img=document.createElement("img");img.src="wat-"+key+".png";img.alt=label();
      img.className="full-mark"+(key==="khuddam"?" club-full-mark":"");span.append(img);
    }else translation(span,"textContent",label);
    a.append(span);
    const order=["#main","administration.html","projets.html","activites.html",...Object.keys(routes)];
    section.insertBefore(a,[...section.querySelectorAll("a")].find(n=>order.indexOf(n.getAttribute("href"))>order.indexOf(url))||null);
  }
  function link(title,status,url){
    const targets={"projets.html":["go:projects","goTab5:projects:portfolio","v14:portfolio"],
      "activites.html":["go:activities","chart5:Planifié","chart5:Terminé","v14:activities"],
      "finance.html":["go:finance","goTab5:finance:budget","v13:finance","v13:control"],
      "administration.html":["v13:rh"],"club-khuddam.html":["c14:club"],
      "nour-al-hidaya.html":["c14:nour"],"site-institutionnel.html":["site8:home"]};
    for(const k of targets[url]||[]){
      const btn=action(k);btn.disabled=false;btn.removeAttribute("title");btn.onclick=()=>location.assign(url);
    }
    for(const [index,fragment] of Object.entries(tabsByPage[url]||{})){
      const tab=el("roleTabs").querySelector('[data-section="'+index+'"]');
      if(tab){
        tab.disabled=false;tab.removeAttribute("title");tab.removeAttribute("aria-label");
        tab.onclick=()=>location.assign(url+"#"+fragment);
      }
    }
    navItem(url,title);
    if(!el("roleShortcuts").hidden&&el("roleShortcuts").dataset.learnerV25!=="yes"){
      const shortcut=document.createElement("a");
      shortcut.className="btn secondary";shortcut.href=url;
      const routeLabel=routes[url]?.[2];
      const shortcutLabel=()=>typeof routeLabel==="function"?routeLabel():routeLabel||title;
      if(routes[url]?.[1]==="nour"){
        // Reuse the official logo; the visible label distinguishes admissions
        // from the learner's programme. The protected destination is unchanged.
        shortcut.classList.add("nour-module-link");
        const img=document.createElement("img");
        img.src="wat-nour.png";img.alt="";img.className="nour-shortcut-logo";
        const name=document.createElement("span");
        translation(name,"textContent",shortcutLabel);
        shortcut.append(img,name);
      }else translation(shortcut,"textContent",shortcutLabel);
      const quick=el("roleShortcuts").querySelector(".quick5");
      if(!quick.childElementCount)quick.replaceChildren();
      quick.append(shortcut);
    }
    const a=document.createElement("a");a.href=url;a.className="btn ghost";
    a.textContent=status;el("links").append(a);
  }
  async function exportPrivate(name,blob){
    if(window.Capacitor?.getPlatform?.()==="android"){
      const plugin=window.Capacitor.Plugins?.WatExport;
      if(!plugin?.save)throw Error("export_unavailable");
      await plugin.save({name,text:await blob.text()});
      return;
    }
    const a=document.createElement("a");a.download=name;a.href=URL.createObjectURL(blob);
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  }
  function mentorCalendar(user,current,hide,role){
    const root=document.createElement("section");
    root.id="mentor-calendar";root.className="panel";el("writing").before(root);
    const add=(node,tag,text)=>{const child=document.createElement(tag);child.textContent=text;node.append(child);return child};
    add(root,"h2",tr("Parrain et marraine · échéances","Mentor deadlines","مواعيد الكفالة"));
    add(root,"p",tr("Planning personnel sans nom ni dossier. Les affectations restent à confirmer auprès du responsable.","Personal schedule without names or files. Confirm assignments with your coordinator.","جدول شخصي دون أسماء أو ملفات. راجع المسؤول لتأكيد التكليفات."));
    const start=add(add(root,"label",tr("Dernier rendez-vous","Last meeting","آخر لقاء")),"input","");
    start.type="date";start.required=true;
    const save=add(root,"button",tr("Télécharger le calendrier sur 3 mois","Download three-month calendar","تنزيل تقويم ثلاثة أشهر"));
    save.type="button";save.className="btn secondary";save.disabled=true;
    const out=add(root,"ul","");
    const iso=d=>d.toISOString().slice(0,10);
    const events=()=>{
      const first=start.valueAsDate;
      if(!first||first.getUTCFullYear()<2000||first.getUTCFullYear()>2099)return [];
      const y=first.getUTCFullYear(),m=first.getUTCMonth();
      // Three calendar months from the meeting, clamped to the last valid day.
      const lastDay=new Date(Date.UTC(y,m+4,0)).getUTCDate();
      const atEnd=first.getUTCDate()===new Date(Date.UTC(y,m+1,0)).getUTCDate();
      const limit=new Date(Date.UTC(y,m+3,atEnd?lastDay:Math.min(first.getUTCDate(),lastDay)));
      const rows=[];
      for(let d=+first+15*86400000;d<=+limit;d+=15*86400000)
        rows.push([iso(new Date(d)),tr("Rendez-vous","Meeting","لقاء")]);
      for(let i=atEnd?2:1;i<=(atEnd?4:3);i++){
        const due=new Date(Date.UTC(y,m+i,0));
        if(due>first&&due<=limit)rows.push([iso(due),tr("Contact et fiche mensuelle","Contact and monthly report","تواصل وتقرير شهري")]);
      }
      return rows.sort(([a],[b])=>a.localeCompare(b));
    };
    start.oninput=()=>{
      out.replaceChildren();const rows=events();save.disabled=!rows.length;
      for(const [date,label] of rows)add(out,"li",date+" · "+label);
    };
    save.onclick=async()=>{
      const rows=events(),before=start.value;
      if(!current()||!rows.length||save.disabled)return;
      save.disabled=start.disabled=true;
      try{
        const grant=await WATFirebase.db.collection("staffAccess").doc(user.uid).get({source:"server"});
        if(!current()||!root.isConnected||before!==start.value)return;
        if(grant.metadata.fromCache||grant.metadata.hasPendingWrites||grant.data()?.active!==true||grant.data().role!==role)return hide();
        const lines=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//WAT//Nour//FR"];
        const stamp=new Date().toISOString().replace(/[-:]/g,"").split(".")[0]+"Z";
        rows.forEach(([date,label],i)=>lines.push("BEGIN:VEVENT","UID:"+crypto.randomUUID()+"@wat.local","DTSTAMP:"+stamp,
          "DTSTART;VALUE=DATE:"+date.replaceAll("-",""),"SUMMARY:"+label,"CLASS:PRIVATE","END:VEVENT"));
        lines.push("END:VCALENDAR","");
        await exportPrivate("planning.ics",new Blob([lines.join("\r\n")],{type:"text/calendar;charset=utf-8"}));
      }catch{if(current())add(out,"li",tr("Accès indisponible","Access unavailable","الوصول غير متاح"))}
      finally{start.disabled=save.disabled=false}
    };
  }
  function show(user,staff,application){
    const stamp=epoch;
    route();el("drawer").hidden=false;
    html.dataset.compact="no";
    el("drawer").setAttribute("aria-expanded",String(matchMedia("(min-width:1024px)").matches));
    translation(el("welcome"),"textContent",()=>tr("Mon espace","My workspace","مساحتي"));
    if(staff?.role==="president"){
      const modules=el("modules");
      modules.replaceChildren(el("presNavigation").content.cloneNode(true));
      localize(modules);
      for(const toggle of modules.querySelectorAll(".navtoggle11")){
        toggle.onclick=()=>toggle.setAttribute("aria-expanded",String(!toggle.parentElement.classList.toggle("collapsed11")));
      }
      const agenda=el("presAgendaMenu");
      agenda.disabled=false;agenda.removeAttribute("title");
      agenda.onclick=()=>{selectPresidencyTab("agenda");drawer(false);focus("main")};
      navItem("site-institutionnel.html",tr("Site institutionnel","Website","الموقع الرسمي"));
    }
    dashboard(staff,application);
    if(location.hash==="#connexion"){
      history.replaceState(null,"",location.pathname+location.search);
      el("main").focus({preventScroll:true});
      window.scrollTo(0,0);
    }
    navItem("#main",el("accountType").textContent);
    if(!staff)return;
    if(staff.role==="president"){
      connectionStatus();
      for(const key of ["x17:agenda","govOpen12","s18:hub","x17:search","sync"]){
        const button=action(key);button.disabled=false;button.removeAttribute("title");
        button.onclick=()=>{
          if(key==="x17:search")action("search").click();
          else if(key==="sync")connectionStatus();
          else if(key==="x17:agenda"){selectPresidencyTab("agenda");focus("main")}
          else{if(key==="govOpen12")selectPresidencyTab("overview");focus(destinations[key])}
        };
      }
    }
    const scopes=Array.isArray(staff.scopes)?staff.scopes:[];
    const current=()=>epoch===stamp&&WATFirebase.auth.currentUser?.uid===user.uid;
    const hide=()=>{if(current()){reset();WATPilotage.clear();el("public").hidden=false;location.hash="connexion";el("message").hidden=false;el("message").textContent=tr("Accès à vérifier. Reconnectez-vous.","Check access. Sign in again.","تحقق من الصلاحيات وسجل الدخول مجددًا.")}};
    stop=WATFirebase.db.collection("staffAccess").doc(user.uid).onSnapshot({includeMetadataChanges:true},s=>{
      const data=s.data();
      if(s.metadata.hasPendingWrites||(!s.metadata.fromCache&&(data?.active!==true||data.role!==staff.role||!scopes.every(k=>data.scopes?.includes(k)))))hide();
    },hide);
    if(staff.role==="president"){
      decisions(current);
      const registers=[
        [["finance.read","finance.manage","finance.validate","finance.control.read"],"financeTransactions","soumise","finance.html",
          tr("Opérations financières soumises","Submitted finance entries","العمليات المالية المقدمة")],
        [["volunteers.read","volunteers.manage"],"volunteerApplications","en_attente","club-khuddam.html",
          tr("Candidatures Khuddam en attente","Pending Khuddam applications","طلبات خدام المعلقة")]
      ].filter(([rights])=>rights.some(k=>scopes.includes(k)));
      if(registers.length){
        const button=document.createElement("button");
        button.type="button";button.className="btn ghost";
        button.textContent=tr("Actualiser les dossiers en attente","Refresh pending records","تحديث الملفات المعلقة");
        button.onclick=async()=>{
          if(!current()||button.disabled)return;
          button.disabled=true;
          try{
            await Promise.all(registers.map(async ([,collection,status,href,label])=>{
              let detail=unavailable;
              try{
                const snap=await WATFirebase.db.collection(collection).where("status","==",status).limit(51).get({source:"server"});
                if(snap.metadata?.fromCache===false&&snap.metadata.hasPendingWrites===false){
                  detail=snap.size>50?tr("Plus de 50","Over 50","أكثر من ٥٠"):snap.size.toLocaleString(lang);
                }
              }catch{/* Aucun total déduit d'une lecture refusée. */}
              if(current())setReviewSource(label,[{label,detail,href}]);
            }));
          }finally{if(current())button.disabled=false}
        };
        button.id="refreshPendingRegisters";el("presReviewRows").before(button);
      }
    }
    if(["parrain","marraine"].includes(staff.role))mentorCalendar(user,current,hide,staff.role);
    const mandate=["governance.correspondence.read","governance.correspondence.draft"].every(k=>scopes.includes(k));
    if(mandate||["president","responsable_administratif","secretaire_general"].includes(staff.role)){
      el("writing").replaceChildren();compose(user,current,hide,staff.role,mandate);
    }
    for(const [name,page,label] of [
      ["members","administration",tr("Membres","Members","الأعضاء")],
      ["projects","projets",tr("Projets","Projects","المشاريع")],
      ["activities","activites",tr("Activités","Activities","الأنشطة")],
      ["programs","programmes",tr("Programmes","Programmes","البرامج")],
      ["volunteers","club-khuddam",tr("Volontaires","Volunteers","المتطوعون")]]){
      if(name==="members"&&!el("roleCards").querySelector('[data-measure="0"]'))continue;
      if(!scopes.includes(name+".read")&&!scopes.includes(name+".manage"))continue;
      const card=document.createElement("a"),caption=document.createElement("span"),number=document.createElement("strong");
      card.href=page+".html";card.className="kpi kpi-link5";caption.className="klabel";caption.textContent=label;
      number.className="kvalue";number.textContent="…";card.append(caption,number);el("counts").append(card);
      WATFirebase.db.collection(name).limit(201).get({source:"server"}).then(s=>{
        if(!current())return;
        if(!s.metadata.fromCache&&!s.metadata.hasPendingWrites&&s.size<=200)updateMeasure(name,s);
        if(staff.role==="president"&&!s.metadata.fromCache&&!s.metadata.hasPendingWrites&&s.size<=200&&["projects","activities"].includes(name)){
          const rows=s.docs.map(doc=>({...doc.data(),id:doc.id}));
          if(name==="projects")projects(rows);else activities(rows);
        }
        number.textContent=s.metadata.fromCache||s.metadata.hasPendingWrites?"—":s.size>200?tr("Plus de 200","Over 200","أكثر من ٢٠٠"):s.size.toLocaleString(lang);
      }).catch(()=>{if(current())number.textContent=unavailable});
    }
  }
  const templates={fr:[['lettre','Lettre administrative','Madame, Monsieur,\n\n[Présenter l’objet et le contexte.]\n\n[Préciser la demande ou la décision attendue.]\n\nVeuillez agréer, Madame, Monsieur, l’expression de nos salutations distinguées.'],['invitation','Invitation','Madame, Monsieur,\n\nNous avons l’honneur de vous inviter à [activité], le [date] à [heure], à [lieu].\n\n[Préciser les modalités de participation.]\n\nVeuillez agréer nos salutations distinguées.'],['note','Note de service','Contexte :\n\nInstructions :\n\nResponsables :\n\nÉchéance :\n\nSuivi :'],['rapport','Rapport','1. Objet et contexte\n\n2. Activités réalisées\n\n3. Résultats et difficultés\n\n4. Recommandations et suites'],['pv','Procès-verbal','Date et lieu :\nParticipants :\nOrdre du jour :\n\nDéroulement :\n\nDécisions et échéances :']],en:[['lettre','Administrative letter','Dear Sir or Madam,\n\n[State the subject and context.]\n\n[Specify the request or expected decision.]\n\nYours faithfully,'],['invitation','Invitation','Dear Sir or Madam,\n\nWe invite you to [event] on [date] at [time], [venue].\n\n[Participation details.]\n\nYours faithfully,'],['note','Internal memo','Context:\n\nInstructions:\n\nResponsible staff:\n\nDeadline:\n\nFollow-up:'],['rapport','Report','1. Purpose and context\n\n2. Activities\n\n3. Results and challenges\n\n4. Recommendations'],['pv','Minutes','Date and venue:\nAttendees:\nAgenda:\n\nDiscussion:\n\nDecisions and deadlines:']],ar:[['lettre','رسالة إدارية','السيد / السيدة المحترمة،\n\n[الموضوع والسياق]\n\n[الطلب أو القرار المنتظر]\n\nوتفضلوا بقبول فائق الاحترام.'],['invitation','دعوة','السيد / السيدة المحترمة،\n\nندعوكم إلى [النشاط] بتاريخ [التاريخ] في [المكان].\n\n[تفاصيل المشاركة]\n\nمع خالص الاحترام.'],['note','مذكرة داخلية','السياق:\n\nالتعليمات:\n\nالمسؤولون:\n\nالموعد النهائي:\n\nالمتابعة:'],['rapport','تقرير','١. الهدف والسياق\n\n٢. الأنشطة\n\n٣. النتائج والصعوبات\n\n٤. التوصيات'],['pv','محضر','التاريخ والمكان:\nالحضور:\nجدول الأعمال:\n\nالمناقشة:\n\nالقرارات والمواعيد:']]};
  templates.fr.push(["convention","Convention de partenariat",[
    "Projet et référence du dossier","Parties et mandat de leurs représentants","Objet, durée et échéances",
    "Engagements de chaque partie et livrables","Financement envisagé et pièces budgétaires",
    "Confidentialité et protection des bénéficiaires","Suivi, révision et résiliation","Annexes et visas à obtenir"
  ].map((line,i)=>(i+1)+". "+line).join("\n\n")]);
  templates.en.push(["convention","Partnership agreement",[
    "Project and file reference","Parties and representatives’ authority","Purpose, term and deadlines",
    "Responsibilities and deliverables","Proposed funding and budget evidence",
    "Confidentiality and safeguarding","Monitoring, amendments and termination","Annexes and approvals required"
  ].map((line,i)=>(i+1)+". "+line).join("\n\n")]);
  templates.ar.push(["convention","اتفاقية شراكة",[
    "المشروع ومرجع الملف","الأطراف وصلاحيات ممثليهم","الغرض والمدة والمواعيد",
    "التزامات كل طرف والمخرجات","التمويل المقترح ومستندات الميزانية",
    "السرية وحماية المستفيدين","المتابعة والتعديل والإنهاء","الملاحق والموافقات المطلوبة"
  ].map((line,i)=>(i+1)+". "+line).join("\n\n")]);
  function compose(user,current,hide,role,mandate){
    const root=el("writing");
    root.hidden=false;
    const add=(parent,tag,text,cls)=>{
      const n=document.createElement(tag);
      if(cls)n.className=cls;
      n.textContent=text;
      parent.append(n);
      return n;
    };
    root.append(el("composeLayout").content.cloneNode(true));
    localize(root);
    const bar=root.querySelector(".wat24-compose");
    const actions=bar.querySelector(".wat24-more-actions");
    for(const button of bar.querySelectorAll("button")){
      button.disabled=true;button.title=unavailable;
    }
    root.append(el("composeEditor").content.cloneNode(true));
    localize(root);
    const editor=root.querySelector("dialog"),form=editor.querySelector("form");
    const heading=editor.querySelector("h2");
    const draftBody=editor.querySelector(".dialogbody");
    const modelPicker=form.querySelector(".wat24-template");
    const insertModel=form.querySelector('[data-wat24="insert"]');
    const previewButton=form.querySelector('[data-wat24="preview"]');
    const preview=form.querySelector(".wat24-editor > div[hidden]");
    const close=()=>editor.close();
    editor.querySelector("#closeDraft").onclick=close;
    form.querySelector("[data-draft-cancel]").onclick=close;
    const connected=mandate&&WATFirebase.environment==="staging"&&WATFirebase.projectId==="wat-connect-staging"&&
      (window.WAT_ENABLE_DRAFTS===true||(location.origin==="https://wat-connect-staging.ongwafaalturathinternational.workers.dev"&&!!WATFirebase.webAppCheck))&&typeof WATFirebase.probeWebAppCheck==="function";
    function connectedDraftLabel(){
      return connected?tr("Brouillon sans signature ni envoi","Unsigned, unsent draft","مسودة غير موقعة وغير مرسلة"):"";
    }
    const draft=()=>connectedDraftLabel()||tr("Brouillon local • sans transmission ni archivage","Local draft • no sending or archiving","مسودة محلية دون إرسال أو أرشفة");
    translation(draftBody.querySelector("[data-draft-notice]"),"textContent",draft);
    const localTools=add(form,"details","","draft-local-tools");
    add(localTools,"summary",tr("Copie chiffrée et reprise","Encrypted copy and recovery","النسخة المشفرة والاستعادة"));
    const localActions=add(localTools,"div","","draft-local-actions");
    function field(label,tag="input"){
      const box=add(localTools,"label","","field");
      const text=document.createTextNode("");box.append(text);
      translation(text,"data",label);
      const input=add(box,tag,"");
      input.required=true;
      input.dir="auto";
      input.autocomplete="off";
      return input;
    }
    const {external:to,name:subject,body,date,direction,ref:reference}=form.elements;
    const documentFields=[to,subject,body,date,direction,reference];
    for(const input of documentFields)input.dir="auto";
    modelPicker.replaceChildren(new Option("",""));
    translation(modelPicker.options[0],"textContent",()=>tr("Choisir un modèle","Choose a template","اختر قالبًا"));
    const modelLabel=key=>templates[lang].find(model=>model[0]===key)[1];
    for(const [key] of templates.fr){
      const option=new Option("",key);
      modelPicker.append(option);
      translation(option,"textContent",()=>modelLabel(key));
    }
    let kind,initial,savedSnapshot;
    const fields=()=>[kind,...documentFields.map(input=>input.value)];
    const snapshot=()=>JSON.stringify(fields());
    const hasEdits=()=>Boolean(kind)&&snapshot()!==savedSnapshot;
    const citation=add(localTools,"p","");
    citation.hidden=true;
    editor.addEventListener("focusin",()=>{
      if(kind==="convention"){
        citation.hidden=false;
        citation.textContent=tr("Pour consulter les registres depuis la copie chiffrée, citez [PROJET:référence] et [DEC:référence] dans le texte.","Cite [PROJET:reference] and [DEC:reference] to check registers from the encrypted copy.","أدرج [PROJET:المرجع] و[DEC:المرجع] للمراجعة من النسخة المشفرة.");
        return;
      }
      citation.hidden=kind!=="pv"||window.WAT_ENABLE_INSTITUTIONAL_READ!==true;
      if(!citation.hidden)citation.textContent=tr("Pour consulter une décision depuis la copie chiffrée, citez sa référence dans le texte au format [DEC:REF-001].","To check a decision from a saved copy, cite it in the text as [DEC:REF-001].","للاطلاع على قرار من النسخة المحفوظة، اكتب مرجعه هكذا [DEC:REF-001].");
    });
    function updatePreview(){
      preview.replaceChildren();
      preview.className="wat24-letter-preview";
      const mark=document.createElement("img");mark.src="wat-ong.png";mark.alt="ONG Wafa Al-Turath";preview.append(mark);
      add(preview,"p",draft(),"wat24-draftmark");
      add(preview,"h3",subject.value||heading.textContent);
      add(preview,"p",[date.value,to.value,plainRef(reference.value)].filter(Boolean).join(" · "));
      add(preview,"p",body.value);
    }
    previewButton.onclick=()=>{preview.hidden=!preview.hidden;if(!preview.hidden)updatePreview()};
    for(const input of documentFields)input.addEventListener("input",()=>{if(!preview.hidden)updatePreview()});
    insertModel.onclick=()=>{
      const model=templates[lang].find(entry=>entry[0]===modelPicker.value);
      if(!model)return;
      if(body.value&&body.value!==initial&&!confirm(tr("Remplacer le texte par le modèle ?","Replace the text with the template?","استبدال النص بالقالب؟")))return;
      initial=body.value=model[2];
      if(!preview.hidden)updatePreview();
    };
    for(const [key] of templates.fr){
      const code={lettre:"mail",note:"doc",invitation:"meeting",pv:"pv"}[key];
      const btn=code?action("s18:new:"+code):add(actions,"button","","btn secondary");
      if(!code)translation(btn,"textContent",()=>modelLabel(key));
      btn.disabled=false;btn.removeAttribute("title");
      btn.onclick=()=>{
        if(kind!==key){
          if(kind&&hasEdits()&&!confirm(tr("Remplacer le brouillon ?","Replace draft?","استبدال المسودة؟")))return;
          form.reset();revision=0;kind=key;initial="";
          translation(heading,"textContent",()=>modelLabel(key));
          date.value=todayInBenin();preview.hidden=true;savedSnapshot=snapshot();
        }
        if(!editor.open)editor.showModal();
        subject.focus();
      };
    }
    const download=form.querySelector('[data-wat24="export"]');
    download.onclick=()=>form.requestSubmit();
    const status=add(draftBody,"p",""); status.setAttribute("role","status");
    // Le secret de reprise reste dans la session de saisie et ne quitte jamais le navigateur.
    const slot=JSON.stringify(["wat-draft",WATFirebase.projectId,user.uid,role]);
    // Le premier emplacement reste compatible avec les copies antérieures.
    const shelf=field(()=>tr("Emplacement local de la copie","Local copy slot","موضع النسخة المحلية"),"select");
    shelf.dataset.draftShelf="";
    const localKey=i=>i===0?slot:JSON.stringify(["wat-draft",WATFirebase.projectId,user.uid,role,i]);
    const updateShelf=()=>{
      for(const option of shelf.options){
        let label=tr("Indisponible","Unavailable","غير متاح");
        try{label=localStorage.getItem(localKey(option.index))===null?tr("Libre","Empty","فارغ"):tr("Occupé","In use","مستخدم")}catch{}
        option.textContent=tr("Copie ","Copy ","نسخة ")+(option.index+1)+" · "+label;
      }
    };
    for(let i=0;i<8;i++)shelf.append(new Option("",String(i)));
    updateShelf();
    shelf.onfocus=updateShelf;
    shelf.onchange=()=>{
      secret.value="";
      status.textContent=tr("Texte conservé. Utilisez Reprendre pour ouvrir la copie choisie.","Text kept. Use Resume to open the selected copy.","تم الاحتفاظ بالنص. استخدم الاستعادة لفتح النسخة المختارة.");
    };
    const secret=field(()=>tr("Phrase de reprise personnelle (12 caractères minimum, distincte du mot de passe du compte)","Separate draft passphrase (12 characters minimum, different from the account password)","عبارة منفصلة للمسودة (١٢ حرفًا على الأقل، مختلفة عن كلمة مرور الحساب)"));
    secret.type="password";secret.required=false;secret.autocomplete="off";
    const save=form.querySelector("[data-draft-save]");
    const recover=add(localActions,"button",tr("Reprendre le brouillon","Resume draft","استعادة المسودة"),"btn secondary");
    const remove=add(localActions,"button",tr("Effacer la copie locale","Delete local copy","حذف النسخة المحلية"),"btn secondary");
    const sendCopy=add(localActions,"button",tr("Exporter la copie chiffrée","Export encrypted copy","تصدير نسخة مشفرة"),"btn secondary");
    const receive=add(localActions,"button",tr("Ouvrir une copie chiffrée","Open an encrypted copy","فتح نسخة مشفرة"),"btn secondary");
    const packButton=add(localActions,"button",tr("Exporter les copies de cette phrase","Export copies using this passphrase","تصدير النسخ بهذه العبارة"),"btn secondary");
    const mergeButton=add(localActions,"button",tr("Importer les copies sur cet appareil","Import copies on this device","استيراد النسخ على هذا الجهاز"),"btn secondary");
    packButton.type=mergeButton.type="button";
    const bundleFile=add(form,"input","");
    bundleFile.type="file";bundleFile.hidden=true;bundleFile.accept=".json";bundleFile.dataset.bundle="";
    packButton.onclick=()=>local("pack");
    mergeButton.onclick=()=>bundleFile.click();
    bundleFile.onchange=()=>{const selected=bundleFile.files[0];bundleFile.value="";if(selected)local("merge",selected)};
    const file=add(form,"input","");
    file.type="file";file.hidden=true;file.accept=".json";
    for(const b of [save,recover,remove,sendCopy,receive])b.type="button";
    // PR 253 : comparer les octets de l'original à la référence de cette version.
    const mark=/ · SHA256:([0-9a-f]{64})$/;
    const bundleMark=/ · WAT-V([1-9]\d{0,4})-([1-9]\d?):([0-9a-f]{64})$/;
    const pendingMark=/ · WAT-V([1-9]\d{0,4})$/;
    const baseRef=value=>(value||"").replace(bundleMark,"").replace(pendingMark,"");
    const digestBytes=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),n=>n.toString(16).padStart(2,"0")).join("");
    // Le contenu et les pièces sont liés au même numéro de version sans modifier le format GED.
    function versionControl(parent,read,live,slot){
      const draft=slot===undefined;
      const block=add(parent,"div","");
      const choose=add(block,"button",draft?tr("Associer ou vérifier un dossier de pièces","Link or verify a document set","ربط حزمة مستندات أو التحقق منها"):tr("Vérifier cette version et ses pièces","Check this version and its files","التحقق من هذا الإصدار ومستنداته"),"btn secondary");
      choose.type="button";
      add(block,"p",tr("PV, convention ou courrier. Renseignez la référence et le texte. Sélectionnez ensemble 1 à 20 pièces, 10 Mio chacune et 40 Mio au total. Aucune signature.","Minutes, agreement or letter. Enter reference and text. Select 1–20 files together, up to 10 MiB each and 40 MiB total. No signature.","محضر أو اتفاقية أو رسالة. أدخل المرجع والنص وحدد من 1 إلى 20 ملفًا بحد أقصى 10 ميغابايت للملف و40 للمجموع. دون توقيع."));
      const result=add(block,"p","");result.setAttribute("aria-live","polite");
      const file=document.createElement("input");file.type="file";file.multiple=true;
      let generation=0,captured;
      function invalidate(){generation++;captured=null;result.replaceChildren();choose.disabled=false}
      choose.onclick=()=>{invalidate();if(live()){captured=snapshot();file.click()}};
      file.onchange=async()=>{
        const items=[...file.files];file.value="";
        const ticket=++generation;
        const valid=()=>generation===ticket&&block.isConnected&&live()&&captured===snapshot();
        if(!valid()||!items.length)return;
        const values=read(),ref=values[6]||"",old=bundleMark.exec(ref);
        const number=Number(old?.[1]||pendingMark.exec(ref)?.[1]||1);
        const base=baseRef(ref).trim();
        choose.disabled=true;
        const mismatch=tr("Dossier différent. Vérifiez le texte, la référence et chacune des pièces.","Different set. Check text, reference and all files.","حزمة مختلفة. راجع النص والمرجع والمستندات.");
        try{
          if(!base||!values[2].trim()||!values[3].trim()||!values[4]||/ · (SHA256:|WAT-V)/.test(base)||
             items.length>20||items.some(f=>!f.size||f.size>10485760)||items.reduce((n,f)=>n+f.size,0)>41943040)throw Error();
          const hashes=[];
          for(const item of items){
            const hash=await digestBytes(await item.arrayBuffer());
            if(!valid())return;
            if(hashes.includes(hash)){result.textContent=tr("Même pièce sélectionnée deux fois.","Duplicate file.","تم اختيار المستند مرتين.");return}
            hashes.push(hash);
          }
          const manifest=JSON.stringify(["WAT-GED",number,...values.slice(0,6),base,hashes.sort()]);
          const next=base+" · WAT-V"+number+"-"+items.length+":"+await digestBytes(encode(manifest));
          if(!valid()||!await authorized()||!valid())return;
          if(old){
            result.textContent=ref===next?tr("Version et pièces concordantes.","Version and files match.","الإصدار والمستندات متطابقة."):mismatch;
            if(!draft&&ref===next&&number<99999){
              const fork=add(result,"button",tr("Préparer la version suivante","Prepare next version","إعداد الإصدار التالي"),"btn secondary");
              fork.type="button";
              fork.onclick=async()=>{
                if(!valid()||fork.disabled||save.disabled||autoBusy)return;
                fork.disabled=true;
                try{
                  if(!await authorized()||!valid()||save.disabled||autoBusy)return;
                  const free=Array.from(shelf.options).find(o=>localStorage.getItem(localKey(o.index))===null);
                  if(!free){result.textContent=tr("Aucune copie libre. Version conservée.","No empty slot. Version preserved.","لا توجد خانة فارغة. تم حفظ الإصدار.");return}
                  if(hasEdits()&&!confirm(tr("Remplacer la saisie en cours par une nouvelle version ?","Replace current input with a new version?","استبدال الإدخال بإصدار جديد؟")))return;
                  if(!valid()||localStorage.getItem(localKey(free.index))!==null)return;
                  stopAuto();clearHits();secret.value="";revision=0;clearOriginal();
                  shelf.selectedIndex=free.index;modelPicker.value="";initial="";savedSnapshot=undefined;
                  [kind,to.value,subject.value,body.value,date.value,direction.value]=values;
                  reference.value=base+" · WAT-V"+(number+1);
                  translation(heading,"textContent",()=>modelLabel(kind));
                  if(!preview.hidden)updatePreview();
                  status.textContent=tr("Nouvelle copie. Après modification, associez les pièces puis enregistrez. Version précédente conservée.","New copy. Link files after editing, then save. Previous version preserved.","نسخة جديدة. اربط الملفات بعد التحرير ثم احفظ. الإصدار السابق محفوظ.");
                  body.focus();
                }catch{if(valid())result.textContent=tr("Copie indisponible.","Copy unavailable.","النسخة غير متاحة.")}
                finally{fork.disabled=false}
              };
            }
          }else{
            if(!draft||next.length>reference.maxLength)throw Error();
            reference.value=next;reference.dispatchEvent(new Event("input",{bubbles:true}));
            result.textContent=tr("Version liée. Enregistrez la copie chiffrée.","Version linked. Save the encrypted copy.","تم ربط الإصدار. احفظ النسخة المشفرة.");
          }
        }catch{if(valid())result.textContent=tr("Vérifiez les champs, l’accès et les limites des fichiers.","Check fields, access and file limits.","تحقق من الحقول والصلاحيات وحدود الملفات.")}
        finally{if(ticket===generation)choose.disabled=false}
      };
      if(draft){
        for(const input of documentFields)input.addEventListener("input",invalidate);
        editor.addEventListener("close",invalidate);form.addEventListener("reset",invalidate);
      }
      return invalidate;
    }
    const plainRef=value=>baseRef((value||"").replace(mark,""));
    function originalControl(parent,readRef,live,attach=false){
      const group=add(parent,"div","");
      add(group,"p",attach?tr("Associez un original à une référence renseignée ou comparez-le à son empreinte. 10 Mio maximum. Seule l’empreinte accompagne le brouillon chiffré.","Link an original to an existing reference or compare it. Up to 10 MiB. Only the digest accompanies the encrypted draft.","اربط المستند بمرجع أو قارنه بالبصمة. الحد 10 ميغابايت. تُحفظ البصمة فقط مع المسودة المشفرة."):"");
      const button=add(group,"button",attach?tr("Associer ou vérifier l’original","Link or check original","ربط الأصل أو التحقق منه"):tr("Vérifier l’original de la copie","Check stored copy against original","مقارنة النسخة بالأصل"),"btn secondary");
      button.type="button";
      const file=document.createElement("input");file.type="file";
      const result=add(group,"p","");result.setAttribute("aria-live","polite");
      const failed=()=>tr("Vérification impossible. Vérifiez la référence, la taille et votre accès.","Check unavailable. Review reference, file size and access.","تعذر التحقق. راجع المرجع والحجم والصلاحيات.");
      let ticket=0,captured;
      function invalidate(){ticket++;captured=null;result.textContent="";button.disabled=false}
      button.onclick=()=>{
        invalidate();
        if(!live())return;
        captured=snapshot();
        file.click();
      };
      file.onchange=async()=>{
        const selected=file.files[0];file.value="";
        const id=++ticket,ref=readRef(),old=mark.exec(ref);
        const valid=()=>id===ticket&&live()&&group.isConnected&&captured===snapshot()&&readRef()===ref;
        if(!selected||!valid())return;
        button.disabled=true;
        try{
          if(!selected.size||selected.size>10485760||(!old&&(!attach||!ref.trim()||ref.includes("SHA256:")||ref.includes(" · WAT-V"))))throw Error();
          const data=await selected.arrayBuffer();
          const digest=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",data)),n=>n.toString(16).padStart(2,"0")).join("");
          if(!valid()||!await authorized()||!valid())return;
          if(old){
            result.textContent=old[1]===digest?tr("Empreinte conforme à cette référence.","Digest matches this reference.","البصمة مطابقة لهذا المرجع."):tr("Original différent. Référence conservée.","Different original. Reference preserved.","الأصل مختلف. تم الاحتفاظ بالمرجع.");
          }else{
            const next=ref.trim()+" · SHA256:"+digest;
            if(next.length>reference.maxLength)throw Error();
            reference.value=next;reference.dispatchEvent(new Event("input",{bubbles:true}));
            result.textContent=tr("Empreinte ajoutée à la référence. Conservez le fichier original séparément.","Digest added. Keep the original separately.","أُضيفت البصمة. احفظ الأصل بشكل منفصل.");
          }
        }catch{if(valid())result.textContent=failed()}
        finally{if(id===ticket)button.disabled=false}
      };
      if(attach){
        for(const input of documentFields)input.addEventListener("input",invalidate);
        editor.addEventListener("close",invalidate);
        form.addEventListener("reset",invalidate);
      }
      return invalidate;
    }
    const clearSingle=originalControl(localTools,()=>reference.value,()=>current()&&editor.open&&localTools.open&&!save.disabled&&!autoBusy,true);
    const clearBundle=versionControl(localTools,fields,()=>current()&&editor.open&&localTools.open&&!save.disabled&&!autoBusy);
    const clearOriginal=()=>{clearSingle();clearBundle()};
    const encode=s=>new TextEncoder().encode(s);
    const random=n=>crypto.getRandomValues(new Uint8Array(n));
    async function authorized(){
      const snap=await WATFirebase.db.collection("staffAccess").doc(user.uid).get({source:"server"});
      if(!current())return false;
      if(snap.metadata.fromCache||snap.metadata.hasPendingWrites||snap.data()?.active!==true||snap.data()?.role!==role){hide();return false}
      return true;
    }
    let revision=0;
    let autoKey,autoOption,autoTimer,autoVersion=0,autoBaseline,autoBusy=false;
    function stopAuto(){
      clearTimeout(autoTimer);autoVersion++;autoKey=autoBaseline=undefined;
      if(autoOption)autoOption.checked=false;
    }
    function scheduleAuto(delay=1600){
      clearTimeout(autoTimer);
      if(autoKey&&current()&&editor.open)autoTimer=setTimeout(syncAuto,delay);
    }
    async function syncAuto(){
      if(!autoKey||!current()||!editor.open||!navigator.onLine)return;
      if(autoBusy||save.disabled)return scheduleAuto();
      const version=autoVersion,key=autoKey,base=revision,captured=snapshot();
      const valid=()=>version===autoVersion&&key===autoKey&&current()&&editor.open&&revision===base;
      autoBusy=true;
      try{
        if(!await authorized()||!valid())return;
        if(autoBaseline===captured){
          const remote=await exchange(null,valid);
          if(!valid()||snapshot()!==captured||remote.revision===base)return;
          if(remote.revision<base||!remote.record)throw Error("conflict");
          const values=await unseal(remote.record,key);
          if(!valid()||snapshot()!==captured||!await authorized()||!valid()||snapshot()!==captured)return;
          if(!Array.isArray(values)||values.length!==7||!values.every(x=>typeof x==="string")||values[0]!==kind)throw Error("conflict");
          clearOriginal();
          [,to.value,subject.value,body.value,date.value,direction.value,reference.value]=values;
          revision=remote.revision;initial=body.value;
          autoBaseline=savedSnapshot=snapshot();
          if(!preview.hidden)updatePreview();
        }else{
          const record=await seal(captured,key);
          if(!valid()||snapshot()!==captured)return;
          const saved=await exchange({expected:base,record},valid);
          if(!valid())return;
          if(saved.revision!==base+1)throw Error("conflict");
          revision=saved.revision;autoBaseline=savedSnapshot=captured;
        }
        status.textContent=tr("GED synchronisée","Draft synced","تمت المزامنة")+" · "+revision;
      }catch(error){
        if(valid()){
          stopAuto();
          status.textContent=error.message==="conflict"?tr("Conflit GED. Exportez votre version avant de reprendre.","Conflict. Export your version before reloading.","تعارض. صدّر نسختك قبل الاستعادة."):
            tr("Synchronisation suspendue. Texte conservé dans l’éditeur.","Sync paused. Text kept in editor.","توقفت المزامنة. النص باق في المحرر.");
        }
      }finally{autoBusy=false}
    }
    function derive(material,salt){
      return crypto.subtle.deriveKey({name:"PBKDF2",hash:"SHA-256",iterations:600000,salt},material,{name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
    }
    const params=iv=>({name:"AES-GCM",iv,additionalData:encode(slot)});
    async function seal(text,material){
      const salt=random(16),iv=random(12);
      const cipher=await crypto.subtle.encrypt(params(iv),await derive(material,salt),encode(text));
      return JSON.stringify([[...salt],[...iv],[...new Uint8Array(cipher)]]);
    }
    async function unseal(source,material){
      const data=JSON.parse(source);
      if(!Array.isArray(data)||data.length!==3||!data.every(a=>Array.isArray(a)&&a.every(n=>Number.isInteger(n)&&n>=0&&n<=255))||
         data[0].length!==16||data[1].length!==12||data[2].length<16)throw Error();
      const [salt,iv,cipher]=data.map(a=>new Uint8Array(a));
      const bytes=await crypto.subtle.decrypt(params(iv),await derive(material,salt),cipher);
      return JSON.parse(new TextDecoder().decode(bytes));
    }
    async function exchange(command,valid=current){
      if(command&&encode(JSON.stringify(command)).length>65536)throw Error("size");
      if(!connected||!current()||(await WATFirebase.probeWebAppCheck()).status!=="verified"||!current())throw Error();
      const [session,attestation]=await Promise.all([user.getIdToken(),(WATFirebase.webAppCheck||firebase.appCheck()).getToken()]);
      if(!valid()||!current()||!attestation.token||!session)throw Error();
      const response=await fetch("/api/institutional/draft",{
        method:command?"POST":"GET",redirect:"error",cache:"no-store",credentials:"omit",
        headers:{"Authorization":"Bearer "+session,"X-Firebase-AppCheck":attestation.token,"Content-Type":"application/json"},
        body:command?JSON.stringify(command):undefined
      });
      if(response.status===409)throw Error("conflict");
      if(!current()||!response.ok)throw Error();
      const entry=await response.json();
      if(!current()||!Number.isSafeInteger(entry.revision)||entry.revision<0)throw Error();
      return entry;
    }
    if(connected){
      autoOption=field(()=>tr("Synchroniser ce brouillon fictif après enregistrement ou reprise GED, tant que cet éditeur reste ouvert","Sync this test draft after saving or loading it while this editor is open","مزامنة المسودة التجريبية بعد حفظها أو استعادتها ما دام المحرر مفتوحًا"));
      autoOption.type="checkbox";autoOption.required=false;
      autoOption.onchange=()=>{if(!autoOption.checked)stopAuto()};
      for(const input of documentFields)input.addEventListener("input",()=>scheduleAuto());
      insertModel.addEventListener("click",()=>scheduleAuto());
      editor.addEventListener("close",stopAuto);form.addEventListener("reset",stopAuto);
      const resume=()=>{if(!current()||!form.isConnected){stopAuto();window.removeEventListener("online",resume);window.removeEventListener("focus",resume);return}scheduleAuto(250)};
      window.addEventListener("online",resume);window.addEventListener("focus",resume);
      const upload=add(localActions,"button",tr("Enregistrer le brouillon en GED","Save draft in document storage","حفظ المسودة في إدارة الوثائق"),"btn secondary");
      const pull=add(localActions,"button",tr("Reprendre depuis la GED","Load from document storage","استعادة من إدارة الوثائق"),"btn secondary");
      const compare=add(localActions,"button",tr("Comparer avec la GED","Compare with stored draft","مقارنة بالمسودة المحفوظة"),"btn secondary");
      compare.type="button";compare.onclick=()=>local("compare");
      upload.type=pull.type="button";
      upload.onclick=()=>local("upload");pull.onclick=()=>local("pull");
    }
    const query=field(()=>tr("Dans les copies locales (référence, date, destinataire ou texte)","Search local copies by reference, date, recipient or text","بحث بالمرجع أو التاريخ أو المستلم أو النص"));
    query.required=false;query.type="search";query.maxLength=100;query.spellcheck=false;
    const find=add(localTools,"button",tr("Rechercher avec la phrase de reprise","Search with draft passphrase","بحث بعبارة الاستعادة"),"btn secondary");
    find.type="button";find.onclick=()=>local("search");
    const hits=add(localTools,"div","");
    hits.setAttribute("aria-live","polite");hits.dataset.draftResults="";
    const reader=add(localTools,"article","");
    reader.dataset.draftReader="";reader.tabIndex=-1;reader.hidden=true;
    reader.style.cssText="overflow-wrap:anywhere;white-space:pre-wrap;max-width:100%";
    let generation=0,expiry,reading=0;
    function agreementProjects(text,live){
      const ids=[...new Set(Array.from(text.matchAll(/\[PROJET:([A-Za-z0-9_-]{1,128})\]/g),m=>m[1]))];
      if(!ids.length||WATFirebase.environment!=="staging"||WATFirebase.projectId!=="wat-connect-staging")return;
      if(ids.length>10){
        add(reader,"p",tr("Limitez la consultation à dix projets par convention.","Limit each agreement to ten projects.","عشرة مشاريع كحد أقصى لكل اتفاقية."));
        return;
      }
      const check=add(reader,"button",tr("Vérifier les projets cités","Check cited projects","التحقق من المشاريع المذكورة"),"btn secondary");
      check.type="button";
      const result=add(reader,"div","");result.setAttribute("aria-live","polite");
      const current=()=>live()&&user.emailVerified&&WATFirebase.auth.currentUser===user&&check.isConnected;
      const denied=()=>tr("Projet non confirmé dans votre périmètre.","Project not confirmed within your access.","المشروع غير مؤكد ضمن صلاحياتك.");
      async function allowed(){
        if(!current())return false;
        const snap=await WATFirebase.db.collection("staffAccess").doc(user.uid).get({source:"server"});
        const staff=snap.data();
        return current()&&snap.metadata.fromCache===false&&snap.metadata.hasPendingWrites===false&&staff?.active===true&&staff.role===role&&
          Array.isArray(staff.scopes)&&staff.scopes.some(s=>s==="projects.read"||s==="projects.manage");
      }
      check.onclick=async()=>{
        if(check.disabled)return;
        check.disabled=true;result.replaceChildren();
        try{
          if(!await allowed()||!current())throw Error();
          const rows=await Promise.all(ids.map(async id=>{
            try{
              const snap=await WATFirebase.db.collection("projects").doc(id).get({source:"server"});
              if(!snap.exists||snap.id!==id||snap.metadata.fromCache!==false||snap.metadata.hasPendingWrites!==false)return null;
              const item=snap.data();
              return typeof item?.name==="string"&&item.name.trim()?{id,name:item.name}:null;
            }catch{return null}
          }));
          if(!await allowed()||!current())throw Error();
          add(result,"p",tr("Une référence ne vaut ni signature ni engagement financier.","References do not establish signature or financial commitment.","الإشارة لا تعني توقيعًا أو التزامًا ماليًا."));
          rows.forEach((row,i)=>{
            if(!row){add(result,"p",ids[i]+" · "+denied());return}
            const link=add(result,"a",row.id+" · "+row.name,"btn secondary");
            link.href="projets.html#fiche="+encodeURIComponent(row.id);
            link.target="_blank";link.rel="noopener noreferrer";
          });
        }catch{if(current())result.textContent=denied()}
        finally{check.disabled=false}
      };
    }
    let decisionSession;
    function decisionReview(text,live){
      if(window.WAT_ENABLE_INSTITUTIONAL_READ!==true||WATFirebase.environment!=="staging"||WATFirebase.projectId!=="wat-connect-staging")return;
      const refs=new Set(Array.from(text.matchAll(/\[DEC:([A-Za-z0-9_-]{1,128})\]/g),m=>m[1]));
      const valid=()=>live()&&WATFirebase.auth.currentUser===user&&user.emailVerified===true;
      if(!refs.size)return;
      const button=add(reader,"button",tr("Consulter les décisions citées","Check cited decisions","مراجعة القرارات المذكورة"),"btn secondary");
      button.type="button";
      const output=add(reader,"div","");output.setAttribute("aria-live","polite");
      const denied=()=>tr("Décisions indisponibles pour cette session.","Decisions unavailable in this session.","القرارات غير متاحة في هذه الجلسة.");
      function show(data){
        output.replaceChildren();
        if(!data||!valid())return;
        if(!data.areas?.includes("decisions")||!Array.isArray(data.decisions)){output.textContent=denied();return}
        const states={
          verified:tr("vérifiée","verified","موثق"),unverified:tr("non vérifiée","unverified","غير موثق"),
          recorded:tr("enregistrée","recorded","مسجل"),pending:tr("en attente","pending","قيد الانتظار"),
          scheduled:tr("à venir","scheduled","مرتقب"),withdrawn:tr("retirée","withdrawn","مسحوب"),expired:tr("expirée","expired","منتهي")
        };
        add(output,"p",tr("Consultation par référence. La copie locale ne prouve ni la signature ni l’autorisation d’exécuter.","Reference lookup only. This copy does not prove signature or authority to execute.","استعلام بالمرجع فقط. لا تثبت النسخة التوقيع أو الإذن بالتنفيذ."));
        for(const ref of refs){
          const matches=data.decisions.filter(d=>d?.reference===ref);
          const d=matches[0];
          const row=add(output,"p",ref+" · ");row.dir="auto";
          if(matches.length!==1||d.minutes!=="signed"||!Number.isSafeInteger(d.minutesRevision)||d.minutesRevision<=0||
             !["verified","unverified"].includes(d.adoption)||!["pending","scheduled","withdrawn","expired","recorded"].includes(d.authorization)||
             !["pending","recorded"].includes(d.execution)){
            row.append(tr("Non confirmé dans votre périmètre","Unconfirmed in your scope","غير مؤكد ضمن صلاحياتك"));continue;
          }
          const lines=[tr("PV signé du registre, révision","Registered signed minutes, revision","إصدار المحضر الموقع بالسجل")+" "+d.minutesRevision,
            tr("Adoption","Adoption","الاعتماد")+" "+states[d.adoption],
            tr("Autorisation","Authorization","الإذن")+" "+states[d.authorization],
            tr("Exécution","Execution","التنفيذ")+" "+states[d.execution]];
          if(typeof d.dueOn==="string"&&/^\d{4}-\d\d-\d\d$/.test(d.dueOn))lines.push(tr("Échéance","Due","الأجل")+" "+d.dueOn);
          row.append(lines.join(" · "));
        }
      }
      button.onclick=async()=>{
        if(button.disabled||!valid())return;
        button.disabled=true;output.replaceChildren();
        try{
          const {bindInstitutionalSession}=await import("./wat-institutional-client.mjs");
          if(!valid()||!await authorized()||!valid())return;
          if(decisionSession){await decisionSession.refresh();return}
          decisionSession=bindInstitutionalSession({auth:WATFirebase.auth,showWorkspace:show,showStatus(value){
            if(!valid())return;
            button.disabled=value==="loading";
            if(["denied","signIn","unavailable"].includes(value))output.textContent=denied();
          }});
        }catch{if(valid()){output.textContent=denied();button.disabled=false}}
      };
    }
    function closeReader(){reading++;decisionSession?.close();decisionSession=undefined;reader.hidden=true;reader.replaceChildren()}
    function clearHits(){generation++;clearTimeout(expiry);closeReader();hits.replaceChildren()}
    editor.addEventListener("close",clearHits);
    editor.addEventListener("focusout",()=>{if(!current())clearHits()});
    const conceal=()=>{if(document.hidden)clearHits()};
    document.addEventListener("visibilitychange",conceal);
    const watcher=new MutationObserver(()=>{
      if(!editor.isConnected){clearHits();document.removeEventListener("visibilitychange",conceal);watcher.disconnect()}
    });
    watcher.observe(root,{childList:true});
    query.oninput=clearHits;
    query.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();find.click()}};
    shelf.addEventListener("change",clearHits);
    form.addEventListener("reset",clearHits);
    localTools.ontoggle=()=>{if(!localTools.open){clearHits();secret.value=query.value=""}};
    const normalizeTerm=value=>value.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().trim();
    function compareDraft(remote,values,captured,active){
      const live=()=>active===generation&&editor.open&&localTools.open&&current()&&!document.hidden&&snapshot()===captured;
      if(!live())return;
      if(!Array.isArray(values)||values.length!==7||values[0]!==kind||!values.every(v=>typeof v==="string")||
        remote.revision<revision||!["in","out"].includes(values[5]))throw Error();
      const names=[tr("Correspondant","Correspondent","المراسل"),tr("Objet","Subject","الموضوع"),
        tr("Texte","Body","النص"),tr("Date","Date","التاريخ"),tr("Sens","Direction","الاتجاه"),tr("Référence","Reference","المرجع")];
      const choices=[];
      add(reader,"strong",tr("Comparaison GED","Draft comparison","مقارنة المسودة")+" · "+remote.revision);
      const display=(i,value)=>i===4?[...direction.options].find(o=>o.value===value)?.textContent:value||"—";
      documentFields.forEach((field,i)=>{
        const value=values[i+1];
        if(field.value===value)return;
        const check=field.cloneNode(false);
        if(field!==direction){check.value=value;if(check.value!==value||(check.maxLength>=0&&value.length>check.maxLength))throw Error()}
        const section=add(reader,"fieldset","");
        add(section,"legend",names[i]);
        add(section,"p",tr("Ici","Here","هنا")+" · "+display(i,field.value));
        add(section,"p","GED · "+display(i,value));
        const label=add(section,"label",tr("Retenir la valeur GED","Use stored value","اختيار القيمة المحفوظة"));
        const option=add(label,"input","");option.type="checkbox";option.dataset.draftField=field.name;
        choices.push({field,option,value});
      });
      if(!choices.length)add(reader,"p",tr("Textes identiques","Identical contents","محتوى متطابق"));
      add(reader,"p",tr("Les champs non cochés restent locaux. Vérifiez puis enregistrez séparément en GED. Synchronisation automatique suspendue.",
        "Unchecked fields stay local. Review and save separately. Automatic sync paused.","تظل القيم غير المحددة محلية. راجع واحفظ بشكل منفصل. المزامنة متوقفة."));
      const apply=add(reader,"button",tr("Préparer la version retenue","Prepare selected version","إعداد النسخة المختارة"),"btn primary");
      apply.type="button";
      apply.onclick=async()=>{
        if(!live()||apply.disabled)return;
        apply.disabled=true;
        try{
          if(!await authorized()||!live())return;
          if(!confirm(tr("Appliquer cette sélection dans l’éditeur uniquement ?","Apply this selection to the editor only?","تطبيق الاختيار في المحرر فقط؟")))return;
          if(!live())return;
          for(const c of choices)if(c.option.checked)c.field.value=c.value;
          revision=remote.revision;
          clearOriginal();savedSnapshot=JSON.stringify(values);
          clearHits();if(!preview.hidden)updatePreview();
          status.textContent=tr("Sélection appliquée. GED inchangée.","Selection applied. Stored draft unchanged.","تم الاختيار دون تغيير النسخة المحفوظة.");
          body.focus();
        }catch{if(live())clearHits()}
        finally{apply.disabled=false}
      };
      const close=add(reader,"button",tr("Fermer la comparaison","Close comparison","إغلاق المقارنة"),"btn secondary");
      close.type="button";close.onclick=clearHits;
      reader.hidden=false;reader.focus();expiry=setTimeout(clearHits,60000);
      status.textContent=tr("Comparaison disponible une minute.","Comparison available for one minute.","المقارنة متاحة لدقيقة.");
    }
    for(const field of documentFields)field.addEventListener("input",()=>{if(!reader.hidden)clearHits()});
    insertModel.addEventListener("click",clearHits);
    async function local(op,transfer){
      if(!current()||save.disabled||autoBusy)return;
      const enable=autoOption?.checked&&["upload","pull"].includes(op);
      if(["upload","pull","read","import","compare"].includes(op)){
        stopAuto();if(autoOption)autoOption.checked=!!enable;
      }
      const manualVersion=autoVersion;
      clearHits();
      const active=generation,term=normalizeTerm(query.value);
      if(op==="search"&&!term){query.focus();return}
      const pass=secret.value;secret.value="";
      if(pass.trim().length<12){status.textContent=secret.parentElement.textContent;localTools.open=true;secret.focus();return}
      const storageKey=localKey(shelf.selectedIndex);
      const captured=snapshot();
      mergeButton.disabled=packButton.disabled=find.disabled=shelf.disabled=save.disabled=recover.disabled=remove.disabled=true;
      try{
        const old=localStorage.getItem(storageKey);
        if(["delete","read"].includes(op)&&!old){status.textContent=tr("Aucune copie sur cet appareil.","No copy on this device.","لا توجد نسخة على الجهاز.");return}
        if(!await authorized())return;
        const material=await crypto.subtle.importKey("raw",encode(pass),"PBKDF2",false,["deriveKey"]);
        let restored,record;
        let source=old,remote;
        if(op==="pull"||op==="compare"){
          remote=await exchange(null);
          if(!remote.record){status.textContent=tr("Aucun brouillon en GED.","No stored draft.","لا توجد مسودة محفوظة.");return}
          source=remote.record;
        }
        if(op==="upload")source=null;
        if(op==="import"){
          if(!transfer||transfer.size>1500000)throw Error();
          const pack=JSON.parse(await transfer.text());
          if(pack.format!=="WAT-draft-1")throw Error();
          source=JSON.stringify(pack.payload);
        }
        const decode=source=>unseal(source,material);
        if(op==="pack"||op==="merge"){
          const slots=Array.from(shelf.options,o=>localStorage.getItem(localKey(o.index)));
          let rows=slots.filter(x=>x!==null);
          if(op==="merge"){
            if(!transfer||transfer.size>12500000)throw Error();
            const pack=JSON.parse(await transfer.text());
            if(pack.format!=="WAT-shelf-1"||!Array.isArray(pack.rows)||!pack.rows.length||pack.rows.length>8)throw Error();
            rows=pack.rows;
          }
          const valid=[];
          for(const raw of new Set(rows)){
            if(!current()||active!==generation)return;
            try{
              if(typeof raw!=="string"||raw.length>1500000)throw Error();
              const values=await decode(raw);
              if(!Array.isArray(values)||![4,7].includes(values.length)||!values.every(v=>typeof v==="string")||
                !templates[lang].some(t=>t[0]===values[0]))throw Error();
              valid.push(raw);
            }catch(e){if(op==="merge")throw e}
          }
          if(!valid.length)throw Error();
          if(!await authorized()||active!==generation)return;
          if(slots.some((raw,i)=>localStorage.getItem(localKey(i))!==raw))throw Error();
          if(op==="pack"){
            const blob=new Blob([JSON.stringify({format:"WAT-shelf-1",rows:valid})],{type:"application/json"});
            if(blob.size>12500000)throw Error();
            await exportPrivate("WAT-copies.json",blob);
            status.textContent=tr("Copies exportées avec cette phrase","Copies exported with this phrase","النسخ المصدرة بهذه العبارة")+" · "+valid.length+" / "+rows.length;
            return;
          }
          const additions=valid.filter(raw=>!slots.includes(raw));
          const free=slots.flatMap((v,i)=>v===null?[i]:[]);
          if(additions.length>free.length){
            status.textContent=tr("Emplacements libres insuffisants. Aucun changement.","Not enough free slots. No change.","مساحة غير كافية. لم يحدث تغيير.");return;
          }
          if(additions.length&&!confirm(tr("Ajouter ces copies sans remplacer les versions locales ?","Add copies without replacing local versions?","إضافة النسخ دون استبدال النسخ المحلية؟")+" "+additions.length))return;
          let count=0;
          for(const raw of additions){
            const key=localKey(free[count]);
            if(!current()||localStorage.getItem(key)!==null)break;
            try{localStorage.setItem(key,raw);count++}catch{break}
          }
          status.textContent=tr("Nouvelles copies ajoutées / à ajouter","New copies added / requested","النسخ المضافة / المطلوبة")+" · "+count+" / "+additions.length+
            (count!==additions.length?tr(" · Import incomplet"," · Incomplete import"," · استيراد غير مكتمل"):"");
          return;
        }
        if(op==="search"){
          const records=Array.from(shelf.options,option=>localStorage.getItem(localKey(option.index)));
          const found=[];
          let skipped=0;
          for(const [i,raw] of records.entries()){
            if(!current()||generation!==active)return;
            if(raw===null)continue;
            try{
              if(raw.length>1500000)throw Error();
              const values=await decode(raw);
              if(!Array.isArray(values)||![4,7].includes(values.length)||!values.every(v=>typeof v==="string"))throw Error();
              if(values.slice(1).some(v=>normalizeTerm(v).includes(term)))found.push(i);
            }catch{skipped++}
          }
          if(!await authorized()||generation!==active)return;
          if(records.some((raw,i)=>localStorage.getItem(localKey(i))!==raw))throw Error();
          query.value="";
          hits.textContent=tr("Résultats","Results","النتائج")+" · "+found.length+" · "+tr("Copies non lues","Unread copies","نسخ غير مقروءة")+" · "+skipped;
          if(found.length)expiry=setTimeout(clearHits,60000);
          for(const i of found){
            const inspect=add(hits,"button",tr("Consulter la copie ","Read copy ","عرض النسخة ")+(i+1),"btn secondary");
            inspect.type="button";
            inspect.onclick=async()=>{
              closeReader();
              const ticket=reading;
              const live=()=>ticket===reading&&generation===active&&current()&&editor.open&&localTools.open&&!document.hidden&&inspect.isConnected;
              try{
                if(!live())return;
                const values=await decode(records[i]);
                if(!live()||!await authorized()||!live())return;
                if(localStorage.getItem(localKey(i))!==records[i])throw Error();
                const [type,recipient,title,text,when,,ref]=values;
                if(!templates[lang].some(t=>t[0]===type))throw Error();
                add(reader,"h3",tr("Lecture seule","Read only","للقراءة فقط")+" · "+modelLabel(type));
                add(reader,"p",[when,ref,recipient].filter(Boolean).join(" · "));
                add(reader,"strong",title);add(reader,"p",text);
                const unchanged=()=>live()&&localStorage.getItem(localKey(i))===records[i];
                if(type==="convention")agreementProjects(text,unchanged);
                if(type==="pv"||type==="convention")decisionReview(text,unchanged);
                if(bundleMark.test(ref||""))versionControl(reader,()=>values,()=>live()&&localStorage.getItem(localKey(i))===records[i],i);
                if(mark.test(ref||""))originalControl(reader,()=>ref,()=>live()&&localStorage.getItem(localKey(i))===records[i]);
                if(type==="lettre"&&values[5]==="in"&&recipient.trim()){
                  const reply=add(reader,"button",tr("Préparer une réponse","Prepare reply","إعداد رد"),"btn secondary");
                  reply.type="button";
                  reply.onclick=async()=>{
                    if(!live()||reply.disabled||save.disabled||autoBusy)return;
                    reply.disabled=true;
                    try{
                      if(!await authorized()||!live()||save.disabled||autoBusy||localStorage.getItem(localKey(i))!==records[i])throw Error();
                      const free=Array.from(shelf.options).find(o=>localStorage.getItem(localKey(o.index))===null);
                      if(!free){
                        status.textContent=tr("Aucun emplacement libre. Conservez les copies avant de libérer une place.","No free slot. Back up copies before freeing space.","لا مكان شاغر. احفظ النسخ قبل إخلاء مكان.");return;
                      }
                      if(hasEdits()&&!confirm(tr("Remplacer le texte en cours par une réponse ?","Replace current text with a reply?","استبدال النص الحالي برد؟")))return;
                      if(!live()||localStorage.getItem(localKey(free.index))!==null)throw Error();
                      stopAuto();clearHits();secret.value="";revision=0;
                      kind="lettre";modelPicker.value="";initial="";savedSnapshot=undefined;
                      shelf.selectedIndex=free.index;
                      translation(heading,"textContent",()=>modelLabel(kind));
                      clearOriginal();date.value=todayInBenin();direction.value="out";reference.value="";
                      to.value=recipient;
                      const prefix=tr("Réponse à","Reply to","رد على");
                      subject.value=(prefix+" · "+title).slice(0,subject.maxLength);
                      body.value=[prefix,plainRef(ref),when,title].filter(Boolean).join(" · ")+"\n\n";
                      if(!preview.hidden)updatePreview();
                      status.textContent=tr("Nouvelle réponse à compléter et enregistrer. Original conservé. Aucun envoi.","Complete and save your reply. Original retained. Nothing sent.","أكمل الرد واحفظه. حُفظ الأصل ولم يُرسل شيء.");
                      body.focus();body.setSelectionRange(body.value.length,body.value.length);
                    }catch{if(live()){clearHits();status.textContent=tr("Relancez la recherche.","Run the search again.","أعد البحث.")}}
                    finally{reply.disabled=false}
                  };
                }
                const dismiss=add(reader,"button",tr("Fermer la consultation","Close preview","إغلاق المعاينة"),"btn secondary");
                dismiss.type="button";dismiss.onclick=()=>{closeReader();inspect.focus()};
                reader.hidden=false;reader.focus();
              }catch{if(live()){clearHits();status.textContent=tr("Relancez la recherche.","Run the search again.","أعد البحث.")}}
            };
            const button=add(hits,"button",shelf.options[i].textContent,"btn secondary");
            button.type="button";
            button.onclick=()=>{
              if(!current()||generation!==active)return;
              shelf.selectedIndex=i;shelf.dispatchEvent(new Event("change"));secret.focus();
            };
          }
          return;
        }
        if(source&&op!=="export")restored=await decode(source);
        if(op==="save"||op==="export"||op==="upload"){
          record=await seal(captured,material);
        }
        if(!await authorized())return;
        if(localStorage.getItem(storageKey)!==old||captured!==snapshot())throw Error();
        if(op==="compare"){compareDraft(remote,restored,captured,active);return}
        if(op==="upload"){
          const live=()=>current()&&form.isConnected&&editor.open&&manualVersion===autoVersion;
          if(!live())return;
          const saved=await exchange({expected:revision,record},live);
          if(!live())return;
          if(saved.revision!==revision+1)throw Error();
          revision=saved.revision;
          savedSnapshot=captured;
          if(enable&&autoOption.checked){autoBaseline=captured;autoKey=material;if(snapshot()!==captured)scheduleAuto()}
          status.textContent=tr("Brouillon chiffré en GED","Encrypted draft stored","تم حفظ المسودة المشفرة")+" · "+revision;
        }else if(op==="export"){
          const blob=new Blob([JSON.stringify({format:"WAT-draft-1",payload:JSON.parse(record)})],{type:"application/json"});
          if(blob.size>1500000)throw Error();
          await exportPrivate("WAT-brouillon.json",blob);
          status.textContent=tr("Sur l’autre appareil, utilisez le même compte et la même phrase.","Use the same account and passphrase on the other device.","استخدم الحساب والعبارة نفسيهما على الجهاز الآخر.");
        }else if(op==="save"){
          if(old&&!confirm(tr("Remplacer la copie enregistrée ?","Replace the saved copy?","استبدال النسخة المحفوظة؟")))return;
          localStorage.setItem(storageKey,record);
          savedSnapshot=captured;
          status.textContent=tr("Brouillon chiffré enregistré sur cet appareil.","Encrypted draft saved on this device.","حُفظت المسودة مشفرة على هذا الجهاز.");
        }else if(op==="read"||op==="import"||op==="pull"){
          if(!Array.isArray(restored)||![4,7].includes(restored.length)||!restored.every(v=>typeof v==="string"))throw Error();
          const model=templates[lang].find(t=>t[0]===restored[0]);
          if(!model)throw Error();
          if(hasEdits()&&!confirm(tr("Remplacer le texte en cours ?","Replace current text?","استبدال النص الحالي؟")))return;
          if(manualVersion!==autoVersion||!editor.open)return;
          revision=remote?.revision??0;
          clearOriginal();
          [kind,to.value,subject.value,body.value,date.value=todayInBenin(),direction.value="out",reference.value=""]=restored;
          translation(heading,"textContent",()=>modelLabel(kind));
          initial=body.value;savedSnapshot=snapshot();status.textContent=draft();
          if(enable&&autoOption.checked){autoBaseline=savedSnapshot;autoKey=material}
          if(!preview.hidden)updatePreview();
        }else if(confirm(tr("Supprimer la copie chiffrée ?","Delete the encrypted copy?","حذف النسخة المشفرة؟"))){
          localStorage.removeItem(storageKey);status.textContent=tr("Copie supprimée.","Copy deleted.","حُذفت النسخة.");
        }
      }catch(error){if(enable)stopAuto();status.textContent=error.message==="size"?
        tr("Copie trop grande pour la GED. Exportez le fichier chiffré.","Too large for sync. Export the encrypted file.","حجم كبير. صدّر الملف المشفر."):error.message==="conflict"?
        tr("Une autre version existe. Exportez vos modifications avant de la reprendre.","Another version exists. Export your changes before loading it.","توجد نسخة أخرى. صدّر تعديلاتك قبل استعادتها."):
        tr("Opération impossible. Vérifiez la phrase, la connexion et la copie locale.","Unable to continue. Check the passphrase, connection and local copy.","تعذر المتابعة. تحقق من العبارة والاتصال والنسخة المحلية.")}
      finally{if(current())updateShelf();mergeButton.disabled=packButton.disabled=find.disabled=shelf.disabled=save.disabled=recover.disabled=remove.disabled=false}
    }
    sendCopy.onclick=()=>local("export");
    receive.onclick=()=>file.click();
    file.onchange=()=>{const selected=file.files[0];file.value="";if(selected)local("import",selected)};
    save.onclick=()=>local("save");recover.onclick=()=>local("read");remove.onclick=()=>local("delete");
    form.onsubmit=async e=>{
      e.preventDefault();
      if(!current()||download.disabled)return;
      download.disabled=true;status.textContent="";
      try{
        if(!await authorized())return;
        const content=[draft(),heading.textContent,date.value,direction.selectedOptions[0]?.textContent,
          plainRef(reference.value),to.value,subject.value,body.value].filter(Boolean).join("\r\n\r\n");
        const a=document.createElement("a");
        a.download="WAT-"+kind+"-"+lang+".txt";
        const url=URL.createObjectURL(new Blob(["\uFEFF",content],{type:"text/plain;charset=utf-8"}));
        a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
      }catch{status.textContent=tr("Vérification impossible. Réessayez en ligne.","Cannot verify access. Retry online.","تعذر التحقق. أعد المحاولة عند الاتصال.")}
      finally{download.disabled=false}
    };
  }
  const translations=new Map([
    ["Fermer la fenêtre", "Close window", "أغلق النافذة"],
    ["Pilotage", "Management", "القيادة"],
    ["Présidence", "Presidency", "الرئاسة"],
    ["Administration & RH", "Administration & HR", "الإدارة والموارد البشرية"],
    ["Projets & programmes", "Projects & programmes", "المشاريع والبرامج"],
    ["Activités & présences", "Activities & attendance", "الأنشطة والحضور"],
    ["Ressources et action sociale", "Resources and social action", "الموارد والعمل الاجتماعي"],
    ["Finance & comptabilité", "Finance & accounting", "المالية والمحاسبة"],
    ["Gestion sociale", "Social services", "الخدمات الاجتماعية"],
    ["Achats, stocks & patrimoine", "Purchasing, inventory & assets", "المشتريات والمخزون والأصول"],
    ["Programmes et engagement", "Programmes and engagement", "البرامج والمشاركة"],
    ["Coordination et administration", "Coordination and administration", "التنسيق والإدارة"],
    ["Documents & décisions", "Documents & decisions", "الوثائق والقرارات"],
    ["Partenariats & communication", "Partnerships & communications", "الشراكات والتواصل"],
    ["Agenda & messagerie", "Calendar & messaging", "التقويم والمراسلات"],
    ["Sécurité & paramètres", "Security & settings", "الأمان والإعدادات"],
    ["Intitulé", "Subject", "الموضوع"],
    ["Modèle de rédaction", "Writing template", "قالب التحرير"],
    ["Insérer", "Insert", "إدراج"],
    ["Aperçu", "Preview", "معاينة"],
    ["Télécharger le brouillon", "Download draft", "تنزيل المسودة"],
    ["Texte du document", "Document text", "نص الوثيقة"],
    ["Profils destinataires / collaborateurs · habilitation requise", "Recipients and contributors · authorisation required", "المستلمون والمساهمون · يشترط التفويض"],
    ["Secrétariat général", "General Secretariat", "الأمانة العامة"],
    ["Trésorerie et comptabilité", "Treasury and accounting", "الخزينة والمحاسبة"],
    ["Contrôle financier", "Financial control", "الرقابة المالية"],
    ["Responsable de projet", "Project manager", "مسؤول المشروع"],
    ["Agent de terrain", "Field officer", "الموظف الميداني"],
    ["Agent social", "Social worker", "الأخصائي الاجتماعي"],
    ["Formateur", "Instructor", "المعلم"],
    ["Administration pédagogique", "Academic administration", "الإدارة التربوية"],
    ["Documentation", "Documentation", "التوثيق"],
    ["Achats et stocks", "Purchasing and inventory", "المشتريات والمخزون"],
    ["Partenariats et communication", "Partnerships and communication", "الشراكات والتواصل"],
    ["Responsable formation islamique et orientations", "Islamic education and guidance", "مسؤول التكوين الإسلامي والتوجيه"],
    ["Date", "Date", "التاريخ"],
    ["Sens", "Direction", "الاتجاه"],
    ["Sortant", "Outgoing", "صادر"],
    ["Entrant", "Incoming", "وارد"],
    ["Destinataire / correspondant", "Recipient or correspondent", "المستلم أو المراسل"],
    ["Référence externe (facultative)", "External reference (optional)", "المرجع الخارجي (اختياري)"],
    ["Annuler", "Cancel", "إلغاء"],
    ["Enregistrer sur cet appareil", "Save on this device", "حفظ على هذا الجهاز"],

    ["Période","Period","الفترة"],
    ["Toutes les activités","All activities","كل الأنشطة"],
    ["Accueil ›","Home ›","الرئيسية ›"],
    ["Les comptes internes sont créés et activés par l’administration WAT.","Internal accounts are created and activated by WAT administration.","تُنشئ إدارة المؤسسة الحسابات الداخلية وتفعّلها."],
    ["Piloter les programmes, anticiper les échéances et suivre les décisions institutionnelles.","Manage programmes, track deadlines and follow institutional decisions.","إدارة البرامج ومتابعة المواعيد والقرارات المؤسسية."],
    ["☆ Ajouter aux favoris","☆ Add to favourites","☆ إضافة إلى المفضلة"],
    ["Vue compacte","Compact view","عرض مدمج"],
    ["Vue d’ensemble","Overview","نظرة عامة"],
    ["Décisions","Decisions","القرارات"],
    ["Échéances","Deadlines","المواعيد"],
    ["Suivi transversal","Cross-programme review","المتابعة الشاملة"],
    ["Rédaction et correspondance","Writing and correspondence","التحرير والمراسلات"],
    ["Rédiger un courrier","Write a letter","تحرير رسالة"],
    ["Courriers","Letters","المراسلات"],
    ["Autres documents","Other documents","وثائق أخرى"],
    ["Nouveau document","New document","وثيقة جديدة"],
    ["Documents","Documents","الوثائق"],
    ["Message interne","Internal message","رسالة داخلية"],
    ["Réunion / convocation","Meeting / invitation","اجتماع أو دعوة"],
    ["Procès-verbal","Minutes","محضر"],
    ["Décision","Decision","قرار"],
    ["Nouvelle tâche","New task","مهمة جديدة"],
    ["Situation institutionnelle","Institutional overview","الوضع المؤسسي"],
    ["Projets en cours","Active projects","المشاريع الجارية"],
    ["Dépenses / budget","Spending / budget","النفقات والميزانية"],
    ["Ménages enregistrés","Registered households","الأسر المسجلة"],
    ["Dossiers à traiter","Pending cases","الملفات قيد المعالجة"],
    ["Activités par statut","Activities by status","الأنشطة حسب الحالة"],
    ["Planifiées","Planned","مخططة"],["Annulées","Cancelled","ملغاة"],["Réalisées","Completed","منجزة"],
    ["Priorités de suivi","Follow-up priorities","أولويات المتابعة"],
    ["Raccourcis de mon espace","Workspace shortcuts","اختصارات فضائي"],
    ["Pilotage stratégique et décisions institutionnelles.","Strategic oversight and institutional decisions.","التوجيه الاستراتيجي والقرارات المؤسسية."],
    ["Dossiers de cet espace","Workspace cases","ملفات هذا الفضاء"],
    ["Décisions et validations","Decisions and approvals","القرارات والاعتمادات"],
    ["Suivi des indicateurs","Indicator tracking","متابعة المؤشرات"],
    ["À surveiller","Watch list","تنبيهات"],
    ["Actions rapides","Quick actions","إجراءات سريعة"],
    ["Suivre les projets","Track projects","متابعة المشاريع"],
    ["Examiner les finances","Review finances","مراجعة المالية"],
    ["Consulter les dossiers","View cases","عرض الملفات"],
    ["Voir les activités","View activities","عرض الأنشطة"],
    ["Centre de suivi","Monitoring centre","مركز المتابعة"],
    ["Circuits de campagne","Campaign workflows","مسارات الحملات"],
    ["Campagnes intermodules","Cross-module campaigns","الحملات المشتركة"],
    ["Services et outils","Services and tools","الخدمات والأدوات"],
    ["Rechercher","Search","بحث"],["Notifications","Notifications","الإشعارات"],
    ["Rubriques","Sections","الأقسام"],["Pilotage transversal","Cross-programme oversight","الإشراف الشامل"],
    ["Navigation principale","Main navigation","التنقل الرئيسي"]
  ].map(([fr,en,ar])=>[fr,[fr,en,ar]]));
  function localize(root){
    for(const node of root.querySelectorAll("button,a,summary,label,option,legend,h3,.navtoggle11 span,.chart5 label,.chart5 option,.headtext p,h2,.role-welcome5 p,.klabel,.chart-row5 span,[aria-label]")){
      for(const [attribute,property] of [["aria-label","ariaLabel"],["title","title"]]){
        if(localized.get(node)?.has(property))continue;
        const values=translations.get(node.getAttribute(attribute));
        if(values)translation(node,property,()=>tr(...values));
      }
      for(const child of node.childNodes){
        if(child.nodeType!==3||localized.get(child)?.has("data")||localized.get(node)?.has("textContent"))continue;
        const original=child.data;
        const values=translations.get(original.trim());
        if(values)translation(child,"data",()=>original.replace(original.trim(),tr(...values)));
      }
    }
  }
  localize(document);

  window.WATSpace={show,reset,link,translate:tr,signInLabel,get signingIn(){return tr("Connexion…","Signing in…","جارٍ تسجيل الدخول…")}};
})();

