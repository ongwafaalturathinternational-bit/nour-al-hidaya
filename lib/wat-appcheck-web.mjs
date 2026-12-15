import { createAppCheckProbeClient } from "./wat-appcheck-probe.mjs";

const stagingOrigin = "https://wat-connect-staging.ongwafaalturathinternational.workers.dev";
const stagingProject = "wat-connect-staging";
const sdkUrl = "https://www.gstatic.com/firebasejs/11.10.0/firebase-app-check-compat.js";

function loadSdk() {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = sdkUrl;
    script.onload = resolve;
    script.onerror = () => {
      script.remove();
      reject(new Error("SDK App Check indisponible"));
    };
    document.head.append(script);
  });
}

export function createStagingWebAppCheckProbe({
  firebase, state, origin, siteKey, isNative, debugEnabled, loadAppCheckSdk = loadSdk, fetchProbe
}) {
  const available = () => state?.ready === true && state.environment === "staging" &&
    state.projectId === stagingProject && state.app?.options?.projectId === stagingProject &&
    firebase?.app?.() === state.app &&
    origin === stagingOrigin && typeof siteKey === "string" && /^[A-Za-z0-9_-]{20,128}$/.test(siteKey) &&
    !isNative() && !debugEnabled();
  let initialization;
  const appCheckInstance = () => {
    if (state.webAppCheck) return Promise.resolve(state.webAppCheck);
    initialization ??= (async () => {
      if (typeof firebase.appCheck?.ReCaptchaEnterpriseProvider !== "function") await loadAppCheckSdk();
      if (!available()) throw new Error("App Check Web indisponible");
      const provider = new firebase.appCheck.ReCaptchaEnterpriseProvider(siteKey);
      const appCheck = firebase.appCheck();
      appCheck.activate(provider, false);
      return appCheck;
    })().catch(error => {
      initialization = undefined;
      throw error;
    });
    return initialization;
  };

  const probe = createAppCheckProbeClient({
    environment: state?.environment,
    projectId: state?.projectId,
    currentSession: () => available() ? state.auth?.currentUser : null,
    async readPlatformToken() {
      const appCheck = await appCheckInstance();
      if (!available()) return null;
      return (await appCheck.getToken()).token;
    },
    fetchProbe
  });
  return () => available() ? probe("web") : Promise.resolve({ status: "unavailable" });
}
