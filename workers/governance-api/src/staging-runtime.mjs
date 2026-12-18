import edge, { empty, guard, origin } from "./staging-edge.mjs";
import { createPrivateService } from "./staging-service.mjs";
import { createStagingInstitutionalFirestore, serverTimestamp } from "./staging-firestore-rest.mjs";
import learning, { privateLearningRoute } from "../../learning-api/src/index.js";
import { readServerConfig } from "../../learning-api/src/config.js";
import { readLearningAppIds, verifyLearningAppCheck } from "../../learning-api/src/app-check.js";
import { decodeJson, lookupFirebaseAuthUser, verifyFirebaseIdToken } from "../../learning-api/src/google-auth.js";

function institutionalDependencies(env) {
  const parsed = readServerConfig({
    WAT_ENV: env.WAT_ENV,
    FIREBASE_PROJECT_ID: env.FIREBASE_PROJECT_ID,
    FIREBASE_CLIENT_EMAIL: env.WAT_GOVERNANCE_FIREBASE_CLIENT_EMAIL,
    FIREBASE_PRIVATE_KEY: env.WAT_GOVERNANCE_FIREBASE_PRIVATE_KEY,
  }, { requireTurnstile: false });
  if (!parsed.ok) throw new Error("institutional_configuration_missing");
  const config = parsed.config;
  const allowedAppIds = readLearningAppIds(env.WAT_LEARNING_APPCHECK_APP_IDS);
  return {
    app: { options: { projectId: config.firebaseProjectId } },
    allowedAppIds,
    serverTimestamp,
    getFirestore: () => createStagingInstitutionalFirestore(config),
    getAuth: () => ({
      async verifyIdToken(token) {
        const identity = await verifyFirebaseIdToken(token, config.firebaseProjectId);
        if (!identity.emailVerified) return null;
        const account = await lookupFirebaseAuthUser(identity.uid, config);
        if (!account || account.disabled || !account.emailVerified ||
            identity.claims.auth_time < account.validSince) return null;
        return { ...identity.claims, uid: identity.uid };
      },
    }),
    getAppCheck: () => ({
      async verifyToken(token) {
        if (!await verifyLearningAppCheck(token, allowedAppIds)) return null;
        const appId = decodeJson(token.split(".")[1]).sub;
        return { appId, token: { sub: appId } };
      },
    }),
  };
}

// The Learning API must never inherit a governance service identity.  It requires
// its own staging-only account and its own separate consent/attendance permissions.
// No route flag, Firebase rules, or IAM permission is created by this adapter.
const project = "wat-connect-staging";

function dedicatedLearningEnv(env, flag) {
  if (env?.WAT_ENV !== "staging" || env.FIREBASE_PROJECT_ID !== project || env[flag] !== "true") return null;
  const email = String(env.WAT_LEARNING_FIREBASE_CLIENT_EMAIL ?? "").trim();
  const parsed = readServerConfig({
    WAT_ENV: env.WAT_ENV,
    FIREBASE_PROJECT_ID: env.FIREBASE_PROJECT_ID,
    FIREBASE_CLIENT_EMAIL: email,
    FIREBASE_PRIVATE_KEY: env.WAT_LEARNING_FIREBASE_PRIVATE_KEY,
  }, { requireTurnstile: false });
  if (!parsed.ok || email === String(env.WAT_GOVERNANCE_FIREBASE_CLIENT_EMAIL ?? "").trim() ||
      email === String(env.WAT_GOVERNANCE_READ_CLIENT_EMAIL ?? "").trim()) return null;
  // Explicit allowlist: governance secrets and bindings are not forwarded.
  return Object.freeze({
    WAT_ENV: "staging",
    FIREBASE_PROJECT_ID: project,
    FIREBASE_CLIENT_EMAIL: email,
    FIREBASE_PRIVATE_KEY: env.WAT_LEARNING_FIREBASE_PRIVATE_KEY,
    WAT_LEARNING_APPCHECK_APP_IDS: env.WAT_LEARNING_APPCHECK_APP_IDS,
    WAT_REGISTRATION_HMAC_HEX: env.WAT_REGISTRATION_HMAC_HEX,
    [flag]: "true",
  });
}

export function createStagingRuntime({ buildInstitutional = institutionalDependencies, learningApi = learning } = {}) {
  return {
    async fetch(request, env) {
      const url = new URL(request.url);
      if (url.origin !== origin) return empty(403);
      if (!url.pathname.startsWith("/api/")) return edge.fetch(request, env);
      const learningFlag = privateLearningRoute(url.pathname);
      if (learningFlag) {
        if (url.search && !["WAT_ENABLE_ADMISSION_REVIEW", "WAT_ENABLE_NOUR_DIRECTORY"].includes(learningFlag)) return empty(400);
        if (env?.[learningFlag] !== "true") return empty(404);
        const isolated = dedicatedLearningEnv(env, learningFlag);
        if (!isolated) return empty(503);
        try { return await learningApi.fetch(request, isolated); }
        catch { return empty(503); }
      }
      const refusal = guard(request, env);
      if (refusal) return refusal;
      if (request.method === "POST" && Number(request.headers.get("Content-Length")) > 65536) return empty(413);
      try {
        const service = createPrivateService(buildInstitutional(env));
        return edge.fetch(request, { ...env, INSTITUTIONAL: { fetch: forwarded => service.fetch(forwarded, env) } });
      } catch {
        return empty(503);
      }
    },
  };
}

export default createStagingRuntime();
