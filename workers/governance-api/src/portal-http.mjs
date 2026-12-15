import { createDraftHandler } from "./correspondence-drafts.mjs";
import { createAgendaSessionVerifier } from "../../agenda-api/src/firebase-session.mjs";

const path = "/api/institutional/workspace";
const json = (status, data) => Response.json(data, {
  status, headers: { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" }
});

export function createInstitutionalPortalWorker({
  config, verifyFirebaseIdToken, lookupFirebaseAuthUser, readWorkspace, verifyStaffContext, exchange
} = {}) {
  const authenticate = config?.environment === "staging" && config.firebaseProjectId === "wat-connect-staging" &&
    [verifyFirebaseIdToken, lookupFirebaseAuthUser, readWorkspace].every(dependency => typeof dependency === "function")
    ? createAgendaSessionVerifier({ config, verifyFirebaseIdToken, lookupFirebaseAuthUser })
    : null;
  const drafts=createDraftHandler({verifyStaffContext,exchange});
  return {
    async fetch(request, env) {
      const url = new URL(request.url);
      if (url.pathname === "/api/institutional/draft") return drafts(request,env);
      if (url.pathname !== path) return json(404, { reason: "not_found" });
      if (!authenticate || env?.WAT_ENV !== "staging" || env.FIREBASE_PROJECT_ID !== "wat-connect-staging" ||
          env.WAT_ENABLE_INSTITUTIONAL_READ !== "true") return json(503, { reason: "institutional_workspace_unavailable" });
      if (request.method !== "GET") return json(405, { reason: "method_not_allowed" });
      if (url.search) return json(400, { reason: "invalid_request" });
      try {
        const principal = await authenticate(request);
        if (!principal) return json(401, { reason: "authentication_required" });
        const workspace = await readWorkspace(principal.uid);
        return workspace ? json(200, workspace) : json(403, { reason: "permission_denied" });
      } catch {
        return json(503, { reason: "institutional_workspace_unavailable" });
      }
    }
  };
}

export default createInstitutionalPortalWorker();
