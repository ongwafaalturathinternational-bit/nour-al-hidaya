const route = "/api/institutional/workspace";

export function bindInstitutionalSession({ auth, fetchWorkspace = globalThis.fetch, showWorkspace, showStatus }) {
  let generation = 0;
  let controller;

  async function refresh(user = auth.currentUser) {
    const current = ++generation;
    controller?.abort();
    const pending = new AbortController();
    controller = pending;
    showWorkspace(null);
    const isCurrent = () => current === generation && auth.currentUser?.uid === user?.uid;
    if (!user?.emailVerified || !isCurrent()) {
      showStatus("signIn");
      return;
    }
    showStatus("loading");
    try {
      const token = await user.getIdToken();
      if (!isCurrent()) return;
      const headers = { Authorization: "Bearer " + token };
      if (globalThis.WAT_ENABLE_INSTITUTIONAL_READ === true) {
        const probe = await globalThis.WATFirebase.probeWebAppCheck();
        if (!isCurrent() || probe.status !== "verified") throw Error("attestation");
        const proof = await globalThis.firebase.appCheck().getToken();
        if (!isCurrent() || !proof.token) throw Error("attestation");
        headers["X-Firebase-AppCheck"] = proof.token;
      }
      const response = await fetchWorkspace(route, {
        method: "GET", headers,
        credentials: "omit", cache: "no-store", redirect: "error", signal: pending.signal
      });
      if (!isCurrent()) return;
      if (response.status === 401 || response.status === 403) {
        showStatus(response.status === 401 ? "signIn" : "denied");
        return;
      }
      if (!response.ok) throw new Error("workspace_unavailable");
      const workspace = await response.json();
      if (!isCurrent()) return;
      showWorkspace(workspace);
      showStatus("ready");
    } catch {
      if (isCurrent()) showStatus("unavailable");
    }
  }

  const stop = auth.onAuthStateChanged(user => refresh(user));
  return {
    refresh: () => refresh(),
    close() {
      ++generation;
      controller?.abort();
      stop();
      showWorkspace(null);
    }
  };
}
