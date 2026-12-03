const path = "/api/staff/recipe/app-check";
const supported = new Set(["web", "android"]);
const tokenPattern = /^[^\s,]{1,8192}$/;

export function createAppCheckProbeClient({ environment, projectId, currentSession, readPlatformToken, fetchProbe = fetch }) {
  return async function probe(expectedPlatform) {
    if (environment !== "staging" || projectId !== "wat-connect-staging" || !supported.has(expectedPlatform)) {
      return { status: "unavailable" };
    }
    const session = currentSession();
    if (!session?.emailVerified) return { status: "sign-in" };
    const isCurrent = () => currentSession() === session;
    try {
      const [authToken, appToken] = await Promise.all([session.getIdToken(), readPlatformToken(expectedPlatform)]);
      if (!isCurrent()) return { status: "session-changed" };
      if (typeof authToken !== "string" || typeof appToken !== "string" ||
          !tokenPattern.test(authToken) || !tokenPattern.test(appToken)) return { status: "unavailable" };
      const response = await fetchProbe(path, {
        method: "GET", credentials: "omit", redirect: "error", cache: "no-store",
        headers: { Authorization: "Bearer " + authToken, "X-Firebase-AppCheck": appToken }
      });
      if (!isCurrent()) return { status: "session-changed" };
      if (response.status === 401) return { status: "denied" };
      if (!response.ok) return { status: "unavailable" };
      const { platform } = await response.json();
      if (!isCurrent()) return { status: "session-changed" };
      return platform === expectedPlatform ? { status: "verified", platform } : { status: "platform-mismatch" };
    } catch {
      return { status: isCurrent() ? "unavailable" : "session-changed" };
    }
  };
}
