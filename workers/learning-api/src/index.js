import { readServerConfig } from "./config.js";
import { readLearningAppIds, verifyLearningAppCheck } from "./app-check.js";
import { decideLearningAdmission, reviewDuplicateAdmission } from "./admission-service.js";
import { createIntakeConsentReader } from "./intake-consent.js";
import { captureLearningConsent, verifyLearningConsent } from "./consent-workflow.js";
import { scheduleLearningSession, recordLearningAttendance, listLearningAttendance, listLearningSessions } from "./teaching-service.js";
import { listLearningGroupEnrollments } from "./enrollment-directory.js";
import { authorizeLearningEnrollmentReview } from "./learning-authorization.js";
import { createFirestoreRestClient } from "./firestore-rest.js";
import { readRegistrationRequest } from "./registration-request.js";
import { submitAgentRegistration, submitAssistedIntake } from "./registration-service.js";

const json = (body, status = 200, extraHeaders = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      ...extraHeaders,
    },
  });

const reviewPath = "/api/learning/registrations/review";
const agentPath = "/api/learning/registrations/agent";
const decisionPattern = /^\/api\/learning\/registrations\/([A-Za-z0-9_-]{1,112})\/decision$/;
const duplicatePattern = /^\/api\/learning\/registrations\/([A-Za-z0-9_-]{1,112})\/duplicate-review$/;
const sessionsPath = "/api/learning/sessions";
const consentCapturePath = "/api/learning/consents/capture";
const consentVerifyPath = "/api/learning/consents/verify";
const attendancePattern = /^\/api\/learning\/sessions\/([A-Za-z0-9_-]{1,128})\/attendance$/;
export const historyPattern = /^\/api\/learning\/enrollments\/([A-Za-z0-9_-]{1,128})\/attendance$/;
export const sessionRegisterPattern = /^\/api\/learning\/groups\/([A-Za-z0-9_-]{1,128})\/sessions$/;
const directoryPattern = /^\/api\/learning\/groups\/([A-Za-z0-9_-]{1,128})\/enrollments$/;
const ROUTES = new Map([
  ["/api/learning/registrations/public", "POST"],
  [agentPath, "POST"],
  [reviewPath, "GET"],
  ["/api/learning/registrations/:id/decision", "POST"],
  ["/api/learning/registrations/:id/duplicate-review", "POST"],
]);

const NOT_CONFIGURED = {
  error: "service_not_configured",
  message: "Les inscriptions en ligne ne sont pas encore disponibles.",
};

const assistedRecipePath = "/api/learning/registrations/assisted-intake";
const remoteFlags = new Map([
  [agentPath, "WAT_ENABLE_AGENT_REGISTRATION"],
  [assistedRecipePath, "WAT_ENABLE_ASSISTED_INTAKE"],
  [reviewPath, "WAT_ENABLE_ADMISSION_REVIEW"],
  [sessionsPath, "WAT_ENABLE_LEARNING_SESSIONS"],
  [consentCapturePath, "WAT_ENABLE_NOUR_CONSENT_CAPTURE"],
  [consentVerifyPath, "WAT_ENABLE_NOUR_CONSENT_VERIFY"],
]);
export function privateLearningRoute(pathname) {
  return remoteFlags.get(pathname) ?? (decisionPattern.test(pathname) ? "WAT_ENABLE_ADMISSION_DECISION"
    : duplicatePattern.test(pathname) ? "WAT_ENABLE_ADMISSION_DUPLICATES"
    : (attendancePattern.test(pathname) || historyPattern.test(pathname)) ? "WAT_ENABLE_LEARNING_ATTENDANCE"
    : sessionRegisterPattern.test(pathname) ? "WAT_ENABLE_LEARNING_SESSIONS"
    : directoryPattern.test(pathname) ? "WAT_ENABLE_NOUR_DIRECTORY" : null);
}
const loopback = new Set(["127.0.0.1", "localhost", "[::1]"]);

function registrationEnabled(registration) {
  return registration?.enabled === true && registration.config?.environment === "staging" &&
    registration.config.firebaseProjectId === "wat-connect-staging" &&
    typeof registration.options?.firestore?.runRegistrationTransaction === "function" &&
    Boolean(registration.options.registrationKey);
}

async function serveRegistration(request, registration, submit) {
  const decoded = await readRegistrationRequest(request);
  if (!decoded.ok) return json({ error: decoded.error }, decoded.status);
  const result = await submit(request, registration.config, decoded.data, registration.options);
  return result.ok
    ? json({ enrollmentId: result.enrollmentId, status: result.status })
    : json({ error: result.error }, result.status);
}

function isLocalRecipe(url) {
  return url.protocol === "http:" && Boolean(url.port) && loopback.has(url.hostname);
}

async function serveReview(request, url, review) {
  const origin = request.headers.get("origin");
  if (origin !== null && origin !== url.origin) return json({ error: "permission_denied" }, 403);
  const enrollmentId = url.searchParams.get("enrollmentId");
  if (url.searchParams.size !== 1 || !/^[A-Za-z0-9_-]{1,128}$/.test(enrollmentId ?? "")) {
    return json({ error: "enrollment_reference_invalid" }, 400);
  }
  const result = await authorizeLearningEnrollmentReview(request, review.config, enrollmentId, review.options);
  if (!result.ok) return json({ error: result.error }, result.status);

  const { programId, structureId, siteId, groupId, periodId, status } = result.resource;
  return json({ enrollmentId, programId, structureId, siteId, groupId, periodId, status });
}

export function createLearningWorker({
  agentRegistration, assistedIntakeRecipe, admissionReviewRecipe, remoteIntake, remoteAdmission,
} = {}) {
  const agentEnabled = registrationEnabled(agentRegistration);
  const assistedEnabled = registrationEnabled(assistedIntakeRecipe) &&
    assistedIntakeRecipe.options.assistedIntakeEnabled === true &&
    typeof assistedIntakeRecipe.options.resolveIntakeConsent === "function";
  const reviewEnabled = admissionReviewRecipe?.enabled === true &&
    admissionReviewRecipe.config?.environment === "staging" &&
    admissionReviewRecipe.config.firebaseProjectId === "wat-connect-staging" &&
    typeof admissionReviewRecipe.options?.firestore?.getDocument === "function";
  return {
    async fetch(request) {
      const url = new URL(request.url);
      const method = request.method.toUpperCase();

      if (url.pathname === "/health") {
        if (method !== "GET") {
          return json({ error: "method_not_allowed" }, 405, { allow: "GET" });
        }

        return json({
          service: "wat-learning-api",
          status: agentEnabled ? "agent-ready" : "not-configured",
          acceptsRegistrations: false,
          ...(agentEnabled ? { acceptsAgentRegistrations: true } : {}),
        });
      }

      if (url.pathname === assistedRecipePath) {
        const intake = isLocalRecipe(url) && assistedEnabled ? assistedIntakeRecipe : remoteIntake;
        if (!intake) {
          return json({ error: "not_found" }, 404);
        }
        const origin = request.headers.get("origin");
        if (origin !== null && origin !== url.origin) return json({ error: "permission_denied" }, 403);
        if (method !== "POST") return json({ error: "method_not_allowed" }, 405, { allow: "POST" });
        if (url.search) return json({ error: "registration_input_invalid" }, 400);
        return serveRegistration(request, intake, submitAssistedIntake);
      }

      const routeMethod = ROUTES.get(url.pathname);
      const decisionRoute = decisionPattern.exec(url.pathname);
      const duplicateRoute = duplicatePattern.exec(url.pathname);
      const isParameterizedRoute =
        /^\/api\/learning\/registrations\/[^/]+\/(decision|duplicate-review)$/.test(url.pathname);
      const allowedMethod = routeMethod ?? (isParameterizedRoute ? "POST" : null);

      if (allowedMethod) {
        if (method !== allowedMethod) {
          return json(
            { error: "method_not_allowed" },
            405,
            { allow: allowedMethod },
          );
        }

        if (agentEnabled && url.pathname === agentPath) {
          if (agentRegistration.verifyAppCheck &&
            !await agentRegistration.verifyAppCheck(request.headers.get("x-firebase-appcheck"))) {
            return json({ error: "app_check_required" }, 401);
          }
          return serveRegistration(request, agentRegistration, submitAgentRegistration);
        }
        const admission = reviewEnabled && isLocalRecipe(url) ? admissionReviewRecipe : remoteAdmission;
        if (admission && url.pathname === reviewPath) {
          return serveReview(request, url, admission);
        }
        if ((admission?.decisionsEnabled === true && decisionRoute) ||
            (admission?.duplicatesEnabled === true && duplicateRoute)) {
          const origin = request.headers.get("origin");
          if (origin !== null && origin !== url.origin) return json({ error: "permission_denied" }, 403);
          if (url.search) return json({ error: "admission_input_invalid" }, 400);
          const decoded = await readRegistrationRequest(request, 1024);
          if (!decoded.ok) return json({ error: decoded.error }, decoded.status);
          const apply = duplicateRoute ? reviewDuplicateAdmission : decideLearningAdmission;
          const result = await apply(
            request, admission.config, (duplicateRoute ?? decisionRoute)[1], decoded.data, admission.options,
          );
          return result.ok
            ? json({ enrollmentId: result.enrollmentId, status: result.status, replayed: result.replayed })
            : json({ error: result.error }, result.status);
        }
        return json(NOT_CONFIGURED, 503);
      }

      return json({ error: "not_found" }, 404);
    },
  };
}

const disabledWorker = createLearningWorker();
const stagingOrigin = "https://wat-connect-staging.ongwafaalturathinternational.workers.dev";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const flag = privateLearningRoute(url.pathname);
    if (!flag || env?.[flag] !== "true") return disabledWorker.fetch(request);
    const origin = request.headers.get("origin");
    if (url.origin !== stagingOrigin || (origin !== null && origin !== stagingOrigin)) {
      return disabledWorker.fetch(request);
    }
    const directory = directoryPattern.exec(url.pathname);
    const history = historyPattern.exec(url.pathname);
    const sessionRegister = sessionRegisterPattern.exec(url.pathname);
    const method = url.pathname === reviewPath || directory || history || sessionRegister ? "GET" : "POST";
    if (request.method !== method) return json({ error: "method_not_allowed" }, 405, { allow: method });
    if (method === "POST" && url.search) return json({ error: "registration_input_invalid" }, 400);

    const config = readServerConfig(env, { requireTurnstile: false });
    const secret = env.WAT_REGISTRATION_HMAC_HEX;
    const appIds = readLearningAppIds(env.WAT_LEARNING_APPCHECK_APP_IDS);
    const createsRegistration = url.pathname === agentPath || url.pathname === assistedRecipePath;
    const attendance = attendancePattern.exec(url.pathname);
    const teaching = url.pathname === sessionsPath || attendance;
    const consentOperation = url.pathname === consentCapturePath ? captureLearningConsent
      : url.pathname === consentVerifyPath ? verifyLearningConsent : null;
    const needsKey = createsRegistration || teaching || consentOperation;
    if (!config.ok || !appIds.length ||
        (needsKey && (typeof secret !== "string" || !/^[a-f0-9]{64}$/i.test(secret)))) {
      return disabledWorker.fetch(request);
    }
    const token = request.headers.get("x-firebase-appcheck");
    if (!token) return json({ error: "app_check_required" }, 401);
    if (!/^Bearer [A-Za-z0-9._~-]{20,8192}$/.test(request.headers.get("authorization") ?? "")) {
      return json({ error: "authentication_required" }, 401);
    }
    if (!await verifyLearningAppCheck(token, appIds)) return json({ error: "app_check_required" }, 401);
    const registrationKey = needsKey ? await crypto.subtle.importKey(
      "raw",
      Uint8Array.from(secret.match(/../g), byte => parseInt(byte, 16)),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"],
    ) : undefined;
    const firestore = createFirestoreRestClient(config.config);
    const options = { registrationKey, firestore, recipeWrite: env.WAT_NOUR_RECIPE_WRITE === "true" };
    if (consentOperation) {
      const decoded = await readRegistrationRequest(request, 2048);
      if (!decoded.ok) return json({ error: decoded.error }, decoded.status);
      const result = await consentOperation(request, config.config, decoded.data, options);
      return result.ok ? json(result) : json({ error: result.error }, result.status);
    }
    if (directory) {
      const result = await listLearningGroupEnrollments(request, config.config, directory[1], options);
      return result.ok ? json({ enrollments: result.enrollments, after: result.after }) : json({ error: result.error }, result.status);
    }
    if (sessionRegister) {
      const result = await listLearningSessions(request, config.config, sessionRegister[1], options);
      return result.ok ? json({records:result.records,after:result.after,attendanceLearners:result.attendanceLearners}) : json({error:result.error},result.status);
    }
    if (history) {
      const result = await listLearningAttendance(request, config.config, history[1], options);
      return result.ok ? json({records:result.records,after:result.after}) : json({error:result.error},result.status);
    }
    if (teaching) {
      const decoded = await readRegistrationRequest(request, 2048);
      if (!decoded.ok) return json({ error: decoded.error }, decoded.status);
      const result = attendance
        ? await recordLearningAttendance(request, config.config, attendance[1], decoded.data, options)
        : await scheduleLearningSession(request, config.config, decoded.data, options);
      return result.ok ? json({ id: result.id, replayed: result.replayed }) : json({ error: result.error }, result.status);
    }
    return createLearningWorker({
      agentRegistration: url.pathname === agentPath ? { enabled: true, config: config.config, options } : undefined,
      remoteIntake: url.pathname === assistedRecipePath ? {
        config: config.config,
        options: { ...options, assistedIntakeEnabled: true, resolveIntakeConsent: createIntakeConsentReader(registrationKey) },
      } : undefined,
      remoteAdmission: createsRegistration ? undefined : {
        config: config.config, options, decisionsEnabled: flag === "WAT_ENABLE_ADMISSION_DECISION",
        duplicatesEnabled: flag === "WAT_ENABLE_ADMISSION_DUPLICATES",
      },
    }).fetch(request);
  },
};

