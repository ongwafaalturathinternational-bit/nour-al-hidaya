const staging = "https://wat-connect-staging.ongwafaalturathinternational.workers.dev";
const root = "/api/learning/registrations";
const languages = ["fr", "en", "ar"];
const languageKey = "wat-v9-language";
const reference = /^[A-Za-z0-9_-]{1,112}$/;
const scopes = {
  intake: "learning.beneficiaries.create",
  review: "learning.enrollments.review",
  decision: "learning.enrollments.decide",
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
      case "intake":
        url = root + "/assisted-intake";
        body = JSON.stringify(input);
        break;
      case "review":
        if (!reference.test(id ?? "")) throw new Error("invalid");
        url = root + "/review?" + new URLSearchParams({ enrollmentId: id });
        break;
      case "decision":
        if (!reference.test(id ?? "") || !["admit", "reject"].includes(input.decision)) throw new Error("invalid");
        url = root + "/" + id + "/decision";
        body = JSON.stringify({ decision: input.decision });
        break;
      default:
        throw new Error("invalid");
    }
    const [auth, appCheck] = await Promise.all([user.getIdToken(), state.webAppCheck.getToken()]);
    if (!auth || !appCheck?.token || state.auth.currentUser !== user) throw new Error("session");
    const response = await fetcher(url, {
      method: body ? "POST" : "GET",
      headers: {
        Authorization: "Bearer " + auth,
        "X-Firebase-AppCheck": appCheck.token,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body, credentials: "omit", redirect: "error", cache: "no-store",
    });
    if (state.auth.currentUser !== user) throw new Error("session");
    if (!response.ok) {
      const code = response.status === 403 || response.status === 401 ? "denied"
        : response.status === 409 ? "conflict" : response.status === 400 ? "invalid" : "unavailable";
      throw new Error(code);
    }
    const result = await response.json();
    if (state.auth.currentUser !== user) throw new Error("session");
    if (!reference.test(result?.enrollmentId ?? "") || (action !== "intake" && result.enrollmentId !== id)) {
      throw new Error("unavailable");
    }
    return result;
  };
}

const copy = {
  back: ["WAT Connect", "WAT Connect", "WAT Connect"],
  title: ["Admissions Nour Al-Hidaya", "Nour Al-Hidaya admissions", "قبول نور الهداية"],
  intake: ["Inscription assistée", "Assisted registration", "التسجيل بمساعدة موظف"],
  name: ["Nom du bénéficiaire", "Learner name", "اسم المستفيد"],
  email: ["E-mail facultatif", "Optional email", "البريد الإلكتروني اختياري"],
  group: ["Référence du groupe", "Group reference", "مرجع المجموعة"],
  consent: ["Référence de la preuve de consentement", "Consent evidence reference", "مرجع إثبات الموافقة"],
  operation: ["Identifiant d’opération de la preuve", "Operation ID on the consent record", "معرّف العملية في سجل الموافقة"],
  submit: ["Enregistrer l’inscription", "Submit registration", "حفظ التسجيل"],
  review: ["Consulter une admission en attente", "Review a pending admission", "مراجعة طلب قبول قيد الانتظار"],
  reference: ["Référence du dossier", "Application reference", "مرجع الطلب"],
  open: ["Consulter", "Review", "مراجعة"],
  admit: ["Admettre", "Admit", "قبول"],
  reject: ["Refuser", "Reject", "رفض"],
  unavailable: ["Service indisponible pour le moment.", "Service currently unavailable.", "الخدمة غير متاحة حاليًا."],
  denied: ["Accès refusé pour ce dossier.", "Access denied for this application.", "الوصول إلى هذا الطلب مرفوض."],
  session: ["Connectez-vous au portail avec votre compte habilité.", "Sign in through WAT Connect with your authorized account.", "سجّل الدخول عبر WAT Connect بحساب مخوّل."],
  offline: ["Reconnectez-vous avant de transmettre le dossier. Vos champs restent à l’écran.", "Reconnect before submitting. Your fields stay on screen.", "أعد الاتصال قبل الإرسال. تبقى الحقول على الشاشة."],
  invalid: ["Vérifiez les références et les champs.", "Check the references and fields.", "تحقق من المراجع والحقول."],
  conflict: ["La preuve ou l’état du dossier doit être vérifié.", "The evidence or application state needs to be verified.", "يجب التحقق من الإثبات أو حالة الطلب."],
  saved: ["Inscription enregistrée", "Registration saved", "تم حفظ التسجيل"],
  confirmed: ["Décision enregistrée", "Decision recorded", "تم تسجيل القرار"],
  loading: ["Vérification en cours…", "Checking…", "جارٍ التحقق…"],
  period: ["Période", "Period", "الفترة"],
  pending: ["En attente", "Pending", "قيد الانتظار"],
  active: ["Admis", "Admitted", "مقبول"],
  rejected: ["Refusé", "Rejected", "مرفوض"],
  state: ["État", "Status", "الحالة"],
};

function start() {
  const state = window.WATFirebase;
  const form = action => document.querySelector('form[data-action="' + action + '"]');
  const intake = document.getElementById("office-intake");
  const review = document.getElementById("office-review");
  const dossier = document.getElementById("office-dossier");
  const status = document.getElementById("office-status");
  let language = "fr";
  let visibleScopes = [];
  let enrollment;
  let generation = 0;
  let busy = false;
  let message = ["unavailable"];
  const translate = key => (copy[key] ?? copy.unavailable)[languages.indexOf(language)];
  try {
    const saved = localStorage.getItem(languageKey);
    if (languages.includes(saved)) language = saved;
  } catch {}
  function paint() {
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
    document.querySelectorAll("[data-copy]").forEach(node => { node.textContent = translate(node.dataset.copy); });
    document.querySelectorAll("[data-lang]").forEach(node => {
      node.setAttribute("aria-pressed", String(node.dataset.lang === language));
    });
    status.textContent = !message[0] ? "" : message[1] ? translate(message[0]) + " · " + message[1] : translate(message[0]);
    dossier.replaceChildren();
    if (!enrollment) return;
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
    paint();
  };
  form("review").elements.enrollmentId.addEventListener("input", clearDossier);
  state.auth.onAuthStateChanged(async user => {
    const check = ++generation;
    intake.hidden = review.hidden = true;
    visibleScopes = [];
    form("intake").reset();
    form("review").reset();
    clearDossier();
    if (!user?.emailVerified) return setMessage("session");
    setMessage("loading");
    try {
      const snapshot = await state.db.collection("staffAccess").doc(user.uid).get({ source: "server" });
      if (check !== generation || state.auth.currentUser !== user) return;
      const access = snapshot.data();
      if (access?.active !== true || !Array.isArray(access.scopes) ||
          snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) return setMessage("denied");
      visibleScopes = access.scopes;
      intake.hidden = !visibleScopes.includes(scopes.intake);
      review.hidden = !visibleScopes.includes(scopes.review);
      if (intake.hidden && review.hidden) return setMessage("denied");
      message = [];
      status.textContent = "";
    } catch {
      if (check === generation) setMessage("unavailable");
    }
  });

  for (const action of Object.keys(scopes)) form(action).addEventListener("submit", async event => {
    event.preventDefault();
    if (busy || !visibleScopes.includes(scopes[action])) return;
    if (!navigator.onLine) return setMessage("offline");
    const input = action === "decision"
      ? { enrollmentId: enrollment?.enrollmentId, decision: event.submitter?.value }
      : Object.fromEntries(new FormData(event.currentTarget));
    if (action === "review") clearDossier();
    const startGeneration = generation;
    busy = true;
    const controls = Array.from(document.querySelectorAll("form input,form button"));
    controls.forEach(control => { control.disabled = true; });
    setMessage("loading");
    try {
      const result = await request(action, input);
      if (startGeneration !== generation) return;
      if (action === "intake") {
        form("intake").reset();
        clearDossier();
        if (!review.hidden) form("review").elements.enrollmentId.value = result.enrollmentId;
        setMessage("saved", result.enrollmentId);
      } else if (action === "review") {
        enrollment = result;
        form("decision").hidden = !visibleScopes.includes(scopes.decision);
        message = [];
        paint();
      } else {
        enrollment = { ...enrollment, status: result.status };
        form("decision").hidden = true;
        setMessage("confirmed", translate(result.status));
      }
    } catch (error) {
      if (startGeneration === generation) setMessage(error.message);
    } finally {
      busy = false;
      controls.forEach(control => { control.disabled = false; });
    }
  });
  paint();
}

if (typeof document !== "undefined") start();
