import { readRegistrationRequest } from "../../learning-api/src/registration-request.js";

const loopback = /^(127\.0\.0\.1|localhost|\[::1\]):\d+$/;
const routes = new Map([
  ["/api/staff/accounts/create", ["create", ["email", "displayName", "role", "scopes", "operationId"]]],
  ["/api/staff/accounts/deliver", ["deliverAction", ["uid", "purpose", "revision", "operationId"]]],
  ["/api/staff/accounts/accept", ["acceptInvitation", ["deliveryId"]]],
  ["/api/staff/accounts/change", ["change", ["uid", "operation", "revision", "role", "scopes"]]]
]);
const statusByReason = new Map([
  ["permission_denied", 403], ["invitation_unavailable", 403],
  ["invalid_account", 400], ["invalid_delivery", 400],
  ["operation_conflict", 409], ["identity_conflict", 409], ["revision_conflict", 409],
  ["delivery_active", 409], ["delivery_expired", 409], ["delivery_superseded", 409],
  ["invalid_transition", 409], ["verification_required", 409], ["invitation_acceptance_required", 409],
  ["auth_reconciliation_required", 503], ["firestore_reconciliation_required", 503],
  ["delivery_unavailable", 503], ["delivery_unconfirmed", 503], ["delivery_expiry_unavailable", 503]
]);

export function createDemoStaffProvisioningHandler({ app, verifyContext, service }) {
  const localOnly = () => app?.options?.projectId === "demo-wat-connect" &&
    ["FIRESTORE_EMULATOR_HOST", "FIREBASE_AUTH_EMULATOR_HOST"].every(name => loopback.test(process.env[name] ?? ""));
  if (!localOnly()) throw new Error("Le point d’entrée des comptes exige les deux émulateurs locaux.");

  return async request => {
    const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
    const send = (status, data) => Response.json(data, { status, headers });
    const url = new URL(request.url);
    const route = routes.get(url.pathname);
    if (!route) return send(404, { reason: "not_found" });
    if (!localOnly()) return send(503, { reason: "provisioning_unavailable" });
    if (request.method !== "POST") return new Response(null, { status: 405, headers: { ...headers, Allow: "POST" } });
    if (url.search) return send(400, { reason: "invalid_request" });
    try {
      const context = await verifyContext(request);
      if (!context?.auth?.uid || !context.app?.appId) return send(401, { reason: "authentication_required" });
      const [method, fields] = route;
      const input = await readRegistrationRequest(request, 8192);
      if (!input.ok) return send(input.status, { reason: "invalid_request" });
      if (Object.keys(input.data).some(key => !fields.includes(key))) return send(400, { reason: "invalid_request" });
      const result = await service[method](context, input.data);
      if (result.ok) {
        const { uid, status, revision, replayed, state } = result;
        return send(200, { ok: true, uid, status, revision, replayed, state });
      }
      const code = statusByReason.get(result.reason);
      return send(code ?? 503, { ok: false, reason: code ? result.reason : "provisioning_unavailable" });
    } catch {
      return send(503, { ok: false, reason: "provisioning_unavailable" });
    }
  };
}
