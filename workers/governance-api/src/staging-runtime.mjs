import edge, { empty, guard, origin } from "./staging-edge.mjs";
import { createPrivateService } from "./staging-service.mjs";
import { createStagingInstitutionalFirestore, serverTimestamp } from "./staging-firestore-rest.mjs";
import learning from "../../learning-api/src/index.js";
import { createNourStagingBridge } from "../../learning-api/src/staging-bridge.js";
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

export function createStagingRuntime({ buildInstitutional = institutionalDependencies, learningApi = learning } = {}) {
  const institutional = {
    async fetch(request, env) {
      const url = new URL(request.url);
      if (url.origin !== origin) return empty(403);
      if (!url.pathname.startsWith("/api/")) return edge.fetch(request, env);
      if (url.pathname === "/api/field/campaign") {
        if (env.WAT_ENV !== "staging" || env.FIREBASE_PROJECT_ID !== "wat-connect-staging" ||
            env.WAT_ENABLE_CAMPAIGNS !== "true" || !env.WAT_CAMPAIGNS?.fetch) return empty(404);
        if (request.method !== "POST" || url.search || request.headers.get("Origin") !== origin ||
            !request.headers.has("Authorization") || !request.headers.has("X-Firebase-AppCheck")) return empty(403);
        try {
          const headers = new Headers();
          for (const key of ["Origin","Content-Type","Authorization","X-Firebase-AppCheck"])
            headers.set(key, request.headers.get(key) ?? "");
          return await env.WAT_CAMPAIGNS.fetch(new Request(request, {headers, redirect:"error"}));
        } catch { return empty(503); }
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
  return createNourStagingBridge(institutional, learningApi);
}

export default createStagingRuntime();
