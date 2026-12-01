import { readRegistrationRequest as readJsonObject } from "../../learning-api/src/registration-request.js";
import { createStagingFinanceRegister } from "./register-firestore.mjs";
import { createFinanceMutationPlanner } from "./register-validation.mjs";
import { calculateFinanceAccount, recalculateFinanceControl } from "./register-balances.mjs";
import { readInstitutionalApproval } from "./institutional-records.mjs";

const project = "wat-connect-staging";
const stagingOrigin = "https://wat-connect-staging.ongwafaalturathinternational.workers.dev";
const allowedOrigins = new Set([stagingOrigin, "https://localhost"]);
const operations = {
  financeAccounts: ["create"],
  financeTransactions: ["create", "validate", "cancel"],
  financeTransfers: ["create", "validate", "cancel"],
  financeReconciliations: ["create", "validate", "cancel"],
  financeBudgets: ["create", "modify"]
};
const timezone = new Intl.DateTimeFormat("sv-SE", { timeZone: "Africa/Porto-Novo" });
const validVersion = version => version && Object.keys(version).length === 2 &&
  Number.isSafeInteger(version.seconds) && Number.isInteger(version.nanoseconds) &&
  version.nanoseconds >= 0 && version.nanoseconds < 1_000_000_000;
const validApproval = proof => proof && Object.keys(proof).length === 3 &&
  typeof proof.dossierId === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(proof.dossierId) &&
  Number.isSafeInteger(proof.revision) && proof.revision >= 0 &&
  typeof proof.evidenceDigest === "string" && /^[a-f0-9]{64}$/.test(proof.evidenceDigest);

const refusals = {
  invalid_mutation: 400, invalid_scope: 400, permission_denied: 403,
  register_conflict: 409, revision_changed: 409, register_closed: 409, unverified_control: 409,
  register_capacity: 409,
  institutional_approval_required: 403,
  register_disabled: 503
};

export function createStagingFinanceHttp({
  enabled = false, technicalOnly = false, app, getFirestore, getAuth, serverTimestamp, now = () => new Date()
} = {}) {
  // La politique de mandat institutionnelle est encore en qualification sur données fictives.
  const localEmulator = /^(127\.0\.0\.1|localhost|\[::1\]):\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST ?? "");
  const mutate = enabled === true && localEmulator && app?.options?.projectId === project
    ? createStagingFinanceRegister({
      app, getFirestore, serverTimestamp,
      authorizeInstitutionalMutation: technicalOnly === true ? undefined : async ({
        actorUid, action, collection, approval, mutationDigest, asOfDate, readDocument
      }) => (await readInstitutionalApproval({
        ...approval, action: collection + "." + action, asOfDate, readDocument,
        binding: { actorUid, mutationDigest }
      })).ok,
      prepareMutation: createFinanceMutationPlanner({ serverTimestamp, accountBalance: calculateFinanceAccount }),
      recalculateControl: recalculateFinanceControl
    })
    : null;

  return async request => {
    const { origin, pathname } = new URL(request.url);
    if (!mutate || origin !== stagingOrigin || pathname !== "/api/finance/register") {
      return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
    }
    const caller = request.headers.get("origin");
    const headers = new Headers({ "Cache-Control": "no-store", Vary: "Origin" });
    const reply = (status, reason) => Response.json(reason ? { ok: false, reason } : { ok: true }, { status, headers });
    if (caller !== null && !allowedOrigins.has(caller)) return reply(403, "origin_denied");
    if (caller) headers.set("Access-Control-Allow-Origin", caller);
    if (request.method === "OPTIONS") {
      headers.set("Access-Control-Allow-Methods", "POST");
      headers.set("Access-Control-Allow-Headers", "Authorization, Content-Type");
      return new Response(null, { status: 204, headers });
    }
    if (request.method !== "POST") return reply(405, "method_not_allowed");

    const token = /^Bearer ([A-Za-z0-9_.-]{1,8192})$/.exec(request.headers.get("authorization") ?? "")?.[1];
    if (!token) return reply(401, "auth_required");
    let identity;
    try {
      identity = await getAuth(app).verifyIdToken(token, true);
    } catch {
      return reply(401, "auth_required");
    }
    if (identity?.email_verified !== true || identity.aud !== project || identity.iss !== "https://securetoken.google.com/" + project) {
      return reply(403, "permission_denied");
    }

    const body = await readJsonObject(request, 16 * 1024);
    if (!body.ok) return reply(body.status, "invalid_request");
    const { collection, action, id, payload, expectedVersion, approval } = body.data;
    if (Object.keys(body.data).some(key => !["collection", "action", "id", "payload", "expectedVersion", "approval"].includes(key)) ||
        !Object.hasOwn(operations, collection) || !operations[collection].includes(action) ||
        !payload || typeof payload !== "object" || Array.isArray(payload) ||
        Object.values(payload).some(value => !["string", "number"].includes(typeof value)) ||
        (action === "create" ? expectedVersion !== undefined : !validVersion(expectedVersion))) {
      return reply(400, "invalid_mutation");
    }
    if (technicalOnly !== true && !validApproval(approval)) return reply(403, "institutional_approval_required");

    try {
      const creationHash = action === "create" ? await hashCreation(payload) : undefined;
      const mutationDigest = technicalOnly === true ? undefined
        : await hashInstitutionalCommand({ collection, action, id, payload, expectedVersion });
      const result = await mutate({
        actorUid: identity.uid, action, asOfDate: timezone.format(now()),
        mutations: [{ collection, id, payload, expectedVersion, creationHash, approval, mutationDigest }]
      });
      return result.ok
        ? Response.json(result, { headers })
        : reply(refusals[result.reason] ?? 409, result.reason);
    } catch {
      return reply(503, "register_unavailable");
    }
  };
}

async function hashCreation(payload) {
  const canonical = JSON.stringify(Object.entries(payload).sort(([a], [b]) => a.localeCompare(b)));
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(canonical));
  return Array.from(new Uint8Array(digest), value => value.toString(16).padStart(2, "0")).join("");
}

export async function hashInstitutionalCommand({ collection, action, id, payload, expectedVersion }) {
  const fields = Object.keys(payload).sort().map(key => [key, payload[key]]);
  const version = expectedVersion ? [expectedVersion.seconds, expectedVersion.nanoseconds] : null;
  const bytes = new TextEncoder().encode(JSON.stringify(["finance-mutation-v1", collection, action, id, fields, version]));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), value => value.toString(16).padStart(2, "0")).join("");
}
