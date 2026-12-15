import {guard,empty} from "./staging-edge.mjs";
import {createStagingStaffContextVerifier} from "../../staff-api/src/verified-context.mjs";
import {createStagingAppCheckProbe,appCheckProbePath} from "../../staff-api/src/appcheck-probe.mjs";
import {workspaceReader} from "./portal-firestore.mjs";
import {createDraftHandler,draftExchange} from "./correspondence-drafts.mjs";

// Backend privé, dépendances Firebase Admin fournies par le runtime de recette.
export function createPrivateService(deps){
  if (globalThis.process?.env?.FIRESTORE_EMULATOR_HOST || globalThis.process?.env?.FIRESTORE_HOST ||
      deps.app?.options?.projectId !== "wat-connect-staging") throw Error("staging_required");
  const verifyStaffContext = createStagingStaffContextVerifier(deps);
  const probe = createStagingAppCheckProbe(deps);
  const db = deps.getFirestore(deps.app);
  const today = () => new Date(Date.now()+3600000).toISOString().slice(0,10); // Bénin UTC+1
  const read = workspaceReader(db,today);
  const drafts = createDraftHandler({verifyStaffContext,exchange:draftExchange(db,today,deps.serverTimestamp)});
  return {async fetch(request,env){
    const refusal = guard(request,env);
    if (refusal) return refusal;
    try {
      const path = new URL(request.url).pathname;
      if (path === appCheckProbePath) return await probe(request,env);
      if (path === "/api/institutional/draft") return await drafts(request,env);
      if (path !== "/api/institutional/workspace") return empty(404);
      const ctx = await verifyStaffContext(request);
      if (!ctx) return empty(401);
      const data = await read(ctx.auth.uid);
      return data ? Response.json(data,{headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}}) : empty(403);
    } catch { return empty(503); }
  }};
}
