(() => {
  "use strict";
  const words = new Map([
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
  function apply(){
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
