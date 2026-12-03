import { readRegistrationRequest } from "../../learning-api/src/registration-request.js";

export const reconciliationRecipePath = "/api/field/finance-reconciliation";
const loopback = /^(127\.0\.0\.1|localhost|\[::1\]):\d+$/;
const statusByReason = new Map([
  ["permission_denied", 403], ["invalid_reconciliation", 400], ["reconciliation_mismatch", 409],
  ["finance_revision_changed", 409], ["movement_unavailable", 409], ["reconciliation_unavailable", 503]
]);

export function createReconciliationRecipeHandler({ app, authenticate, reconcile }) {
  const local = () => app?.options?.projectId === "wat-connect-staging" &&
    ["FIRESTORE_EMULATOR_HOST", "FIREBASE_AUTH_EMULATOR_HOST"].every(name => loopback.test(process.env[name] ?? ""));
  if (!local()) throw new Error("Rapprochement réservé aux émulateurs de recette.");

  return async request => {
    const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
    const send = (status, data) => Response.json(data, { status, headers });
    const url = new URL(request.url);
    if (url.pathname !== reconciliationRecipePath) return send(404, { reason: "not_found" });
    if (!local()) return send(503, { reason: "reconciliation_unavailable" });
    if (request.method !== "POST") return new Response(null, { status: 405, headers: { ...headers, Allow: "POST" } });
    if (url.search) return send(400, { reason: "invalid_reconciliation" });
    try {
      const principal = await authenticate(request);
      if (!principal?.uid) return send(401, { reason: "authentication_required" });
      const body = await readRegistrationRequest(request, 2048);
      if (!body.ok) return send(body.status, { reason: "invalid_reconciliation" });
      if (Object.keys(body.data).some(key => !["projectId", "movementReference"].includes(key))) {
        return send(400, { reason: "invalid_reconciliation" });
      }
      const result = await reconcile({ ...body.data, actorUid: principal.uid });
      if (!result.ok) {
        const code = statusByReason.get(result.reason);
        return send(code ?? 503, { reason: code ? result.reason : "reconciliation_unavailable" });
      }
      const { status, movementReference, stockRevision, movementType, units, fiscalYear, financeRevision, amountXof } = result;
      return send(200, { status, movementReference, stockRevision, movementType, units, fiscalYear, financeRevision, amountXof });
    } catch {
      return send(503, { reason: "reconciliation_unavailable" });
    }
  };
}
