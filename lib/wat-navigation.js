(() => {
  "use strict";
  const words = new Map([
    ["Retour au portail","Back to portal","العودة إلى البوابة"],
    ["Retour à WAT Connect","Back to WAT Connect","العودة إلى WAT Connect"],
    ["Portail","Portal","البوابة"],["Membres","Members","الأعضاء"],
    ["Programmes","Programmes","البرامج"],["Projets","Projects","المشاريع"],
    ["Activités","Activities","الأنشطة"],["Finances","Finance","المالية"],
    ["Club Khuddam","Khuddam Club","نادي الخدام"],
    ["Nos engagements","Our commitments","التزاماتنا"],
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
      for(const el of root.querySelectorAll("nav a,header a,main a,h1,h2,#modules h3,label,button,.tag")){
        if(el.childElementCount || el.closest("#wat-edition,tbody,[contenteditable]"))continue;
        const value=words.get(el.textContent.trim())?.[lang];
        if(value)el.textContent=value;
      }
    };
    translate(document);
    const modules=document.getElementById("modules");
    if(modules)new MutationObserver(()=>translate(modules)).observe(modules,{childList:true});
  }
  apply();
})();
