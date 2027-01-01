import { purgeHomeworkDrafts, createNourOfficeQueue, sealNourOfficeEntry, openNourOfficeEntry } from "./wat-nour-office-queue.mjs";

const staging = "https://wat-connect-staging.ongwafaalturathinternational.workers.dev";
const root = "/api/learning/registrations";
// Existing synthetic group; the existing authenticated GET still enforces assignment.
const recipeGroupId = "NOUR-REC-20261218-01-GROUPE";
const sessions = "/api/learning/sessions";
const languages = ["fr", "en", "ar"];
const languageKey = "wat-v9-language";
const reference = /^[A-Za-z0-9_-]{1,112}$/;
const documentId = /^[A-Za-z0-9_-]{1,128}$/;
const scopes = {
  consentCapture: "learning.beneficiaries.consent.capture",
  consentVerify: "learning.beneficiaries.consent.verify",
  intake: "learning.beneficiaries.create",
  review: "learning.enrollments.review",
  decision: "learning.enrollments.decide",
  duplicate: "learning.enrollments.duplicate.review",
  schedule: "learning.sessions.manage",
  sessionRegister: "learning.sessions.manage",
  attendance: "learning.attendance.manage",
  directory: "learning.enrollments.read",
  history: "learning.attendance.manage",
};

export function createNourOfficeClient({ origin, state, fetcher = fetch }) {
  return async function request(action, input) {
    const user = state?.auth?.currentUser;
    if (origin !== staging || state?.environment !== "staging" || state.projectId !== "wat-connect-staging" ||
        !state.webAppCheck || !user?.emailVerified) throw new Error("session");
    const id = input.enrollmentId;
    let url;
    let body;
    switch (action) {
      case "consentCapture":
      case "consentVerify":
        url = action === "consentCapture" ? "/api/learning/consents/capture" : "/api/learning/consents/verify";
        body = JSON.stringify(input);
        break;
      case "intake":
        url = root + "/assisted-intake";
        body = JSON.stringify(input);
        break;
      case "review":
        if (!documentId.test(id ?? "")) throw new Error("invalid");
        url = root + "/review?" + new URLSearchParams({ enrollmentId: id });
        break;
      case "decision":
        if (!reference.test(id ?? "") || !["admit", "reject"].includes(input.decision)) throw new Error("invalid");
        url = root + "/" + id + "/decision";
        body = JSON.stringify({ decision: input.decision });
        break;
      case "duplicate":
        if (!reference.test(id ?? "") || !reference.test(input.canonicalEnrollmentId ?? "") || id === input.canonicalEnrollmentId) {
          throw new Error("invalid");
        }
        url = root + "/" + id + "/duplicate-review";
        body = JSON.stringify({ canonicalEnrollmentId: input.canonicalEnrollmentId });
        break;
      case "schedule":
        url = sessions;
        body = JSON.stringify(input);
        break;
      case "attendance": {
        const { sessionId, ...record } = input;
        if (!reference.test(sessionId ?? "")) throw new Error("invalid");
        url = sessions + "/" + sessionId + "/attendance";
        body = JSON.stringify(record);
        break;
      }
      case "history":
        if (!reference.test(id ?? "") || (input.after && !/^[a-f0-9]{64}$/.test(input.after))) throw new Error("invalid");
        url = "/api/learning/enrollments/" + id + "/attendance" + (input.after ? "?" + new URLSearchParams({after:input.after}) : "");
        break;
      case "sessionRegister":
        if (!documentId.test(input.groupId ?? "") || (input.after && !/^[a-f0-9]{64}$/.test(input.after))) throw new Error("invalid");
        url = "/api/learning/groups/" + input.groupId + "/sessions" + (input.after ? "?" + new URLSearchParams({after:input.after}) : "");
        break;
      case "directory":
        if (!documentId.test(input.groupId ?? "") || (input.after && !documentId.test(input.after))) throw new Error("invalid");
        url = "/api/learning/groups/" + input.groupId + "/enrollments" +
          (input.after ? "?" + new URLSearchParams({ after: input.after }) : "");
        break;
      default:
        throw new Error("invalid");
    }
    const [auth, appCheck] = await Promise.all([user.getIdToken(), state.webAppCheck.getToken()]);
    if (!auth || !appCheck?.token || state.auth.currentUser !== user) throw new Error("session");
    let response;
    try {
      response = await fetcher(url, {
        method: body ? "POST" : "GET",
        headers: {
          Authorization: "Bearer " + auth,
          "X-Firebase-AppCheck": appCheck.token,
          ...(body ? { "Content-Type": "application/json" } : {}),
        },
        body, credentials: "omit", redirect: "error", cache: "no-store",
      });
    } catch {
      throw new Error("network");
    }
    if (state.auth.currentUser !== user) throw new Error("session");
    if (!response.ok) {
      if (action === "schedule" && response.status === 400) {
        const detail = await response.json().catch(() => null);
        if (detail?.error === "recipe_lesson_invalid") throw new Error("recipeLessonHint");
      }
      const code = response.status === 403 || response.status === 401 ? "denied"
        : response.status === 409 ? (action === "schedule" || action === "attendance" ? "teachingConflict" : "conflict") : response.status === 400 ? "invalid" : "unavailable";
      throw new Error(code);
    }
    let result;
    try { result = await response.json(); }
    catch(error){
      if(action==="intake" || (["history","sessionRegister"].includes(action)&&error instanceof TypeError))throw Error("network");
      throw error;
    }
    if (state.auth.currentUser !== user) throw new Error("session");
    if (action === "consentCapture" || action === "consentVerify") {
      if (!/^[a-f0-9]{64}$/.test(result?.reference ?? "")) throw new Error("unavailable");
      return result;
    }
    if (action === "history") {
      if (!Array.isArray(result?.records) || result.records.length > 40 || (result.after !== null && !/^[a-f0-9]{64}$/.test(result.after ?? "")) || !result.records.every(r => /^[a-f0-9]{64}$/.test(r?.sessionId ?? "") && /^\d{4}-\d{2}-\d{2}$/.test(r?.sessionDate ?? "") && ["present","absent","excused"].includes(r.status))) throw new Error("unavailable");
      return result;
    }
    if (action === "sessionRegister") {
      if (!Array.isArray(result?.records) || result.records.length > 40 ||
          (result.after !== null && !/^[a-f0-9]{64}$/.test(result.after ?? "")) ||
          !result.records.every(r => /^[a-f0-9]{64}$/.test(r?.sessionId ?? "") &&
            /^\d{4}-\d{2}-\d{2}$/.test(r.sessionDate ?? "") && r.status === "scheduled" &&
            typeof r.lesson === "string" && /^RECETTE NOUR [A-Za-z0-9 -]{1,60}$/.test(r.lesson)) ||
          !Array.isArray(result.attendanceLearners) || result.attendanceLearners.length > 1 ||
          !result.attendanceLearners.every(r => reference.test(r?.enrollmentId ?? "") && r.status === "active")) throw new Error("unavailable");
      return result;
    }
    if (action === "directory") {
      if (!Array.isArray(result?.enrollments) || result.enrollments.length > 40 ||
          (result.after !== null && !documentId.test(result.after ?? "")) ||
          !result.enrollments.every(entry => documentId.test(entry?.enrollmentId ?? "") &&
            ["pending","active","paused","completed","withdrawn","rejected"].includes(entry.status))) throw new Error("unavailable");
      return result;
    }
    if (action === "schedule" || action === "attendance") {
      if (!/^[a-f0-9]{64}$/.test(result?.id ?? "")) throw new Error("unavailable");
      return result;
    }
    if (typeof result?.enrollmentId !== "string" || (action === "intake" && result.status !== "pending") || !documentId.test(result.enrollmentId) || (action !== "intake" && result.enrollmentId !== id)) {
      throw new Error("unavailable");
    }
    return result;
  };
}

const copy = {
  agendaDay: ["Filtrer cette page par date","Filter this page by date","تصفية هذه الصفحة حسب التاريخ"],
  openSheet: ["Revoir la séance","View session","عرض الحصة"],
  back: ["WAT Connect", "WAT Connect", "WAT Connect"],
  title: ["Admissions Nour Al-Hidaya", "Nour Al-Hidaya admissions", "قبول نور الهداية"],
  intake: ["Inscription assistée", "Assisted registration", "التسجيل بمساعدة موظف"],
  name: ["Nom du bénéficiaire", "Learner name", "اسم المستفيد"],
  email: ["E-mail facultatif", "Optional email", "البريد الإلكتروني اختياري"],
  group: ["Référence du groupe", "Group reference", "مرجع المجموعة"],
  consent: ["Référence de la preuve de consentement", "Consent evidence reference", "مرجع إثبات الموافقة"],
  consentCapture: ["Consigner un consentement", "Record consent evidence", "تسجيل إثبات الموافقة"],
  consentVerify: ["Vérifier le justificatif de consentement", "Verify consent evidence", "التحقق من مستند الموافقة"],
  evidence: ["Référence du justificatif original", "Original evidence reference", "مرجع المستند الأصلي"],
  expiry: ["Expiration selon le justificatif", "Expiry according to the evidence", "تاريخ الانتهاء حسب المستند"],
  consentCaptured: ["En attente d’une vérification indépendante", "Awaiting independent verification", "في انتظار التحقق المستقل"],
  consentVerified: ["Preuve vérifiée", "Consent evidence verified", "تم التحقق من إثبات الموافقة"],
  operation: ["Identifiant d’opération de la preuve", "Operation ID on the consent record", "معرّف العملية في سجل الموافقة"],
  submit: ["Enregistrer l’inscription", "Submit registration", "حفظ التسجيل"],
  review: ["Consulter une admission en attente", "Review a pending admission", "مراجعة طلب قبول قيد الانتظار"],
  reference: ["Référence du dossier", "Application reference", "مرجع الطلب"],
  open: ["Consulter", "Review", "مراجعة"],
  admit: ["Admettre", "Admit", "قبول"],
  reject: ["Refuser", "Reject", "رفض"],
  retain: ["Référence de l’inscription active à conserver", "Reference of the active enrollment to retain", "مرجع التسجيل النشط المعتمد"],
  duplicate: ["Clore le doublon vérifié", "Close the confirmed duplicate", "إغلاق التكرار المؤكد"],
  unavailable: ["Service indisponible pour le moment.", "Service currently unavailable.", "الخدمة غير متاحة حاليًا."],
  denied: ["Accès refusé pour ce dossier.", "Access denied for this application.", "الوصول إلى هذا الطلب مرفوض."],
  session: ["Connectez-vous au portail avec votre compte habilité.", "Sign in through WAT Connect with your authorized account.", "سجّل الدخول عبر WAT Connect بحساب مخوّل."],
  offline: ["Reconnectez-vous avant de transmettre le dossier. Vos champs restent à l’écran.", "Reconnect before submitting. Your fields stay on screen.", "أعد الاتصال قبل الإرسال. تبقى الحقول على الشاشة."],
  invalid: ["Vérifiez les références et les champs.", "Check the references and fields.", "تحقق من المراجع والحقول."],
  conflict: ["La preuve ou l’état du dossier doit être vérifié.", "The evidence or application state needs to be verified.", "يجب التحقق من الإثبات أو حالة الطلب."],
  teachingConflict: ["Conflit d’enregistrement pédagogique. Vérifiez la séance ou la présence avant de recommencer.", "Learning record conflict. Check the session or attendance before trying again.", "تعارض في التسجيل التعليمي. تحقق من الحصة أو الحضور قبل إعادة المحاولة."],
  saved: ["Reçu enregistré. Admission à vérifier dans le registre", "Receipt recorded. Check admission in the register", "تم حفظ الإيصال. تحقق من القبول في السجل"],
  checkReceipt: ["Rapprocher un reçu du registre", "Match a receipt against the register", "مطابقة الإيصال مع السجل"],
  compareReceipt: ["Vérifier dans ce groupe", "Check in this group", "التحقق في هذه المجموعة"],
  noMatch: ["Aucune correspondance visible. Ne recréez pas le dossier.", "No visible match. Do not register again.", "لا يوجد تطابق ظاهر. لا تعد التسجيل."],
  receiptState: ["Statut lu dans le registre", "Status in the register", "الحالة في السجل"],
  uncertain: ["Réponse non confirmée. Reprenez la même opération sans modifier la preuve.", "Response unconfirmed. Retry the same operation without changing the evidence.", "لم يتم تأكيد الرد. أعد نفس العملية دون تغيير الإثبات."],
  retryIntake: ["Reprendre à l’identique", "Retry unchanged", "إعادة المحاولة دون تغيير"],
  forgetIntake: ["Effacer la saisie locale seulement", "Clear local input only", "مسح الإدخال المحلي فقط"],
  confirmed: ["Décision enregistrée", "Decision recorded", "تم تسجيل القرار"],
  loading: ["Vérification en cours…", "Checking…", "جارٍ التحقق…"],
  period: ["Période", "Period", "الفترة"],
  pending: ["En attente", "Pending", "قيد الانتظار"],
  active: ["Admis", "Admitted", "مقبول"],
  rejected: ["Refusé", "Rejected", "مرفوض"],
  state: ["État", "Status", "الحالة"],
  teaching: ["Planifier un enseignement", "Schedule a class", "جدولة درس"],
  lessonRef:["Leçon visée à rattacher","Link approved lesson","ربط الدرس المعتمد"],
  noLessonRef:["Sans référence","No reference","دون مرجع"],
  readLesson:["Ouvrir la leçon","Open lesson","فتح الدرس"],
  backToHistory:["Revenir au bilan","Return to summary","العودة إلى الحصيلة"],
  resumeHistory:["Reprendre la page interrompue","Resume interrupted page","استئناف الصفحة المنقطعة"],
  lesson: ["Intitulé du cours", "Class title", "عنوان الدرس"],
  date: ["Date", "Date", "التاريخ"],
  schedule: ["Enregistrer la séance", "Save class session", "حفظ الحصة"],
  sessionRegisterHeading: ["Registre des séances", "Class session register", "سجل الحصص"],
  selectRecipeGroup: ["Choisir le groupe de recette", "Choose the test group", "اختر مجموعة الاختبار"],
  groupSelected: ["Groupe sélectionné · registre actualisé", "Group selected · register refreshed", "تم اختيار المجموعة وتحديث السجل"],
  openSessions: ["Consulter les séances", "View class sessions", "عرض الحصص"],
  sessionPage: ["Séances affichées sur cette page", "Sessions shown on this page", "الحصص المعروضة في هذه الصفحة"],
  sessionEmpty: ["Aucune séance enregistrée sur cette page.", "No sessions recorded on this page.", "لا توجد حصص مسجلة في هذه الصفحة."],
  scheduled: ["Planifiée", "Scheduled", "مجدولة"],
  selectSession: ["Choisir cette séance", "Select this session", "اختر هذه الحصة"],
  viewLearnerHistory: ["Consulter ses présences", "View attendance history", "عرض سجل الحضور"],
  selectLearner: ["Choisir ce dossier", "Select this learner", "اختر هذا الملف"],
  eligibleLearners: ["Apprenants habilités pour la recette", "Authorized test learners", "المتعلمون المخوّلون للاختبار"],
  recipeLearner: ["Apprenant fictif admis", "Admitted test learner", "متعلم تجريبي مقبول"],
  sessionSelected: ["Séance sélectionnée dans Présences.", "Session selected in Attendance.", "تم اختيار الحصة في قسم الحضور."],
  learnerSelected: ["Dossier sélectionné dans Présences et Suivi pédagogique.", "Learner selected in Attendance and Individual follow-up.", "تم اختيار الملف في الحضور والمتابعة الفردية."],
  recipeLessonHint: ["Intitulé de recette : commencez par RECETTE NOUR, puis utilisez des lettres non accentuées, chiffres, espaces ou tirets.", "Test title: start with RECETTE NOUR, followed by unaccented Latin letters, digits, spaces or hyphens.", "عنوان الاختبار: ابدأ بعبارة RECETTE NOUR ثم استخدم أحرفًا لاتينية دون علامات أو أرقامًا أو مسافات أو شرطات."],
  attendanceHeading: ["Présences", "Attendance", "الحضور"],
  sessionReference: ["Référence de la séance", "Session reference", "مرجع الحصة"],
  present: ["Présent", "Present", "حاضر"],
  absent: ["Absent", "Absent", "غائب"],
  excused: ["Excusé", "Excused", "بعذر"],
  recordAttendance: ["Enregistrer la présence", "Record attendance", "تسجيل الحضور"],
  sessionSaved: ["Séance enregistrée", "Class session saved", "تم حفظ الحصة"],
  attendanceSaved: ["Présence enregistrée", "Attendance recorded", "تم تسجيل الحضور"],
  network: ["Connexion interrompue.", "Connection interrupted.", "انقطع الاتصال."],
  restored: ["Envoi de la saisie chiffrée en attente. Le brouillon affiché reste séparé.", "Retry the saved encrypted entry. The current draft stays separate.", "أعد إرسال الإدخال المشفّر المحفوظ. تبقى المسودة الحالية منفصلة."],
  queued: ["Saisie en attente dans cette fenêtre. Gardez-la ouverte jusqu’à la synchronisation.", "Entry pending in this window. Keep it open until synchronization.", "الإدخال معلق في هذه النافذة. أبقها مفتوحة حتى المزامنة."],
  retry: ["Synchroniser la saisie en attente", "Sync pending entry", "مزامنة الإدخال المعلق"],
  queueTools: ["Saisie chiffrée sur cet appareil", "Encrypted entry on this device", "إدخال مشفر على هذا الجهاز"],
  queuePhrase: ["Phrase de reprise personnelle, au moins 12 caractères", "Personal recovery passphrase, at least 12 characters", "عبارة استعادة شخصية لا تقل عن 12 حرفًا"],
  queueSave: ["Conserver la saisie en attente", "Save pending entry", "حفظ الإدخال المعلق"],
  queueOpen: ["Reprendre la saisie conservée", "Restore saved entry", "استعادة الإدخال المحفوظ"],
  queueSaved: ["Saisie chiffrée conservée sur cet appareil.", "Encrypted entry saved on this device.", "تم حفظ الإدخال المشفر على هذا الجهاز."],
  queueMissing: ["Aucune saisie conservée pour ce compte.", "No saved entry for this account.", "لا يوجد إدخال محفوظ لهذا الحساب."],
  queueUnavailable: ["Impossible de conserver ou relire la saisie. Vérifiez la phrase ou le stockage local.", "Unable to save or restore the entry. Check the passphrase or local storage.", "تعذر حفظ الإدخال أو استعادته. تحقق من عبارة الاستعادة أو التخزين المحلي."],
  viewLearner:["Présences et cours","Attendance and lessons","الحضور والدروس"],
  linkedLessons:["Cours liés aux présences","Lessons linked to attendance","الدروس المرتبطة بالحضور"],
  privateWork:["Accès indisponible aux remises, corrections et résultats individuels. Le statut de remise est inconnu. Les travaux personnels restent privés.","Submissions, grading and individual results are inaccessible. Submission status is unknown. Personal work remains private.","لا يتوفر إذن للاطلاع على التسليمات والتصحيحات والنتائج الفردية. حالة التسليم مجهولة. تبقى الأعمال الشخصية خاصة."],
  noSession:["Séance introuvable pour ce groupe et cette date.","No matching session for this group and date.","لم توجد حصة مطابقة لهذه المجموعة والتاريخ."],
  backRow:["Revenir à la ligne du registre","Return to register row","العودة إلى صف السجل"],
  reloadGroup:["Relire le groupe après décision","Reload group after decision","تحديث المجموعة بعد القرار"],
  historyHeading: ["Suivi pédagogique individuel — Historique des présences","Individual learning follow-up — Attendance history","المتابعة التعليمية الفردية — سجل الحضور"],
  historyMore: ["Cumul partiel des pages chargées","Running total for loaded pages","إجمالي جزئي للصفحات المحملة"],
  historyAll: ["Bilan des présences chargées","Attendance summary for loaded records","ملخص سجلات الحضور المحملة"],
  historyPage: ["Bilan des présences sur cette page","Attendance summary on this page","ملخص الحضور في هذه الصفحة"],
  periodAll:["Tous les mois chargés","All loaded months","كل الأشهر المحملة"],
  laterAttendance:["Présence ultérieure à la même leçon","Later attendance for the same lesson","حضور لاحق للدرس نفسه"],
  catchUpCount:["Absences ou excuses pour cette leçon","Absences or excused sessions for this lesson","الغياب بعذر أو بدونه لهذا الدرس"],
  catchUpLink:["Lien de révision pour l’apprenant · sans donnée du groupe","Learner revision link · no group data","رابط المراجعة للمتعلم دون بيانات المجموعة"],
  resumeCalendar:["Reprendre le calendrier interrompu","Resume calendar lookup","متابعة تحميل الجدول"],
  catchUpCalendar:["Calendrier incomplet. Relancez la consultation avant de programmer une séance.","Incomplete calendar. Refresh before scheduling.","الجدول غير مكتمل. أعد التحميل قبل البرمجة."],
  catchUpFuture:["Séance de cette leçon déjà programmée dans le groupe","Group session already scheduled for this lesson","حصة مبرمجة لهذا الدرس في المجموعة"],
  catchUpPartial:["Suivi partiel. Chargez la suite du bilan avant de conclure.","Partial history. Load the remaining records before drawing conclusions.","السجل جزئي. حمّل بقية السجل قبل الاستنتاج."],
  catchUpLimit:["Présences enregistrées uniquement. Aucune conclusion sur les acquis.","Attendance only. No assessment of mastery.","الحضور المسجل فقط. لا يمثل تقييماً للإتقان."],
  catchUp:["Préparer une séance de reprise","Prepare a catch-up session","تحضير حصة استدراكية"],
  catchUpReady:["Groupe et leçon renseignés. Vérifiez le calendrier et choisissez une date avant d’enregistrer.","Group and lesson filled in. Check the calendar and select a date before saving.","تم تحديد المجموعة والدرس. راجع الجدول واختر تاريخًا قبل الحفظ."],
  catchUpBusy:["Une séance est déjà en préparation. Aucune saisie remplacée.","A session is already in progress. Your draft was preserved.","هناك حصة قيد الإعداد. تم الحفاظ على المدخلات."],
  missedLessons:["Retrouver les cours manqués","Find missed lessons","عرض الدروس الفائتة"],
  attendancePeriod:["Mois de suivi","Attendance month","شهر المتابعة"],
  historyRate: ["Taux de présence (sur les états affichés)","Attendance rate (displayed records)","نسبة الحضور (للسجلات المعروضة)"],
  historyEmpty: ["Aucune présence enregistrée sur cette page.","No attendance recorded on this page.","لا توجد سجلات حضور في هذه الصفحة."],
  directoryHeading: ["Registre du groupe", "Group register", "سجل المجموعة"],
  search: ["Rechercher", "Search", "بحث"],
  next: ["Page suivante", "Next page", "الصفحة التالية"],
  export: ["Exporter cette page", "Export this page", "تصدير هذه الصفحة"],
  entries: ["Dossiers affichés sur cette page", "Records shown on this page", "الملفات المعروضة في هذه الصفحة"],
  paused: ["Suspendu", "Paused", "معلق"],
  completed: ["Terminé", "Completed", "مكتمل"],
  withdrawn: ["Retiré", "Withdrawn", "منسحب"],
};

// Hidden inputs treat .value as a default; a native reset alone does not retire
// an acknowledged operation. Keep its key until the server confirms the write.
export function resetNourOfficeForm(target) {
  target.reset();
  if (target.elements.operationId) target.elements.operationId.value = "";
}

export function joinHistory(previous,input,result){
  if(!input.after)return {...result,input};
  if(previous?.input.enrollmentId!==input.enrollmentId || previous.after!==input.after || result.after===input.after)throw Error("invalid");
  const records=new Map(previous.records.map(row=>[row.sessionId,row]));
  for(const row of result.records)records.set(row.sessionId,row);
  return {...result,input,records:[...records.values()]};
}
function start() {
  const state = window.WATFirebase;
  const form = action => document.querySelector('form[data-action="' + action + '"]');
  const intake = document.getElementById("office-intake");
  const review = document.getElementById("office-review");
  const teaching = document.getElementById("office-session");
  const attendance = document.getElementById("office-attendance");
  const sessionRegister = document.getElementById("office-session-register");
  const sessionNext = document.getElementById("office-session-next");
  const sessionLearners = document.getElementById("office-session-learners");
  const directory = document.getElementById("office-directory");
  const history = document.getElementById("office-history");
  const historyNext = document.getElementById("office-history-next");
  const consentCapture = document.getElementById("office-consent-capture");
  const consentVerify = document.getElementById("office-consent-verify");
  const nextPage = document.getElementById("office-directory-next");
  const csv = document.getElementById("office-directory-export");
  const dossier = document.getElementById("office-dossier");
  const status = document.getElementById("office-status");
  const retry = document.getElementById("office-retry");
  const queueTools = document.getElementById("office-queue-tools");
  const groupPicker = document.getElementById("office-select-group");
  const phraseField = document.getElementById("office-queue-phrase");
  const queueStore = createNourOfficeQueue();
  let language = "fr";
  let visibleScopes = [];
  let enrollment;
  let generation = 0;
  let busy = false;
  let queueBusy = false;
  let queued;
  let page;
  let historyPage;
  let sessionPage;
  let selectedGroup;
  let directoryReview;
  let directoryHistory, reloadInput;
  const shortRef=(item,index)=>String(index+1).padStart(2,"0")+" · "+item.enrollmentId.slice(-8);
  function backLink(container,action,id){
    const index=page?.enrollments.findIndex(row=>row.enrollmentId===id)??-1;
    if(index<0)return;
    const owner=page;
    const back=document.createElement("button");
    back.type="button";back.className="btn secondary";
    back.textContent=translate("backRow")+" · "+shortRef(owner.enrollments[index],index);
    back.onclick=()=>{
      if(owner===page)document.getElementById("office-directory-items").children[index]?.querySelector('[data-register-action="'+action+'"]')?.focus();
    };
    container.append(back);
  }
  // Read a separate register cursor. Never select a sheet or modify the draft.
  // La séance accepte un seul champ lesson. Réserver un code exact, sans recherche par titre.
  const lessonPicker=document.getElementById("office-lesson-ref");
  const lessonField=form("schedule").elements.lesson;
  const catalogue=new Map();
  for(const id of [1,2,7]){
    const content=document.getElementById("nh-lesson-"+id)?.content;
    if(!content)continue;
    const ref="RECETTE NOUR WAT-NH-V1-L"+id;
    catalogue.set(ref,content);
    lessonPicker.add(new Option(id+" · "+content.querySelector("h2").textContent,ref));
  }
  let freeTitle="";
  lessonPicker.onchange=()=>{
    if(!lessonField.readOnly)freeTitle=lessonField.value;
    lessonField.readOnly=catalogue.has(lessonPicker.value);
    lessonField.value=lessonField.readOnly?lessonPicker.value:freeTitle;
  };
  form("schedule").addEventListener("reset",()=>{freeTitle="";lessonField.readOnly=false});
  function lessonLookup(container,records,label,groupId){
    const owner=historyPage,epoch=generation,origin=page,actor=state.auth.currentUser;
    const button=document.createElement("button"),output=document.createElement("div");
    button.type="button";button.className="btn secondary";button.textContent=translate(label);
    if(label==="openSheet")button.setAttribute("aria-label",translate(label)+" · "+records[0].sessionDate+" · "+(owner.records.indexOf(records[0])+1));
    output.setAttribute("role","status");output.tabIndex=-1;
    const valid=()=>actor&&actor===state.auth.currentUser&&epoch===generation&&origin===page&&owner===historyPage&&button.isConnected&&!sessionRegister.hidden&&!history.hidden;
    let resume=null;
    button.onclick=async()=>{
      if(!valid()||busy||queueBusy||queued||button.hasAttribute("aria-disabled"))return;
      if(resume&&!navigator.onLine)return;
      button.setAttribute("aria-disabled","true");output.textContent=translate("loading");
      const review=label==="missedLessons";
      const first=review?records.reduce((date,r)=>r.sessionDate<date?r.sessionDate:date,"9999-12-31"):null;
      const later=review?owner.records.filter(r=>r.status==="present"&&r.sessionDate>first):[];
      const wanted=new Map([...records,...later].map(r=>[r.sessionId,r.sessionDate]));
      const saved=resume&&resume.expires>Date.now()?resume:null;
      resume=null;button.textContent=translate(label);
      const found=saved?.found??new Map(),seen=saved?.seen??new Set(),upcoming=saved?.upcoming??new Map();
      const today=new Intl.DateTimeFormat("sv-SE",{timeZone:"Africa/Porto-Novo"}).format(new Date());
      try{
        if(!navigator.onLine)throw Error("offline");
        let after=saved?.after,partial=false;
        do{
          if(seen.has(after)||seen.size>=50){
            if(review&&found.size){partial=true;break}
            throw Error("unavailable");
          }
          seen.add(after);
          let result;
          try{result=await request("sessionRegister",{groupId,after})}
          catch(error){
            if(!valid())return;
            if(review&&after&&["network","offline"].includes(error.message)){
              seen.delete(after);
              resume={after,found,seen,upcoming,expires:saved?.expires??Date.now()+300000};
              button.textContent=translate("resumeCalendar");
              partial=true;break;
            }
            throw error;
          }
          if(!valid())return;
          for(const item of result.records){
            if(review&&catalogue.has(item.lesson)&&item.sessionDate>today&&!wanted.has(item.sessionId)){
              const next=upcoming.get(item.lesson);
              if(!next||next>item.sessionDate)upcoming.set(item.lesson,item.sessionDate);
            }
            if(wanted.get(item.sessionId)!==item.sessionDate)continue;
            if(found.has(item.sessionId)&&found.get(item.sessionId)!==item.lesson)throw Error("unavailable");
            found.set(item.sessionId,item.lesson);
          }
          after=result.after;
        }while(after&&(review||found.size<wanted.size));
        output.replaceChildren();
        const attended=new Map(),lastMissed=new Map(),counts=new Map();
        if(review)for(const r of records){
          const key=found.get(r.sessionId);
          if(!catalogue.has(key))continue;
          counts.set(key,(counts.get(key)||0)+1);
          if(!lastMissed.has(key)||r.sessionDate>lastMissed.get(key).sessionDate)lastMissed.set(key,r);
        }
        if(review){
          const info=document.createElement("p");
          info.textContent=translate("catchUpLimit");
          if(owner.after||found.size<wanted.size)info.textContent+=" "+translate("catchUpPartial");
          if(partial)info.textContent+=" "+translate("catchUpCalendar");
          output.append(info);
          for(const item of later){
            const ref=found.get(item.sessionId);
            if(!catalogue.has(ref))continue;
            if(!attended.has(ref))attended.set(ref,[]);
            attended.get(ref).push(item.sessionDate);
          }
          for(const dates of attended.values())dates.sort();
        }
        for(const r of records){
          const line=document.createElement("p");
          line.textContent=r.sessionDate+" · "+(found.get(r.sessionId)??translate("noSession"))+" · "+translate(r.status);
          output.append(line);
          const ref=found.get(r.sessionId);
          if(!ref?.startsWith("RECETTE NOUR WAT-NH-V1-L")||!catalogue.has(ref))continue;
          const content=catalogue.get(ref);
          line.textContent=r.sessionDate+" · "+content.querySelector("h2").textContent+" · "+translate(r.status);
          const laterDate=attended.get(ref)?.find(date=>date>r.sessionDate);
          if(laterDate)line.textContent+=" · "+translate("laterAttendance")+" · "+laterDate;
          if(review){
            // Preserve every dated attendance record, with a single action on the last absence.
            if(lastMissed.get(ref)!==r)continue;
            if(counts.get(ref)>1)line.textContent+=" · "+translate("catchUpCount")+" · "+counts.get(ref);
            if(upcoming.has(ref))line.textContent+=" · "+translate("catchUpFuture")+" · "+upcoming.get(ref);
          }
          const open=document.createElement("button");
          open.type="button";open.className="btn secondary";open.textContent=translate("readLesson");
          open.onclick=()=>{
            if(!valid()||busy||queueBusy||!open.isConnected)return;
            const dialog=document.createElement("dialog"),close=document.createElement("button"),article=document.createElement("article");
            dialog.style.cssText="max-width:min(92vw,42rem);max-height:85vh;overflow:auto";
            dialog.setAttribute("aria-label",content.querySelector("h2").textContent);
            article.lang="fr";article.dir="ltr";article.append(content.cloneNode(true));
            close.type="button";close.className="btn";close.textContent=translate("backToHistory");
            close.onclick=()=>dialog.close();
            dialog.onclose=()=>{dialog.remove();if(valid()&&open.isConnected)open.focus()};
            dialog.append(close,article);line.append(dialog);dialog.showModal();
          };
          line.append(" ",open);
          const lessonId=/^RECETTE NOUR WAT-NH-V1-L(1|2|7)$/.exec(ref)?.[1];
          if(lessonId&&owner?.input?.enrollmentId&&groupId){
            const holder=document.createElement("span");
            const hint=document.createElement("small");
            hint.textContent=language==="ar"?"حتى ثلاثة إصدارات مشفرة، مدة كل منها 24 ساعة. لتعديل تعليمات محفوظة، استعدها أولا ثم احفظ التعديل. لا يتم الإرسال تلقائيا.":language==="en"?"Up to three encrypted versions, 24 hours each. Restore saved instructions before editing, then save the revision. Nothing is sent automatically.":"Trois versions chiffrées au maximum, 24 h chacune. Pour modifier une consigne sauvegardée, restaurez-la avant de la réviser puis enregistrez la modification. Aucun envoi automatique.";
            holder.append(hint);
            line.append(holder);
            import("./wat-nour-write-receipt.mjs").then(({homeworkPanel})=>{
              if(valid()&&holder.isConnected)homeworkPanel(holder,{role:"formateur",lang:language,lesson:lessonId,title:content.querySelector("h2").textContent,group:groupId,enrollment:owner.input.enrollmentId},valid);
            }).catch(()=>holder.remove());
          }
          if(review&&lessonId){
            const link=document.createElement("a");
            link.href="/nour-al-hidaya#revision-"+lessonId;
            link.target="_blank";link.rel="noopener noreferrer";
            link.textContent=translate("catchUpLink")+" · "+lessonId;
            line.append(" ",link);
          }
          if(partial||label!=="missedLessons"||teaching.hidden||!visibleScopes.includes(scopes.schedule))continue;
          const prepare=document.createElement("button"),notice=document.createElement("span");
          prepare.type="button";prepare.className="btn secondary";prepare.textContent=translate("catchUp");
          prepare.onclick=()=>{
            if(!valid()||!prepare.isConnected||busy||queueBusy||queued||teaching.hidden||
               !visibleScopes.includes(scopes.schedule)||form("history").elements.enrollmentId.value.trim()!==owner.input.enrollmentId)return;
            const fields=form("schedule").elements;
            if(fields.operationId.value||fields.sessionDate.value||fields.sessionDate.validity.badInput||lessonField.value||
               lessonPicker.value||(fields.groupId.value&&fields.groupId.value!==groupId)){
              notice.textContent=translate("catchUpBusy");
              return;
            }
            fields.groupId.value=groupId;
            lessonPicker.value=ref;
            lessonPicker.onchange();
            notice.textContent=translate("catchUpReady");
            status.textContent=translate("catchUpReady");
            fields.sessionDate.focus();
          };
          line.append(" ",prepare," ",notice);
        }
      }catch(error){
        resume=null;
        if(valid()&&["session","denied"].includes(error.message)){historyPage=undefined;directoryHistory=undefined;setMessage(error.message);return}
        if(valid())output.textContent=translate(["offline","denied"].includes(error.message)?error.message:"unavailable");
      }finally{
        if(valid()){button.removeAttribute("aria-disabled");if(document.activeElement===button)output.focus()}
      }
    };
    container.append(button,output);
  }
  function clearRegisterLinks(group) {
    if (directoryReview && directoryReview !== group) {
      directoryReview = undefined;
      form("review").reset();
      clearDossier();
    }
    if (directoryHistory && directoryHistory !== group) {
      directoryHistory = undefined;
      form("history").reset();
      historyPage = undefined;
    }
  }
  // Invalider uniquement une sélection effectuée depuis un registre.
  // La file chiffrée et la clé d'une écriture en attente sont indépendantes.
  function leaveGroup(nextGroup) {
    reloadInput=undefined;
    clearRegisterLinks(nextGroup);
    // Invalider aussi la page capturée par un export CSV encore en vol.
    if (page && page.input.groupId !== nextGroup) page = undefined;
    if (sessionPage && sessionPage.input.groupId !== nextGroup) {
      sessionPage = undefined;
      resetDay();
    }
    if (!selectedGroup || nextGroup === selectedGroup) return;
    selectedGroup = undefined;
    if (!queued && !queueBusy) resetNourOfficeForm(form("attendance"));
    form("history").reset();
    historyPage = undefined;
    message = [];
  }
  let message = ["unavailable"];
  const translate = key => (copy[key] ?? copy.unavailable)[languages.indexOf(language)];
  try {
    const saved = localStorage.getItem(languageKey);
    if (languages.includes(saved)) language = saved;
  } catch {}
  function officeLinks(){
    const nav=document.getElementById("office-links");
    if(!nav)return;
    nav.setAttribute("aria-label",translate("title"));
    nav.replaceChildren();
    for(const panel of [teaching,sessionRegister,attendance,history,directory,intake,review,consentCapture,consentVerify]){
      if(panel.hidden)continue;
      const heading=panel.querySelector("h2[data-copy]");
      if(!heading)continue;
      const link=document.createElement("a");
      link.href="#"+panel.id;
      link.className="btn secondary";
      link.textContent=translate(heading.dataset.copy);
      nav.append(link);
    }
  }
  const day=document.getElementById("office-day");
  function resetDay(){if(day)day.value=""}
  day?.addEventListener("change",()=>paint());
  function registerLink(owner, label, action, item) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn secondary";
    button.textContent = translate(label);
    button.dataset.registerAction = action;
    if(item)button.setAttribute("aria-label",translate(label)+" · "+shortRef(item,owner.enrollments.indexOf(item)));
    button.addEventListener("click", async () => {
      if (busy || queued || queueBusy || page !== owner || !visibleScopes.includes(scopes[action])) return;
      if (!navigator.onLine) return setMessage("offline");
      const epoch = generation;
      const groupId = owner.input.groupId;
      if (form("directory").elements.groupId.value !== groupId) return;
      if (action === "sessionRegister") {
        form(action).elements.groupId.value = groupId;
        await send(action, {groupId});
        if (epoch !== generation || sessionPage?.input.groupId !== groupId) return;
      } else {
        if (!owner.enrollments.includes(item)) return;
        const enrollmentId = item.enrollmentId;
        if (action === "review") directoryReview = groupId;
        else directoryHistory = groupId;
        form(action).elements.enrollmentId.value = enrollmentId;
        await send(action, {enrollmentId});
        if (epoch !== generation || (action === "review" ? enrollment?.enrollmentId : historyPage?.input.enrollmentId) !== enrollmentId) return;
      }
      const target = action === "review" ? dossier : document.getElementById(action === "history" ? "office-history-summary" : "office-session-count");
      target.tabIndex = -1;
      target.focus();
    });
    return button;
  }
  // Keep uncertain submissions only in the current session, never in the offline queue.
  let uncertainIntake;
  const submitIntake = form("intake").querySelector("button");
  const forget = document.createElement("button");
  forget.type = "button";
  forget.className = "btn";
  forget.dataset.copy = "forgetIntake";
  forget.hidden = true;
  form("intake").append(forget);
  function lockIntake(snapshot) {
    uncertainIntake = snapshot;
    for (const field of form("intake").querySelectorAll("input")) field.readOnly = !!snapshot;
    submitIntake.dataset.copy = snapshot ? "retryIntake" : "submit";
    forget.hidden = !snapshot;
  }
  forget.onclick = () => {
    if (busy) return;
    lockIntake();
    resetNourOfficeForm(form("intake"));
    message = [];
    paint();
  };

  // Reading a receipt needs only a group and an enrollment reference, never personal fields.
  const match = document.createElement("form");
  match.id = "office-receipt";
  match.autocomplete = "off";
  match.innerHTML = `<h3 data-copy="checkReceipt"></h3>
    <label class="field"><span data-copy="group"></span><input required name="groupId" maxlength="128" pattern="[A-Za-z0-9_-]+" dir="ltr"></label>
    <label class="field"><span data-copy="reference"></span><input required name="enrollmentId" maxlength="128" pattern="[A-Za-z0-9_-]+" dir="ltr"></label>
    <button class="btn" data-copy="compareReceipt"></button>
    <p role="status"></p>`;
  directory.append(match);
  const report = match.querySelector("p");
  let comparison;
  function clearComparison() {
    comparison = undefined;
    report.textContent = "";
  }
  match.oninput = clearComparison;
  window.addEventListener("offline", clearComparison);
  match.onsubmit = async event => {
    event.preventDefault();
    if (comparison?.key === "loading" || busy || queueBusy || directory.hidden || !visibleScopes.includes(scopes.directory)) return;
    const {groupId, enrollmentId} = Object.fromEntries(new FormData(match));
    const actor = state.auth.currentUser, epoch = generation;
    const owner = comparison = {key:"loading"};
    const current = () => comparison === owner && epoch === generation && actor === state.auth.currentUser;
    const seen = new Set();
    let after;
    paintReport();
    try {
      do {
        if (!navigator.onLine) throw Error("offline");
        if (seen.has(after) || seen.size >= 50) throw Error("unavailable");
        seen.add(after);
        const result = await request("directory", {groupId, after});
        if (!current()) return;
        const rows = result.enrollments.filter(row => row.enrollmentId === enrollmentId);
        if (rows.length > 1) throw Error("unavailable");
        if (rows.length) {
          comparison = {key:"receiptState", status:rows[0].status};
          return;
        }
        after = result.after;
      } while (after);
      comparison = {key:"noMatch"};
    } catch (error) {
      if (current()) comparison = {key:error.message};
    } finally {
      paintReport();
    }
  };
  function paintReport() {
    report.textContent = comparison ? translate(comparison.key) +
      (comparison.status ? " · " + translate(comparison.status) : "") : "";
  }

  function paint() {
    paintReport();
    officeLinks();
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
    window.WATRefreshNetworkNotice?.();
    document.querySelectorAll("[data-copy]").forEach(node => { node.textContent = translate(node.dataset.copy); });
    document.querySelectorAll("[data-lang]").forEach(node => {
      node.setAttribute("aria-pressed", String(node.dataset.lang === language));
    });
    status.textContent = !message[0] ? "" : message[1] ? translate(message[0]) + " · " + message[1] : translate(message[0]);
    const list = document.getElementById("office-directory-items");
    list.replaceChildren(...(page?.enrollments ?? []).map((item,index) => {
      const row = document.createElement("li");
      row.textContent = shortRef(item,index) + " · " + translate(item.status);
      if (item.status === "pending" && !review.hidden)
        row.append(document.createElement("br"), registerLink(page, "review", "review", item));
      if (item.status === "active" && !history.hidden && reference.test(item.enrollmentId))
        row.append(document.createElement("br"), registerLink(page, sessionRegister.hidden?"viewLearnerHistory":"viewLearner", "history", item));
      return row;
    }));
    document.getElementById("office-directory-count").textContent = page ? translate("entries") + " · " + page.enrollments.length : "";
    if (page && !sessionRegister.hidden)
      document.getElementById("office-directory-count").append(document.createElement("br"), registerLink(page, "openSessions", "sessionRegister"));
    if(reloadInput&&!directory.hidden){
      const input=reloadInput;
      const reload=document.createElement("button");
      reload.type="button";reload.className="btn secondary";reload.textContent=translate("reloadGroup");
      reload.onclick=()=>{if(reloadInput===input&&form("directory").elements.groupId.value===input.groupId)void send("directory",input)};
      document.getElementById("office-directory-count").append(reload);
    }
    nextPage.hidden = !page?.after;
    csv.hidden = !page?.enrollments.length;
    const allSessions=sessionPage?.records ?? [];
    const agenda=document.getElementById("office-agenda");
    if(agenda)agenda.hidden=sessionRegister.hidden||!allSessions.length;
    const sessionRecords=day?.value?allSessions.filter(s=>s.sessionDate===day.value):allSessions;
    const choose = (label, action) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "btn secondary";
      button.textContent = translate(label);
      button.addEventListener("click", () => { if (!busy && !queueBusy && !queued && !attendance.hidden) action(); });
      return button;
    };
    document.getElementById("office-session-count").textContent = !sessionPage ? "" : !sessionRecords.length
      ? translate("sessionEmpty") : translate("sessionPage") + " · " + sessionRecords.length;
    document.getElementById("office-session-items").replaceChildren(...sessionRecords.slice().sort((a,b)=>b.sessionDate.localeCompare(a.sessionDate)||a.lesson.localeCompare(b.lesson)).map(item=>{
      const row = document.createElement("li");
      const label = document.createElement("span");
      row.dataset.session=item.sessionId;
      label.textContent = item.sessionDate + " · " + item.lesson + " · " + translate(item.status);
      row.append(label);
      if (!attendance.hidden) {
        row.append(document.createElement("br"), choose("selectSession",()=>{
          selectedGroup = sessionPage.input.groupId;
          form("attendance").elements.sessionId.value = item.sessionId;
          setMessage("sessionSelected");
          const learnerButton = document.querySelector("#office-session-learner-items button");
          (learnerButton ?? form("attendance").elements.enrollmentId).focus();
        }));
      }
      return row;
    }));
    sessionNext.hidden = !sessionPage?.after;
    sessionLearners.hidden = attendance.hidden || !sessionPage?.attendanceLearners.length;
    document.getElementById("office-session-learner-items").replaceChildren(...(sessionPage?.attendanceLearners ?? []).map(item=>{
      const row = document.createElement("li");
      const label = document.createElement("span");
      label.textContent = translate("recipeLearner") + " · " + item.enrollmentId.slice(-8);
      row.append(label, document.createElement("br"), choose("selectLearner",()=>{
        selectedGroup = sessionPage.input.groupId;
        form("attendance").elements.enrollmentId.value = item.enrollmentId;
        form("history").elements.enrollmentId.value = item.enrollmentId;
        historyPage = undefined;
        directoryHistory=undefined;
        paint();
        setMessage("learnerSelected");
        form("attendance").elements.status.focus();
      }));
      if (!history.hidden && visibleScopes.includes(scopes.history)) {
        row.append(choose("viewLearnerHistory", async ()=>{
          if (!navigator.onLine) return setMessage("offline");
          const before = generation;
          selectedGroup = sessionPage.input.groupId;
          directoryHistory=undefined;
          form("history").elements.enrollmentId.value = item.enrollmentId;
          await send("history", {enrollmentId:item.enrollmentId});
          if (before !== generation || historyPage?.input.enrollmentId !== item.enrollmentId) return;
          const summary = document.getElementById("office-history-summary");
          summary.tabIndex = -1;
          summary.focus();
        }));
      }
      return row;
    }));
    const loaded=historyPage?.records ?? [];
    const months=[...new Set(loaded.map(r=>r.sessionDate.slice(0,7)))].sort().reverse();
    const records=historyPage?.month ? loaded.filter(r=>r.sessionDate.startsWith(historyPage.month+"-")) : loaded;
    const counts = Object.fromEntries(["present","absent","excused"].map(s=>[s,records.filter(r=>r.status===s).length]));
    document.getElementById("office-history-summary").textContent = !historyPage ? "" : !records.length ? translate("historyEmpty") :
      translate(historyPage.after?"historyMore":"historyAll") + " · "+records.length+" · " + ["present","absent","excused"].map(s=>translate(s)+": "+counts[s]).join(" · ") +
      " · " + translate("historyRate") + ": " + Math.round(100*counts.present/records.length) + "%";
    const summary=document.getElementById("office-history-summary");
    const linked=historyPage&&directoryHistory&&directoryHistory===page?.input.groupId&&page.enrollments.some(item=>item.enrollmentId===historyPage.input.enrollmentId&&item.status==="active");
    const lookupGroup=linked?directoryHistory:(!directoryHistory&&sessionPage?.attendanceLearners.some(a=>a.enrollmentId===historyPage?.input.enrollmentId)?sessionPage.input.groupId:null);
    if(months.length){
      const owner=historyPage;
      const label=document.createElement("label"),select=document.createElement("select");
      label.textContent=translate("attendancePeriod");
      select.id="office-period";
      select.add(new Option(translate("periodAll"),""));
      for(const month of months)select.add(new Option(month,month));
      select.value=owner.month||"";
      select.onchange=()=>{
        if(owner!==historyPage||!select.isConnected||busy||queueBusy)return;
        owner.month=select.value;
        paint();
        document.getElementById("office-period")?.focus();
      };
      label.append(select);summary.append(label);
      const missed=records.filter(r=>r.status==="absent"||r.status==="excused");
      if(missed.length&&lookupGroup&&!sessionRegister.hidden&&!history.hidden)
        lessonLookup(summary,missed,"missedLessons",lookupGroup);
    }
    if(linked){
      const note=document.createElement("p");note.textContent=translate("privateWork");summary.append(note);
      if(records.length&&!sessionRegister.hidden)lessonLookup(summary,records,"linkedLessons",lookupGroup);
      backLink(summary,"history",historyPage.input.enrollmentId);
    }
    document.getElementById("office-history-items").replaceChildren(...records.slice().sort((a,b)=>b.sessionDate.localeCompare(a.sessionDate)).map(r=>{
      const row=document.createElement("li");
      row.textContent=r.sessionDate+" · "+translate(r.status)+" · "+r.sessionId.slice(-8);
      if(!sessionRegister.hidden&&lookupGroup)lessonLookup(row,[r],"openSheet",lookupGroup);
      return row;
    }));
    historyNext.hidden = !historyPage?.after;
    historyNext.textContent=translate(historyPage?.interrupted?"resumeHistory":"next");
    dossier.replaceChildren();
    if (!enrollment) return;
    if(directoryReview&&page?.input.groupId===directoryReview)backLink(dossier,"review",enrollment.enrollmentId);
    for (const [label, value] of [
      ["reference", enrollment.enrollmentId], ["group", enrollment.groupId],
      ["period", enrollment.periodId], ["state", translate(enrollment.status)],
    ]) {
      if (typeof value !== "string" || !value) continue;
      const term = document.createElement("dt");
      const definition = document.createElement("dd");
      term.textContent = translate(label);
      definition.textContent = value;
      dossier.append(term, definition);
    }
  }
  function setMessage(key, receipt) {
    message = [key, receipt];
    paint();
  }
  function warnIfPending(event) {
    event.preventDefault();
    event.returnValue = "";
  }
  function updateQueue(entry) {
    queued = entry;
    // La commande en attente est immuable jusqu’à la reprise.
    for (const action of ["schedule", "attendance"]) {
      form(action).inert = entry?.action === action;
    }
    form("directory").elements.groupId.readOnly = Boolean(entry);
    form("sessionRegister").elements.groupId.readOnly = Boolean(entry);
    retry.hidden = !entry;
    if (entry && !entry.recordId) window.addEventListener("beforeunload", warnIfPending);
    else window.removeEventListener("beforeunload", warnIfPending);
  }
  document.querySelectorAll("[data-lang]").forEach(button => button.addEventListener("click", () => {
    language = button.dataset.lang;
    try { localStorage.setItem(languageKey, language); } catch {}
    paint();
  }));
  if (location.origin !== staging || window.WAT_ENABLE_NOUR_OFFICE !== true || !state?.webAppCheck) {
    paint();
    return;
  }
  const request = createNourOfficeClient({ state, origin: location.origin });
  const clearDossier = () => {
    enrollment = undefined;
    form("decision").hidden = true;
    form("duplicate").hidden = true;
    form("duplicate").reset();
    paint();
  };
  form("review").elements.enrollmentId.addEventListener("input", () => {directoryReview = undefined; clearDossier();});
  state.auth.onAuthStateChanged(async user => {
    const check = ++generation;
    lockIntake();
    match.reset();
    clearComparison();
    reloadInput = selectedGroup = directoryReview = directoryHistory = undefined;
    resetDay();
    updateQueue(undefined);
    phraseField.value = "";
    queueTools.hidden = true;
    groupPicker.hidden = true;
    intake.hidden = review.hidden = teaching.hidden = attendance.hidden = history.hidden = sessionRegister.hidden = directory.hidden = consentCapture.hidden = consentVerify.hidden = true;
    officeLinks();
    visibleScopes = [];
    resetNourOfficeForm(form("intake"));
    form("review").reset();
    resetNourOfficeForm(form("schedule"));
    resetNourOfficeForm(form("attendance"));
    form("directory").reset();
    form("history").reset();
    form("sessionRegister").reset();
    sessionPage = undefined;
    historyPage = undefined;
    resetNourOfficeForm(form("consentCapture"));
    form("consentVerify").reset();
    page = undefined;
    clearDossier();
    if (!user?.emailVerified) return setMessage("session");
    setMessage("loading");
    try {
      const snapshot = await state.db.collection("staffAccess").doc(user.uid).get({ source: "server" });
      if (check !== generation || state.auth.currentUser !== user) return;
      const access = snapshot.data();
      if (access?.active !== true || !Array.isArray(access.scopes) ||
          snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) return setMessage("denied");
      if(state.projectId==="wat-connect-staging")void purgeHomeworkDrafts(user.uid,"formateur",()=>check===generation&&state.auth.currentUser===user).catch(()=>{});
      visibleScopes = access.scopes.filter(scope => Array.isArray(window.WAT_NOUR_AVAILABLE_SCOPES) && window.WAT_NOUR_AVAILABLE_SCOPES.includes(scope));
      intake.hidden = !visibleScopes.includes(scopes.intake);
      review.hidden = !visibleScopes.includes(scopes.review);
      teaching.hidden = !visibleScopes.includes(scopes.schedule);
      sessionRegister.hidden = !visibleScopes.includes(scopes.sessionRegister);
      groupPicker.hidden = sessionRegister.hidden;
      attendance.hidden = !visibleScopes.includes(scopes.attendance);
      history.hidden = attendance.hidden;
      directory.hidden = !visibleScopes.includes(scopes.directory);
      queueTools.hidden = attendance.hidden && teaching.hidden;
      consentCapture.hidden = !visibleScopes.includes(scopes.consentCapture);
      consentVerify.hidden = !visibleScopes.includes(scopes.consentVerify);
      if (!Object.values(scopes).some(scope => visibleScopes.includes(scope))) return setMessage("denied");
      officeLinks();
      message = [];
      status.textContent = "";
    } catch {
      if (check === generation) setMessage("unavailable");
    }
  });

  const queueable = action => action === "schedule" || action === "attendance";
  async function send(action, input, recordId, selectGroup = false) {
    if (busy || !visibleScopes.includes(scopes[action])) return;
    if (action === "directory") {
      if (queued || queueBusy) return setMessage("queued");
      leaveGroup(input.groupId);
      page = undefined;
    }
    if (action === "review") clearDossier();
    const priorHistory=action==="history"&&input.after?historyPage:undefined;
    const historyActor=state.auth.currentUser,historyGroup=directoryHistory??selectedGroup;
    const sameHistory=()=>historyActor===state.auth.currentUser&&historyGroup===(directoryHistory??selectedGroup)&&
      historyPage===priorHistory&&form("history").elements.enrollmentId.value.trim()===input.enrollmentId;
    if(action==="history"&&!priorHistory)historyPage=undefined;
    if (action === "sessionRegister") {
      if (queued || queueBusy) return setMessage("queued");
      leaveGroup(input.groupId);
      resetDay();
      sessionPage = undefined;
    }
    const originPage=page;
    const startGeneration = generation;
    const uid = state.auth.currentUser?.uid;
    busy = true;
    const controls = Array.from(document.querySelectorAll("form input,form button,form select"));
    controls.forEach(control => { control.disabled = true; });
    groupPicker.disabled = true;
    setMessage("loading");
    try {
      const result = await request(action, input);
      if (startGeneration !== generation) return;
      if ((action==="history"||action==="review")&&originPage!==page)return;
      if (recordId) {
        try { await queueStore.acknowledge(uid, recordId); } catch { /* Server receipt allows an idempotent retry. */ }
        if (startGeneration !== generation) return;
      }
      if (action === "consentCapture") {
        if (!intake.hidden && !uncertainIntake) {
          for (const field of ["groupId", "displayName", "email", "operationId"]) {
            form("intake").elements[field].value = input[field] ?? "";
          }
          form("intake").elements.consentRef.value = result.reference;
        }
        resetNourOfficeForm(form(action));
        setMessage("consentCaptured", result.reference);
      } else if (action === "consentVerify") {
        resetNourOfficeForm(form(action));
        setMessage("consentVerified", result.reference);
      } else if (action === "intake") {
        lockIntake();
        resetNourOfficeForm(form("intake"));
        clearDossier();
        if (!review.hidden) {
          directoryReview = input.groupId;
          form("review").elements.enrollmentId.value = result.enrollmentId;
        }
        if (!directory.hidden) {
          clearComparison();
          match.elements.groupId.value = input.groupId;
          match.elements.enrollmentId.value = result.enrollmentId;
        }
        setMessage("saved", result.enrollmentId);
      } else if (action === "review") {
        if (directoryReview && (result.groupId !== directoryReview||result.status!=="pending")) return setMessage("denied");
        enrollment = result;
        form("decision").hidden = !visibleScopes.includes(scopes.decision) || !reference.test(result.enrollmentId);
        form("duplicate").hidden = !visibleScopes.includes(scopes.duplicate) || !reference.test(result.enrollmentId);
        message = [];
        paint();
      } else if (action === "decision" || action === "duplicate") {
        if (match.elements.enrollmentId.value === input.enrollmentId) clearComparison();
        if (page?.enrollments.some(item=>item.enrollmentId===input.enrollmentId)){
          reloadInput=page.input;page=undefined;
        }
        enrollment = { ...enrollment, status: result.status };
        form("decision").hidden = true;
        form("duplicate").hidden = true;
        setMessage("confirmed", translate(result.status));
      } else if (action === "sessionRegister") {
        sessionPage = { ...result, input };
        if (selectGroup) {
          // Fill only after a successful, server-authorized read. Never
          // derive or grant permissions from the client-side shortcut.
          form("sessionRegister").elements.groupId.value = input.groupId;
          if (!teaching.hidden) form("schedule").elements.groupId.value = input.groupId;
          if (!directory.hidden) {
            form("directory").elements.groupId.value = input.groupId;
            page = undefined;
          }
          setMessage("groupSelected");
        } else {
          message = [];
          paint();
        }
      } else if (action === "history") {
        if(!sameHistory()){historyPage=undefined;paint();return}
        historyPage = joinHistory(priorHistory,input,result);
        if(priorHistory?.month)historyPage.month=priorHistory.month;
        message = [];
        paint();
      } else if (action === "directory") {
        page = { ...result, input };
        message = [];
        paint();
      } else {
        // Après réouverture, le reçu peut appartenir à une autre saisie du
        // même compte. Acquitter la file sans toucher au groupe affiché.
        if (queueable(action) && form(action).elements.operationId.value !== input.operationId) {
          if (action === "attendance" && historyPage?.input.enrollmentId === input.enrollmentId) {
            historyPage = undefined;
          }
          return setMessage(action === "schedule" ? "sessionSaved" : "attendanceSaved", result.id);
        }
        resetNourOfficeForm(form(action));
        if (action === "schedule") {
          leaveGroup(input.groupId);
          if (!attendance.hidden) {
            selectedGroup = input.groupId;
            form("attendance").elements.sessionId.value = result.id;
          }
          if (!sessionRegister.hidden) {
            form("sessionRegister").elements.groupId.value = input.groupId;
            sessionPage = undefined;
          }
          if (!directory.hidden) form("directory").elements.groupId.value = input.groupId;
        }
        if (action === "attendance") {
          historyPage = undefined;
          form("history").elements.enrollmentId.value = input.enrollmentId;
        }
        setMessage(action === "schedule" ? "sessionSaved" : "attendanceSaved", result.id);
      }
    } catch (error) {
      if (startGeneration === generation) {
        if (action === "intake" && ["network","unavailable"].includes(error.message)) {
          lockIntake(Object.freeze({...input}));
          return setMessage("uncertain");
        }
        if(["denied","session"].includes(error.message)){
          clearComparison();
          if (action === "intake") {
            lockIntake();
            resetNourOfficeForm(form("intake"));
          }
          historyPage=undefined;directoryHistory=undefined;
        }
        if(action==="history"){
          const interrupted=error.message==="network"||error.code==="auth/network-request-failed"||error.code==="appCheck/fetch-network-error";
          if(interrupted&&historyPage&&priorHistory&&sameHistory()&&priorHistory.after===input.after&&priorHistory.input.enrollmentId===input.enrollmentId){
            priorHistory.interrupted=true;setMessage("network");return;
          }
          historyPage=undefined;
        }
        if (queueable(action) && error.message === "network" && !queued) {
          updateQueue({ action, input, generation, recordId });
          setMessage("queued");
        } else {
          setMessage(error.message);
        }
      }
    } finally {
      busy = false;
      controls.forEach(control => { control.disabled = false; });
      groupPicker.disabled = false;
    }
  }
  groupPicker.addEventListener("click", () => {
    if (groupPicker.hidden || busy || queueBusy || queued) return;
    if (!navigator.onLine) return setMessage("offline");
    void send("sessionRegister", { groupId: recipeGroupId }, undefined, true);
  });
  function resume() {
    if (!queued || busy || queueBusy || !navigator.onLine || queued.generation !== generation) return;
    const entry = queued;
    updateQueue(undefined);
    void send(entry.action, entry.input, entry.recordId);
  }
  retry.addEventListener("click", resume);
  function queueAction(buttonId, work) {
    document.getElementById(buttonId).addEventListener("click", async () => {
      const uid = state.auth.currentUser?.uid;
      if (!uid || busy || queueBusy || queueTools.hidden) return;
      const before = generation;
      const phrase = phraseField.value;
      phraseField.value = "";
      queueBusy = true;
      try {
        await work(uid, phrase, before);
      } catch {
        if (before === generation) setMessage("queueUnavailable");
      } finally {
        queueBusy = false;
      }
    });
  }
  queueAction("office-queue-save", async (uid, phrase, before) => {
    const entry = queued;
    if (!entry) return setMessage("queueMissing");
    if (entry.recordId) return setMessage("queueSaved");
    const record = await sealNourOfficeEntry(uid, entry, phrase);
    if (generation !== before || queued !== entry) return;
    await queueStore.add(uid, record);
    if (generation !== before || queued !== entry) return;
    updateQueue({ ...entry, recordId: record.recordId });
    setMessage("queueSaved");
  });
  queueAction("office-queue-open", async (uid, phrase, before) => {
    if (queued) return setMessage("queued");
    const record = await queueStore.read(uid);
    if (generation !== before) return;
    if (!record) return setMessage("queueMissing");
    const entry = await openNourOfficeEntry(uid, record, phrase);
    if (generation !== before) return;
    if (!visibleScopes.includes(scopes[entry.action])) return setMessage("denied");
    updateQueue({ ...entry, generation, recordId: record.recordId });
    setMessage("restored");
  });
  form("history").elements.enrollmentId.addEventListener("input",()=>{directoryHistory=undefined;historyPage=undefined;paint();});
  form("directory").elements.groupId.addEventListener("input",event=>{
    if (queued || queueBusy) return;
    leaveGroup(event.target.value);
    page = undefined;
    paint();
  });
  form("sessionRegister").elements.groupId.addEventListener("input",event=>{
    if (queued || queueBusy) return;
    leaveGroup(event.target.value);
    resetDay();
    sessionPage = undefined;
    paint();
  });
  sessionNext.addEventListener("click",()=>{if(sessionPage?.after) void send("sessionRegister",{...sessionPage.input,after:sessionPage.after});});
  historyNext.addEventListener("click",()=>{if(historyPage?.after) void send("history",{...historyPage.input,after:historyPage.after});});
  nextPage.addEventListener("click", () => {
    if (page?.after) void send("directory", { ...page.input, after: page.after });
  });
  csv.addEventListener("click", async () => {
    if (!page || busy) return;
    const previousPage = page;
    const previousGeneration = generation;
    csv.disabled = true;
    try {
      const result = await request("directory", page.input);
      if (previousGeneration !== generation || previousPage !== page) return;
      const quote = value => '"' + (/^[=+@-]/.test(value) ? "'" : "") + value.replaceAll('"', '""') + '"';
      const rows = [[translate("reference"), translate("state")], ...result.enrollments.map(row => [row.enrollmentId, translate(row.status)])];
      const url = URL.createObjectURL(new Blob(["\uFEFF", rows.map(row => row.map(quote).join(",")).join("\r\n")], {
        type: "text/csv;charset=utf-8",
      }));
      const link = document.createElement("a");
      link.href = url;
      link.download = "Nour-registre-page.csv";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      if (previousGeneration === generation && previousPage === page) setMessage(error.message);
    } finally {
      csv.disabled = false;
    }
  });
  window.addEventListener("online", resume);
  for (const action of Object.keys(scopes)) form(action).addEventListener("submit", event => {
    event.preventDefault();
    if (busy || queueBusy || !visibleScopes.includes(scopes[action])) return;
    if (queueable(action) || action === "consentCapture") {
      if (queued) return setMessage("queued");
      const operation = event.currentTarget.elements.operationId;
      if (!operation.value) operation.value = crypto.randomUUID();
    }
    const input = action === "decision"
      ? { enrollmentId: enrollment?.enrollmentId, decision: event.submitter?.value }
      : { ...Object.fromEntries(new FormData(event.currentTarget)),
          ...(action === "duplicate" ? { enrollmentId: enrollment?.enrollmentId } : {}) };
    if(action==="schedule"&&input.lesson.trim().startsWith("RECETTE NOUR WAT-NH-V1-L")&&
      (!catalogue.has(input.lesson)||lessonPicker.value!==input.lesson))return setMessage("invalid");
    if (action === "consentVerify") {
      const localDate = new Date(input.expiresAt);
      if (!Number.isFinite(localDate.getTime())) return setMessage("invalid");
      input.expiresAt = localDate.toISOString();
    }
    if (!navigator.onLine) {
      if (!queueable(action)) return setMessage("offline");
      updateQueue({ action, input, generation });
      return setMessage("queued");
    }
    void send(action, action === "intake" && uncertainIntake ? uncertainIntake : input);
  });
  paint();
}

export { copy as nourOfficeCopy };
if (typeof document !== "undefined") start();

