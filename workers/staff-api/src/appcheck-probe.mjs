import { createStagingStaffContextVerifier } from "./verified-context.mjs";

export const appCheckProbePath = "/api/staff/recipe/app-check";
const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };

export function createStagingAppCheckProbe(dependencies) {
  const verify = createStagingStaffContextVerifier(dependencies);
  return async (request, environment) => {
    const url = new URL(request.url);
    const empty = status => new Response(null, { status, headers });
    if (url.pathname !== appCheckProbePath) return empty(404);
    if (environment?.WAT_ENV !== "staging" || environment.FIREBASE_PROJECT_ID !== "wat-connect-staging" ||
        environment.WAT_ENABLE_APPCHECK_PROBE !== "true") return empty(404);
    if (request.method !== "GET") return new Response(null, { status: 405, headers: { ...headers, Allow: "GET" } });
    if (url.search) return empty(400);
    const context = await verify(request);
    if (!context) return empty(401);
    const platform = context.app.appId.split(":")[2];
    return Response.json({ platform }, { headers });
  };
}
