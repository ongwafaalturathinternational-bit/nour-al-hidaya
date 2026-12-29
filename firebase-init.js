/* Configuration publique de l'application Firebase WAT Connect.
 * Ne jamais placer ici de clé privée ou de compte de service.
 */
(function () {
  "use strict";

  function installNetworkNotice() {
    if (!document.body || document.getElementById("wat-network-notice")) return;
    const notice = document.createElement("div");
    notice.id = "wat-network-notice";
    notice.setAttribute("role", "status");
    notice.setAttribute("aria-live", "polite");
    notice.style.cssText = "display:none;padding:9px 14px;background:#fff3cd;color:#664d03;border-bottom:1px solid #ead28a;font:14px/1.4 system-ui,sans-serif;text-align:center";
    document.body.prepend(notice);
    const refresh = () => {
      const offline = !navigator.onLine;
      const persistenceUnavailable = window.WATFirebase?.persistenceStatus === "unavailable";
      notice.style.display = offline || persistenceUnavailable ? "block" : "none";
      const persistenceEnabled = window.WATFirebase?.persistenceEnabled === true;
      if(offline && window.WATFirebase?.environment==="staging" && /^\/nour-al-hidaya(?:\.html)?$/.test(window.location.pathname)){
        const status=window.WATFirebase.persistenceStatus;
        notice.textContent=status==="initializing"?"Hors connexion · Ouverture du stockage local…":
          status==="disabled"?"Hors connexion · Profil hors ligne non activé dans ce navigateur.":
          status==="unavailable"?"Hors connexion · Stockage local inaccessible. Conservez les données de ce navigateur.":
          "Hors connexion · Stockage local ouvert. Les envois attendent le retour du réseau.";
        return;
      }
      // Admissions uses its own pedagogical queue.
      // Do not promise availability of a form, durable storage or new reads.
      if (offline && window.WATFirebase?.ready === true &&
          window.WATFirebase.environment === "staging" &&
          /^\/nour-admissions(?:\.html)?$/.test(window.location.pathname)) {
        const messages = {
          fr: "Hors connexion — Nour Al-Hidaya : les listes déjà chargées peuvent rester visibles dans cette fenêtre. Les formulaires pédagogiques déjà accessibles permettent une saisie en attente. Si l’option « Saisie chiffrée sur cet appareil » est disponible, utilisez-la pour conserver la saisie. Rétablissez Internet et gardez cette fenêtre ouverte jusqu’à confirmation de l’enregistrement. Les nouvelles consultations nécessitent Internet.",
          en: "Offline — Nour Al-Hidaya: previously loaded lists may remain visible in this window. Already accessible teaching forms allow pending entries. If available, use “Encrypted entry on this device” to save the entry. Restore your connection and keep this window open until saving is confirmed. New lookups require Internet.",
          ar: "غير متصل — نور الهداية: قد تبقى القوائم المحمّلة سابقًا ظاهرة في هذه النافذة. تتيح النماذج التعليمية المتاحة مسبقًا إدخال بيانات قيد الانتظار. إذا كان خيار «إدخال مشفر على هذا الجهاز» متاحًا، فاستخدمه لحفظ الإدخال. أعد الاتصال بالإنترنت وأبقِ هذه النافذة مفتوحة حتى تأكيد الحفظ. يتطلب الاطلاع على بيانات جديدة الاتصال بالإنترنت."
        };
        const lang = document.documentElement.lang?.split("-")[0];
        notice.textContent = messages[lang] || messages.fr;
        return;
      }
      notice.textContent = offline
        ? (persistenceEnabled
          ? "Mode hors connexion : les données déjà consultées restent disponibles. Les modifications sont mises en attente et seront synchronisées au retour du réseau. La première connexion nécessite Internet."
          : "Connexion Internet indisponible. Le cache hors connexion n'est pas disponible sur ce navigateur. Aucune modification ne sera synchronisée sans réseau.")
        : (window.WATFirebase?.persistenceStatus === "unavailable"
          ? "Mode hors connexion indisponible sur cet appareil. Les fonctions en ligne restent accessibles."
          : "");
    };
    window.addEventListener("online", refresh);
    window.addEventListener("offline", refresh);
    refresh();
    window.WATRefreshNetworkNotice = refresh;
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", installNetworkNotice, { once: true });
  } else {
    installNetworkNotice();
  }
  try {
    if (!window.firebase || !window.firebase.auth) {
      window.WATFirebase = { ready: false, reason: "sdk-unavailable" };
      return;
    }
    // Le staging n'est sélectionné que sur son domaine dédié.
    // Toute autre origine, y compris l'application Android, reste en production.
    const hostname = window.location.hostname;
    const isStagingHost = hostname === "wat-connect-staging.ongwafaalturathinternational.workers.dev"
      || hostname.endsWith("-nour-al-hidaya.ongwafaalturathinternational.workers.dev");
    // Les APK de test peuvent recevoir un environnement staging au moment du build.
    // Aucun paramètre d'URL ne permet de basculer un site de production.
    const requestedEnvironment = window.WAT_FIREBASE_ENV;
    const environment = isStagingHost || requestedEnvironment === "staging" ? "staging" : "production";
    const configs = {
      production: {
        apiKey: "AIzaSyAe_jeqGoLp4wXmKZEfF2uDrAb_qnWNi8I",
        authDomain: "wat-connect.firebaseapp.com",
        projectId: "wat-connect",
        storageBucket: "wat-connect.firebasestorage.app",
        messagingSenderId: "595497756883",
        appId: "1:595497756883:web:c95c93a3365a98aa44cc26"
      },
      staging: {
        apiKey: "AIzaSyB1rJ45mhUjjlgVNYo_yy6M1zCm-gc5Rgs",
        authDomain: "wat-connect-staging.firebaseapp.com",
        projectId: "wat-connect-staging",
        storageBucket: "wat-connect-staging.firebasestorage.app",
        messagingSenderId: "180737630773",
        appId: "1:180737630773:web:e5c94e044c3a6a7ce9477c"
      }
    };
    const firebaseConfig = configs[environment];
    const existingApp = window.firebase.apps.length ? window.firebase.app() : null;
    if (existingApp && Object.keys(firebaseConfig).some(key => existingApp.options?.[key] !== firebaseConfig[key])) {
      throw new Error("La configuration Firebase active ne correspond pas à l’environnement attendu.");
    }
    const app = existingApp || window.firebase.initializeApp(firebaseConfig);
    let webAppCheck;
    if (environment === "staging" && window.location.origin === "https://wat-connect-staging.ongwafaalturathinternational.workers.dev" &&
        !window.Capacitor?.isNativePlatform?.() &&
        (window.FIREBASE_APPCHECK_DEBUG_TOKEN === undefined || window.FIREBASE_APPCHECK_DEBUG_TOKEN === false) &&
        typeof window.WAT_APPCHECK_WEB_SITE_KEY === "string" && /^[A-Za-z0-9_-]{20,128}$/.test(window.WAT_APPCHECK_WEB_SITE_KEY) &&
        typeof window.firebase.appCheck?.ReCaptchaEnterpriseProvider === "function") {
      try {
        const provider = new window.firebase.appCheck.ReCaptchaEnterpriseProvider(window.WAT_APPCHECK_WEB_SITE_KEY);
        const instance = window.firebase.appCheck(app);
        instance.activate(provider, true);
        webAppCheck = instance;
      } catch {
        console.warn("Attestation App Check Web indisponible.");
      }
    }
    const db = window.firebase.firestore();
    const offlinePages = new Set(["", "index.html", "administration.html", "programmes.html", "activites.html", "projets.html", "club-khuddam.html"]);
    const routeName = window.location.pathname.split("/").pop();
    const pageName = offlinePages.has(routeName + ".html") ? routeName + ".html" : routeName;
    let trustedNour = false;
    if (environment === "staging" && ["nour-al-hidaya", "nour-al-hidaya.html"].includes(routeName)) {
      try { trustedNour = window.localStorage.getItem("wat.nour.trusted.v1") === "yes"; } catch {}
    }
    const offlineCacheRequested = offlinePages.has(pageName) || trustedNour;
    let persistenceEnabled = false;
    let persistenceStatus = offlineCacheRequested ? "initializing" : "disabled";
    const persistenceReady = offlineCacheRequested
      ? db.enablePersistence({ synchronizeTabs: true })
          .then(() => { persistenceEnabled = true; persistenceStatus = "enabled"; return true; })
          .catch(error => {
            persistenceStatus = "unavailable";
            console.warn("Cache hors connexion indisponible :", error.code || error.message);
            return false;
          })
      : Promise.resolve(false);
    let signOutInFlight;
    let firestoreTerminated = false;
    let cachePurged = false;
    // A stalled network or IndexedDB initialisation must not leave the
    // logout command indefinitely pending. The timeout never purges data.
    function awaitSignOutStep(promise, code, message) {
      let timer;
      const deadline = new Promise((_, reject) => {
        timer = setTimeout(() => { const error = new Error(message); error.code = code; reject(error); }, 12000);
      });
      return Promise.race([promise, deadline]).finally(() => clearTimeout(timer));
    }
    // Report a bounded, non-personal diagnostic rather than raw SDK messages
    // (which may contain details about accounts or resources).
    function signOutFailure(code, cause) {
      const messages = {
        "wat/logout-sync-rejected": "La synchronisation a été refusée. Réessayez en ligne.",
        "wat/logout-terminate": "Impossible de fermer le cache local. Fermez les autres onglets et réessayez.",
        "wat/logout-purge": "Le cache local n’a pas pu être sécurisé. Réessayez sans effacer les données.",
        "wat/logout-auth": "La fermeture de session n’a pas abouti. Réessayez."
      };
      const error = new Error(messages[code] || "Déconnexion sécurisée non terminée.");
      error.code = code;
      const diagnostic = typeof cause?.code === "string" ? cause.code : cause?.name;
      if (typeof diagnostic === "string" && /^[A-Za-z0-9][A-Za-z0-9_/-]{0,63}$/.test(diagnostic))
        error.diagnosticCode = diagnostic;
      return error;
    }
    async function performSignOut() {
      await awaitSignOutStep(persistenceReady, "wat/logout-initializing",
        "Le cache est encore en cours d’initialisation. Fermez les autres onglets WAT Connect, puis réessayez.");
      if (offlineCacheRequested && !firestoreTerminated) {
        if (!navigator.onLine) throw new Error("Reconnectez-vous pour synchroniser les modifications en attente et effacer les données locales avant la déconnexion.");
        try {
          await awaitSignOutStep(db.waitForPendingWrites(), "wat/logout-pending-writes",
            "La synchronisation n’est pas confirmée. Vérifiez Internet et réessayez. Aucune donnée n’a été effacée.");
        } catch (error) {
          if (error?.code === "wat/logout-pending-writes") throw error;
          throw signOutFailure("wat/logout-sync-rejected", error);
        }
      }
      if (persistenceEnabled && !cachePurged) {
        if (!firestoreTerminated) {
          try {
            await db.terminate();
            firestoreTerminated = true;
          } catch (error) {
            throw signOutFailure("wat/logout-terminate", error);
          }
        }
        try {
          await db.clearPersistence();
          cachePurged = true;
        } catch (error) {
          // Both the bare and namespaced SDK codes indicate a precondition.
          // Never bypass purge when another tab or IndexedDB still holds it.
          if (!["failed-precondition", "firestore/failed-precondition"].includes(error?.code))
            throw signOutFailure("wat/logout-purge", error);
          const blocked = new Error("Un autre onglet WAT Connect utilise encore le cache. Fermez les autres onglets et fenêtres WAT Connect, puis réessayez ici.");
          blocked.code = "wat/logout-other-tab";
          blocked.diagnosticCode = error.code;
          throw blocked;
        }
      }
      try {
        await window.firebase.auth().signOut();
      } catch (error) {
        throw signOutFailure("wat/logout-auth", error);
      }
      window.location.assign("index.html");
    }

    window.WATFirebase = {
      ready: true,
      app: app,
      auth: window.firebase.auth(),
      db: db,
      projectId: firebaseConfig.projectId,
      environment: environment,
      revision: window.WAT_STAGING_REVISION,
      persistenceReady: persistenceReady,
      trustedNour,
      webAppCheck,
      get persistenceEnabled() { return persistenceEnabled; },
      get persistenceStatus() { return persistenceStatus; },
      signOutSafely() {
        signOutInFlight ??= performSignOut().catch(error => {
          signOutInFlight = undefined;
          throw error;
        });
        return signOutInFlight;
      }
    };
    if (environment === "staging" && hostname === "wat-connect-staging.ongwafaalturathinternational.workers.dev" &&
        typeof window.WAT_APPCHECK_WEB_SITE_KEY === "string") {
      const state = window.WATFirebase;
      let webProbe;
      state.probeWebAppCheck = async () => {
        try {
          if (!webProbe) {
            const { createStagingWebAppCheckProbe } = await import("./lib/wat-appcheck-web.mjs");
            webProbe ??= createStagingWebAppCheckProbe({
              firebase: window.firebase, state, origin: window.location.origin,
              siteKey: window.WAT_APPCHECK_WEB_SITE_KEY,
              isNative: () => window.Capacitor?.isNativePlatform?.() === true,
              debugEnabled: () => window.FIREBASE_APPCHECK_DEBUG_TOKEN !== undefined &&
                window.FIREBASE_APPCHECK_DEBUG_TOKEN !== false
            });
          }
          return await webProbe();
        } catch {
          return { status: "unavailable" };
        }
      };
    }
    persistenceReady.then(() => window.WATRefreshNetworkNotice?.());
  } catch (error) {
    console.error("Initialisation Firebase impossible :", error);
    window.WATFirebase = { ready: false, reason: "initialization-error" };
  }
})();


