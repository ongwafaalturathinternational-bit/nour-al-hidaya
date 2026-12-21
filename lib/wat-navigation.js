(() => {
  "use strict";
  const words = new Map([
    ["Actions délimitées dans le temps, liées si besoin à un programme institutionnel","Time-bound projects, optionally linked to a programme","مشاريع محددة المدة يمكن ربطها ببرنامج مؤسسي"],
    ["Membres, fondateurs et bénévoles de l’ONG","Members, founders and volunteers","الأعضاء والمؤسسون والمتطوعون"],
    ["Référentiel institutionnel des programmes permanents et périodiques","Permanent and recurring programmes","البرامج الدائمة والدورية"],
    ["Registre des bénévoles, compétences, disponibilités et engagement","Volunteers, skills, availability and commitments","المتطوعون والمهارات والتوافر والالتزامات"],
    ["Traçabilité des recettes, dépenses, budgets et validations — montants en FCFA","Income, expenses, budgets and approvals in XOF","الإيرادات والنفقات والميزانيات والاعتمادات بفرنك غرب أفريقيا"],
    ["Le service sécurisé est temporairement indisponible.","The secure service is temporarily unavailable.","الخدمة الآمنة غير متاحة مؤقتًا."],
    ["Activité", "Activity", "النشاط"],
    ["Affectation", "Assignment", "المهمة"],
    ["Ajouter un bénévole", "Add volunteer", "إضافة متطوع"],
    ["Ajouter une fiche", "Add record", "إضافة سجل"],
    ["Budgets prévisionnels", "Projected budgets", "الميزانيات التقديرية"],
    ["Bénévole", "Volunteer", "متطوع"],
    ["Caisse / compte", "Cash box / account", "الصندوق أو الحساب"],
    ["Caisses et comptes de paiement", "Cash and payment accounts", "الصناديق وحسابات الدفع"],
    ["Candidatures à examiner", "Applications for review", "طلبات للمراجعة"],
    ["Catégorie", "Category", "الفئة"],
    ["Clôture annuelle des exercices", "Year-end closing", "الإقفال السنوي"],
    ["Code court", "Short code", "الرمز المختصر"],
    ["Contributions et bailleurs", "Contributions and donors", "المساهمات والمانحون"],
    ["Date", "Date", "التاريخ"],
    ["Date de début", "Start date", "تاريخ البدء"],
    ["Date de fin", "End date", "تاريخ الانتهاء"],
    ["Date de l’opération", "Transaction date", "تاريخ العملية"],
    ["Description", "Description", "الوصف"],
    ["Disponibilités", "Availability", "التوافر"],
    ["Domaine", "Area", "المجال"],
    ["E-mail", "Email", "البريد الإلكتروني"],
    ["Enregistrer un programme", "Save programme", "حفظ البرنامج"],
    ["Exercice", "Financial year", "السنة المالية"],
    ["Fiche de l’activité", "Activity record", "بطاقة النشاط"],
    ["Fiche du bénévole", "Volunteer record", "بطاقة المتطوع"],
    ["Fiche du programme", "Programme record", "بطاقة البرنامج"],
    ["Fiche du projet", "Project record", "بطاقة المشروع"],
    ["Filtrer les présences", "Filter attendance", "تصفية الحضور"],
    ["Fonction au sein de WAT", "Role at WAT", "المهمة في المؤسسة"],
    ["Intitulé", "Title", "العنوان"],
    ["Lieu", "Location", "المكان"],
    ["Montant", "Amount", "المبلغ"],
    ["Nom", "Name", "الاسم"],
    ["Nom complet", "Full name", "الاسم الكامل"],
    ["Programme", "Programme", "البرنامج"],
    ["Projet", "Project", "المشروع"],
    ["Registre des projets", "Project register", "سجل المشاريع"],
    ["Registre des activités", "Activity register", "سجل الأنشطة"],
    ["Répertoire", "Directory", "الدليل"],
    ["Statut", "Status", "الحالة"],
    ["Téléphone", "Phone", "الهاتف"],
    ["Toutes les périodes", "All periods", "كل الفترات"],
    ["Tous les statuts", "All statuses", "كل الحالات"],
    ["Planifiées", "Planned", "مخططة"],
    ["Réalisées", "Completed", "منجزة"],
    ["Annulées", "Cancelled", "ملغاة"],
    ["En cours", "In progress", "قيد التنفيذ"],
    ["Enregistrer", "Save", "حفظ"],
    ["Annuler", "Cancel", "إلغاء"],
    ["Fermer", "Close", "إغلاق"],
    ["Formulaire public de candidature", "Public application form", "استمارة الترشح العامة"],
    ["Exporter en CSV", "Export CSV", "تصدير CSV"],
    ["Planification, suivi terrain et feuilles de présence", "Planning, field monitoring and attendance", "التخطيط والمتابعة الميدانية والحضور"],

    ["Les comptes internes sont créés et activés par l’administration WAT.","Internal accounts are created and activated by WAT administration.","تُنشئ إدارة المؤسسة الحسابات الداخلية وتفعّلها."],
    ["Un espace numérique commun", "One shared digital space", "فضاء رقمي مشترك"],
    ["Bienvenue sur WAT Connect", "Welcome to WAT Connect", "مرحبًا بك في WAT Connect"],
    ["Un accès centralisé aux outils numériques de l’ONG, avec des espaces adaptés à chaque rôle : direction, administration, coordination, bénévoles et apprenants.", "Access WAT tools for leadership, administration, coordination, volunteering and learning from one place.", "بوابة موحّدة لأدوات الإدارة والتنسيق والتطوع والتعلّم، بحسب مهام كل مستخدم."],
    ["Les espaces privés sont réservés aux comptes autorisés. Les modules sont activés progressivement après validation et attribution des droits nécessaires.", "Private areas are for authorized accounts. Access to each module requires approval and the appropriate permissions.", "المساحات الخاصة مخصّصة للحسابات المصرّح لها. تُفتح كل خدمة بعد الموافقة ومنح الصلاحيات المناسبة."],
    ["Les candidats au Club créent leur compte depuis le formulaire de candidature. Les apprenants créent leur compte dans Nour Al-Hidaya.", "Club applicants register through the application form. Learners register in Nour Al-Hidaya.", "يسجّل المتقدمون للنادي عبر استمارة الترشح، ويسجّل المتعلمون عبر نور الهداية."],
    ["Connexion à votre espace", "Sign in to your space", "تسجيل الدخول إلى مساحتك"],
    ["Quel compte utiliser ?", "Which account should I use?", "أيّ حساب أستخدم؟"],
    ["• Équipe et membres habilités : le compte est créé et activé par l’administration WAT ; les identifiants sont transmis individuellement. Il n’existe pas d’inscription libre au portail interne.", "• Staff and authorized members receive individual access from WAT administrators. There is no public sign-up for the internal portal.", "• تنشئ الإدارة حسابات الفريق والأعضاء المخوّلين وتفعّلها وتسلّم بيانات الدخول لكل شخص على حدة. لا تتاح للعموم إمكانية التسجيل في البوابة الداخلية."],
    ["• Candidats au Club : créez votre compte depuis l’unique accès « Club Khuddam Al-Turath » dans les programmes.", "• Club applicants should use the Club Khuddam Al-Turath entry under Programmes.", "• للترشح للنادي، استخدم مدخل نادي خدام التراث ضمن البرامج."],
    ["• Apprenants : créez votre compte depuis Nour Al-Hidaya. Une candidature ou un compte apprenant ne donne pas automatiquement accès aux outils internes.", "• Learners should use Nour Al-Hidaya. Neither an application nor a learner account grants access to internal tools.", "• للمتعلّمين، أنشئ حسابك عبر نور الهداية. لا يمنح طلب الترشح أو حساب المتعلّم صلاحية تلقائية للوصول إلى الأدوات الداخلية."],
    ["Portail numérique de l’ONG Wafa Alturath", "Wafa Alturath NGO digital portal", "البوابة الرقمية لمنظمة وفاء التراث"],
    ["Connexion…", "Signing in…", "جارٍ تسجيل الدخول…"],
    ["Saisissez d’abord votre adresse e-mail.", "Enter your email address first.", "أدخل بريدك الإلكتروني أولًا."],
    ["Service sécurisé indisponible.", "Secure service unavailable.", "الخدمة الآمنة غير متاحة."],
    ["Service sécurisé indisponible. Réessayez plus tard.", "Secure service unavailable. Try again later.", "الخدمة الآمنة غير متاحة. حاول لاحقًا."],
    ["Adresse e-mail ou mot de passe incorrect. Vérifiez que le compte existe dans Firebase staging.", "Incorrect email or password. Check your staging account.", "البريد الإلكتروني أو كلمة المرور غير صحيحة. تحقّق من حساب الاختبار."],
    ["Ce compte est désactivé.", "This account is disabled.", "هذا الحساب معطّل."],
    ["Trop de tentatives. Réessayez plus tard.", "Too many attempts. Try again later.", "محاولات كثيرة. حاول لاحقًا."],
    ["Connexion Internet indisponible.", "No internet connection.", "لا يوجد اتصال بالإنترنت."],
    ["Connexion impossible. Vérifiez vos identifiants et l’activation du compte.", "Check your credentials and account activation.", "تعذّر الدخول. تحقّق من بياناتك وتفعيل الحساب."],
    ["Si cette adresse possède un compte, un lien de réinitialisation vient d’être envoyé.", "If an account exists, a reset link has been sent.", "إذا كان الحساب موجودًا فقد أُرسل رابط إعادة التعيين."],
    ["Impossible d’envoyer le lien. Réessayez plus tard.", "Unable to send the link. Try later.", "تعذّر إرسال الرابط. حاول لاحقًا."],
    ["Retour au portail","Back to portal","العودة إلى البوابة"],
    ["Retour à WAT Connect","Back to WAT Connect","العودة إلى WAT Connect"],
    ["Portail","Portal","البوابة"],["Membres","Members","الأعضاء"],
    ["Programmes","Programmes","البرامج"],["Projets","Projects","المشاريع"],
    ["Activités","Activities","الأنشطة"],["Finances","Finance","المالية"],
    ["Club Khuddam","Khuddam Club","نادي الخدام"],
    ["Nos engagements","Our commitments","التزاماتنا"],
    ["Visiter le site","Visit website","زيارة الموقع"],
    ["Mes démarches WAT","My WAT requests","طلباتي في WAT"],
    ["Consulter les démarches","View requests","عرض الطلبات"],
    ["Site institutionnel","Institutional website","الموقع المؤسسي"],
    ["Espace membre ↗","Member area ↗","مساحة الأعضاء ↖"],
    ["Votre espace sécurisé","Your secure space","مساحتك الآمنة"],
    ["Bienvenue sur WAT Connect","Welcome to WAT Connect","مرحبًا بك في WAT Connect"],
    ["Connexion à votre espace","Sign in to your space","تسجيل الدخول إلى مساحتك"],
    ["Adresse e-mail","Email address","البريد الإلكتروني"],
    ["Mot de passe","Password","كلمة المرور"],
    ["Mot de passe oublié ?","Forgot password?","نسيت كلمة المرور؟"],
    ["Mot de passe oublié","Forgot password","نسيت كلمة المرور"],
    ["Se connecter","Sign in","تسجيل الدخول"],
    ["Me connecter","Sign in","تسجيل الدخول"],
    ["Se déconnecter","Sign out","تسجيل الخروج"],
    ["Mon espace candidat","My application","مساحة الترشح"],
    ["Suivre ma candidature","Track my application","متابعة طلبي"],
    ["Actualiser le dossier","Refresh record","تحديث الملف"],
    ["Rejoindre le Club Khuddam Al-Turath","Join Club Khuddam Al-Turath","الانضمام إلى نادي خدام التراث"],
    ["Envoyer ma candidature","Submit my application","إرسال طلبي"],
    ["Renvoyer le lien","Resend link","إعادة إرسال الرابط"],
    ["Renvoyer le lien de vérification","Resend verification link","إعادة إرسال رابط التحقق"],
    ["J’ai vérifié mon adresse e-mail","I verified my email","تحققت من بريدي الإلكتروني"],
    ["Créer mon compte et recevoir le lien de vérification","Create account and receive verification link","إنشاء حساب واستلام رابط التحقق"],
    ["Ouvrir le Club","Open Club","فتح النادي"],
    ["Ouvrir le programme","Open programme","فتح البرنامج"],
    ["Ouvrir les programmes","Open programmes","فتح البرامج"],
    ["Ouvrir les activités","Open activities","فتح الأنشطة"],
    ["Ouvrir les projets","Open projects","فتح المشاريع"],
    ["Ouvrir les finances","Open finance","فتح المالية"],
    ["Ouvrir l’annuaire","Open directory","فتح الدليل"],
    ["Ouvrir l’espace institutionnel","Open institutional workspace","فتح الفضاء المؤسسي"],
    ["Espace institutionnel","Institutional workspace","الفضاء المؤسسي"],
    ["En construction","Under construction","قيد الإنشاء"],
    ["Gestion financière WAT","WAT finance","مالية WAT"],
    ["Gestion financière","Financial management","الإدارة المالية"],
    ["Registre des opérations","Transaction register","سجل العمليات"],
    ["Enregistrer une opération","Record a transaction","تسجيل عملية"],
    ["Soumettre l’opération","Submit transaction","إرسال العملية"],
    ["Annuaire des membres","Member directory","دليل الأعضاء"],
    ["Activités WAT","WAT activities","أنشطة WAT"],
    ["Enregistrer une présence","Record attendance","تسجيل الحضور"],
    ["Planifier une activité","Plan an activity","تخطيط نشاط"],
    ["Projets WAT","WAT projects","مشاريع WAT"],
    ["Affecter un bénévole","Assign a volunteer","تكليف متطوع"],
    ["Créer un projet","Create a project","إنشاء مشروع"],
    ["Programmes de WAT","WAT programmes","برامج WAT"],
    ["Programmes WAT","WAT programmes","برامج WAT"]
  ].map(([fr,en,ar])=>[fr,{en,ar}]));
  const key="wat-v9-language";
  // Les écrans métier changent de langue sur place pour conserver les saisies.
  function moduleHeader(head){
    const html=document.documentElement;
    html.translate=false;
    let language="fr";
    try {language=localStorage.getItem(key)||"fr"} catch {}
    if(!["fr","en","ar"].includes(language))language="fr";
    const bar=head.closest("header");
    bar.classList.add("wat-module");
    const brand=head.querySelector(".brand");
    if(!brand)return;
    const subtitle=brand.querySelector("small")?.textContent||"";
    const logo=document.createElement("img");
    logo.src="wat-connect.png";logo.alt="WAT Connect";
    const home=document.createElement("a");home.href="index.html";home.append(logo);
    brand.replaceChildren(home);
    const title=document.createElement("span");title.className="top-title";
    title.textContent=subtitle.replace("Wafa Al-Turath","Wafa Alturath");
    brand.append(title);
    const controls=document.createElement("div");controls.className="wat-entry-tools";
    const langs=document.createElement("div");langs.className="wat-entry-langs";langs.setAttribute("role","group");
    langs.translate=false;langs.dir="ltr";controls.append(langs);
    const original=new Map();
    for(const n of document.querySelectorAll("header a,main h1,main h2,main label,main th,main .muted,main button,main select option")){
      if(n.closest("tbody,[contenteditable],#wat-edition")||n.tagName==="OPTION"&&!n.hasAttribute("value"))continue;
      for(const child of n.childNodes){
        if(child.nodeType!==3)continue;
        const source=child.data.trim(),label=source.replace(/ *\*$/,"");
        if(words.has(label))original.set(child,{source,label});
      }
    }
    const access=document.createElement("button");access.type="button";access.className="ico";
    access.innerHTML="<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" focusable=\"false\"><circle cx=\"12\" cy=\"4\" r=\"2\"></circle><path d=\"M4 8l8 2 8-2M12 10v6m0 0-5 6m5-6 5 6\"></path></svg>";
    function contrast(high){
      html.dataset.contrast=high?"high":"normal";access.setAttribute("aria-pressed",String(high));
    }
    try{contrast(localStorage.getItem("wat-contrast")==="high")}catch{contrast(false)}
    access.onclick=()=>{contrast(html.dataset.contrast!=="high");try{localStorage.setItem("wat-contrast",html.dataset.contrast)}catch{}};
    controls.append(access);
    for(const code of ["fr","en","ar"]){
      const btn=document.createElement("button");btn.type="button";btn.lang=code;
      btn.textContent=code.toUpperCase();btn.onclick=()=>{language=code;try{localStorage.setItem(key,code)}catch{}render()};
      langs.append(btn);
    }
    head.append(controls);
    const titles={
      "administration.html":["Administration et membres","Administration and members","الإدارة والأعضاء"],
      "projets.html":["Projets","Projects","المشاريع"],"activites.html":["Activités et présences","Activities and attendance","الأنشطة والحضور"],
      "finance.html":["Gestion financière","Financial management","الإدارة المالية"],
      "programmes.html":["Programmes","Programmes","البرامج"]
    };
    function translateStatus(){
      const status=document.getElementById("message");
      if(!status||status.childElementCount)return;
      const source=status.textContent.trim();
      const entry=[...words].find(([fr,t])=>[fr,t.en,t.ar].includes(source));
      if(!entry)return;
      const next=entry[1][language]||entry[0];
      if(next!==source)status.textContent=next;
    }
    const statusNode=document.getElementById("message");
    if(statusNode)new MutationObserver(translateStatus).observe(statusNode,{childList:true});
    function render(){
      translateStatus();
      const i=["fr","en","ar"].indexOf(language);
      for(const region of document.querySelectorAll("[data-table-fr]")){
        region.setAttribute("aria-label",region.getAttribute("data-table-"+language)||region.getAttribute("data-table-fr"));
      }
      html.lang=language;html.dir=language==="ar"?"rtl":"ltr";
      const names=titles[location.pathname.split("/").pop()];
      if(names)title.textContent=names[i];
      langs.ariaLabel=["Langue","Language","اللغة"][i];
      access.ariaLabel=access.title=["Contraste élevé","High contrast","تباين عالٍ"][i];
      for(const btn of langs.children)btn.setAttribute("aria-pressed",String(btn.lang===language));
      for(const [node,{source,label}] of original){
        if(!node.isConnected)continue;
        node.data=(words.get(label)[language]||label)+source.slice(label.length);
      }
    }
    render();
  }
  function apply(){
    const head=document.querySelector?.("header .head");
    if(head){moduleHeader(head);return}
    let lang;
    try {lang=localStorage.getItem(key)}catch{return}
    if(lang!=="en" && lang!=="ar")return;
    document.documentElement.lang=lang;
    document.documentElement.dir=lang==="ar"?"rtl":"ltr";
    const translate=root=>{
      for(const el of root.querySelectorAll("nav a,header a,main a,#links a,h1,h2,#modules h3,label,button,.tag")){
        if(el.childElementCount || el.closest(".wat-entry-langs,#wat-edition,tbody,[contenteditable]"))continue;
        const value=words.get(el.textContent.trim())?.[lang];
        if(value)el.textContent=value;
      }
    };
    translate(document);
    const auth=document.getElementById("connexion");
    if(auth){
      const update=()=>{
        for(const el of document.querySelectorAll(".brand small,#connexion .eyebrow,#connexion .muted,#connexion .info,#connexion .info strong,#connexion #message,#connexion #loginButton")){
          for(const child of el.childNodes){
            if(child.nodeType!==3)continue;
            const value=words.get(child.data.trim())?.[lang];
            if(value)child.data=value;
          }
        }
      };
      update();
      const email=document.getElementById("email");
      if(email){email.placeholder="name@example.org";email.dir="ltr"}
      for(const id of ["message","loginButton"]){
        const el=document.getElementById(id);
        if(el)new MutationObserver(update).observe(el,{childList:true});
      }
    }
    const links=document.getElementById("workspace")?.querySelector("#links");
    if(links)new MutationObserver(()=>translate(links)).observe(links,{childList:true});
    const modules=document.getElementById("modules");
    if(modules)new MutationObserver(()=>translate(modules)).observe(modules,{childList:true});
  }
  apply();
})();
