const stagingProject = "wat-connect-staging";
const firebaseAppId = /^1:\d+:(web|android):[a-f0-9]+$/;

export function createStagingStaffContextVerifier({ app, getAuth, getAppCheck, allowedAppIds }) {
  if (app?.options?.projectId !== stagingProject ||
      ["FIREBASE_AUTH_EMULATOR_HOST", "FIREBASE_APPCHECK_EMULATOR_HOST"].some(name => globalThis.process?.env?.[name])) {
    throw new Error("Le contexte attesté exige un projet staging explicite hors émulation.");
  }
  if (!Array.isArray(allowedAppIds) || !allowedAppIds.length ||
      !allowedAppIds.every(id => typeof id === "string" && firebaseAppId.test(id))) {
    throw new TypeError("La liste des applications Firebase staging autorisées est obligatoire.");
  }
  const applications = new Set(allowedAppIds);
  const auth = getAuth(app);
  const appCheck = getAppCheck(app);

  return async function verifyStaffContext(request) {
    const bearer = request.headers.get("Authorization");
    const session = /^Bearer ([^\s,]{1,8192})$/i.exec(bearer ?? "")?.[1];
    const attestation = request.headers.get("X-Firebase-AppCheck");
    if (!session || !attestation || !/^[^\s,]{1,8192}$/.test(attestation)) return null;
    try {
      const application = await appCheck.verifyToken(attestation);
      if (!applications.has(application?.appId) || application.appId !== application.token?.sub) return null;
      const claims = await auth.verifyIdToken(session, true);
      if (claims?.aud !== stagingProject || claims.iss !== "https://securetoken.google.com/" + stagingProject ||
          typeof claims.uid !== "string" || !claims.uid || claims.uid !== claims.sub ||
          claims.email_verified !== true || !Number.isSafeInteger(claims.auth_time) || claims.auth_time < 0) return null;
      return { auth: { uid: claims.uid, authTime: claims.auth_time, watAdmin: claims.watAdmin === true },
        app: { appId: application.appId } };
    } catch {
      return null;
    }
  };
}
