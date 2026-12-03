const loopback = /^(127\.0\.0\.1|localhost|\[::1\]):\d+$/;
const authProject = "demo-wat-connect";

export function createAssistedAttendanceEmulatorAuth({ app, getAuth }) {
  const authHost = process.env.FIREBASE_AUTH_EMULATOR_HOST ?? "";
  if (app?.options?.projectId !== authProject || !loopback.test(authHost) ||
      !loopback.test(process.env.FIRESTORE_EMULATOR_HOST ?? "")) {
    throw new Error("Les émulateurs Auth et Firestore locaux sont requis.");
  }
  const auth = getAuth(app);
  const credentials = new Map();
  const version = crypto.randomUUID();
  async function authRequest(method, data) {
    return fetch("http://" + authHost + "/identitytoolkit.googleapis.com/v1/accounts:" + method + "?key=recipe-local", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data),
      redirect: "error", signal: AbortSignal.timeout(5000)
    });
  }
  async function verifySession(request) {
    const token = /^Bearer ([^\s,]{1,8192})$/.exec(request.headers.get("Authorization") ?? "")?.[1];
    if (!token) return null;
    try {
      const claims = await auth.verifyIdToken(token, true);
      return claims.aud === authProject && claims.uid && claims.uid === claims.sub ? claims : null;
    } catch {
      return null;
    }
  }

  return {
    async createProfile(profile, emailVerified = true) {
      const uid = profile + "-" + version;
      const email = uid + "@example.invalid";
      const password = crypto.randomUUID();
      await auth.createUser({ uid, email, password, emailVerified });
      credentials.set(profile, { email, password });
      return uid;
    },
    async prepareFixtureLogin(profile, uid) {
      if (credentials.has(profile)) return;
      const { email } = await auth.getUser(uid);
      if (!email?.endsWith("@example.invalid")) throw new Error("Adresse fictive requise.");
      const password = crypto.randomUUID();
      await auth.updateUser(uid, { password });
      await auth.revokeRefreshTokens(uid);
      credentials.set(profile, { email, password });
    },
    verifySession,
    async verifyFixtureEmail(code) {
      return (await authRequest("update", { oobCode: code })).ok;
    },
    async tokenFor(profile) {
      if (!credentials.has(profile)) return null;
      const response = await authRequest("signInWithPassword", { ...credentials.get(profile), returnSecureToken: true });
      if (!response.ok) return null;
      return (await response.json()).idToken ?? null;
    },
    async authenticate(request) {
      const claims = await verifySession(request);
      return claims?.email_verified === true ? { uid: claims.uid } : null;
    }
  };
}
