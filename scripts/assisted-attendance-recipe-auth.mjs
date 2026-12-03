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

  return {
    async createProfile(profile, emailVerified = true) {
      const uid = profile + "-" + version;
      const email = uid + "@example.invalid";
      const password = crypto.randomUUID();
      await auth.createUser({ uid, email, password, emailVerified });
      credentials.set(profile, { email, password });
      return uid;
    },
    async tokenFor(profile) {
      if (!credentials.has(profile)) return null;
      const response = await fetch("http://" + authHost +
        "/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=recipe-local", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...credentials.get(profile), returnSecureToken: true }),
        redirect: "error", signal: AbortSignal.timeout(5000)
      });
      if (!response.ok) return null;
      return (await response.json()).idToken ?? null;
    },
    async authenticate(request) {
      const token = /^Bearer ([^\s,]{1,8192})$/.exec(request.headers.get("Authorization") ?? "")?.[1];
      if (!token) return null;
      try {
        const claims = await auth.verifyIdToken(token, true);
        if (claims.aud !== authProject || claims.email_verified !== true || !claims.uid || claims.uid !== claims.sub) return null;
        return { uid: claims.uid };
      } catch {
        return null;
      }
    }
  };
}
