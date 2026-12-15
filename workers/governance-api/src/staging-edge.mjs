export const origin = "https://wat-connect-staging.ongwafaalturathinternational.workers.dev";
export const routes = new Map([
  ["/api/staff/recipe/app-check", "WAT_ENABLE_APPCHECK_PROBE"],
  ["/api/institutional/workspace", "WAT_ENABLE_INSTITUTIONAL_READ"],
  ["/api/institutional/draft", "WAT_ENABLE_DRAFTS"]
]);
export const empty = status => new Response(null,{status,headers:{"Cache-Control":"private, no-store"}});
export function guard(request,env){
  const url = new URL(request.url);
  const flag = routes.get(url.pathname);
  if (!flag) return empty(404);
  if (url.origin !== origin || (request.headers.has("Origin") && request.headers.get("Origin") !== origin)) return empty(403);
  if (url.search) return empty(400);
  if (request.method !== "GET" && !(request.method === "POST" && url.pathname === "/api/institutional/draft")) return empty(405);
  if (env?.WAT_ENV !== "staging" || env.FIREBASE_PROJECT_ID !== "wat-connect-staging" ||
      env.WAT_ENABLE_APPCHECK_PROBE !== "true" || env[flag] !== "true") return empty(503);
  return null;
}
export default {
  async fetch(request,env){
    if (!new URL(request.url).pathname.startsWith("/api/")) return env.ASSETS.fetch(request);
    const refusal = guard(request,env);
    if (refusal) return refusal;
    try {
      const headers = new Headers();
      for (const name of ["Authorization","X-Firebase-AppCheck","Content-Type","Content-Length"])
        if (request.headers.has(name)) headers.set(name,request.headers.get(name));
      const response = await env.INSTITUTIONAL.fetch(new Request(request,{headers,redirect:"manual"}));
      return response.status >= 300 && response.status < 400 ? empty(503) : response;
    } catch { return empty(503); }
  }
};
