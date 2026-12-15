import { readServerConfig } from "./config.js";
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
const ROUTES = new Map([
  ["/api/learning/registrations/public", "POST"],
  ["/api/learning/registrations/agent", "POST"],
  [reviewPath, "GET"],
  ["/api/learning/registrations/:id/decision", "POST"],
  ["/api/learning/registrations/:id/duplicate-review", "POST"],
]);

const NOT_CONFIGURED = {
  error: "service_not_configured",
  message: "Les inscriptions en ligne ne sont pas encore disponibles.",
};

const assistedRecipePath = "/api/learning/registrations/assisted-intake";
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

export function createLearningWorker({ agentRegistration, assistedIntakeRecipe, admissionReviewRecipe } = {}) {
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
        if (!assistedEnabled || !isLocalRecipe(url)) {
          return json({ error: "not_found" }, 404);
        }
        const origin = request.headers.get("origin");
        if (origin !== null && origin !== url.origin) return json({ error: "permission_denied" }, 403);
        if (method !== "POST") return json({ error: "method_not_allowed" }, 405, { allow: "POST" });
        if (url.search) return json({ error: "registration_input_invalid" }, 400);
        return serveRegistration(request, assistedIntakeRecipe, submitAssistedIntake);
      }

      const routeMethod = ROUTES.get(url.pathname);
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

        if (agentEnabled && url.pathname === "/api/learning/registrations/agent") {
          return serveRegistration(request, agentRegistration, submitAgentRegistration);
        }
        if (reviewEnabled && url.pathname === reviewPath && isLocalRecipe(url)) {
          return serveReview(request, url, admissionReviewRecipe);
        }
        return json(NOT_CONFIGURED, 503);
      }

      return json({ error: "not_found" }, 404);
    },
  };
}

const disabledWorker = createLearningWorker();

export default {
  async fetch(request, env) {
    if (env?.WAT_ENABLE_AGENT_REGISTRATION !== "true") return disabledWorker.fetch(request);

    const config = readServerConfig(env);
    const secret = env.WAT_REGISTRATION_HMAC_HEX;
    if (!config.ok || typeof secret !== "string" || !/^[a-f0-9]{64}$/i.test(secret)) {
      return disabledWorker.fetch(request);
    }
    const registrationKey = await crypto.subtle.importKey(
      "raw",
      Uint8Array.from(secret.match(/../g), byte => parseInt(byte, 16)),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"],
    );
    return createLearningWorker({
      agentRegistration: {
        enabled: true,
        config: config.config,
        options: { registrationKey, firestore: createFirestoreRestClient(config.config) },
      },
    }).fetch(request);
  },
};
