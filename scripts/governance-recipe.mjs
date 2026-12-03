import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createGovernanceRecipe } from "./governance-recipe-data.mjs";

export async function startGovernanceRecipeServer(recipe) {
  const [page, client, mandatesPage, mandatesClient, correspondencePage, correspondenceClient] = await Promise.all([
    readFile(new URL("./governance-recipe.html", import.meta.url)),
    readFile(new URL("./governance-recipe-client.mjs", import.meta.url)),
    readFile(new URL("./governance-mandates.html", import.meta.url)),
    readFile(new URL("./governance-mandates-client.mjs", import.meta.url)),
    readFile(new URL("./governance-correspondence.html", import.meta.url)),
    readFile(new URL("./governance-correspondence-client.mjs", import.meta.url))
  ]);
  let pending = false;
  let origin;
  const server = createServer(async (request, response) => {
    response.setHeader("Cache-Control", "no-store");
    response.setHeader("X-Content-Type-Options", "nosniff");
    response.setHeader("Content-Security-Policy", "default-src 'none'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'");
    const send = (status, contentType, body) => {
      response.writeHead(status, { "Content-Type": contentType });
      response.end(body);
    };
    const json = (status, payload) => send(status, "application/json; charset=utf-8", JSON.stringify(payload));

    if (request.headers.host !== new URL(origin).host) return json(403, { reason: "invalid_host" });
    if (request.method === "GET") {
      if (request.url === "/") return send(200, "text/html; charset=utf-8", page);
      if (request.url === "/recette.mjs") return send(200, "text/javascript; charset=utf-8", client);
      if (request.url === "/mandats") return send(200, "text/html; charset=utf-8", mandatesPage);
      if (request.url === "/mandats.mjs") return send(200, "text/javascript; charset=utf-8", mandatesClient);
      if (request.url === "/courrier") return send(200, "text/html; charset=utf-8", correspondencePage);
      if (request.url === "/courrier.mjs") return send(200, "text/javascript; charset=utf-8", correspondenceClient);
      if (request.url === "/api/state") return json(200, { ok: true, state: recipe.state() });
    }
    let target;
    try { target = new URL(request.url, origin); }
    catch { return json(400, { reason: "invalid_request" }); }
    const workspace = target.pathname === "/api/mandats" ? recipe.mandates :
      target.pathname === "/api/courrier" ? recipe.correspondence : null;
    if (workspace && ["GET", "POST"].includes(request.method)) {
      const profile = target.searchParams.get("profile");
      try {
        let result;
        if (request.method === "GET") {
          result = await workspace.list(profile);
        } else {
          if (request.headers.origin !== origin) return json(403, { reason: "invalid_origin" });
          if (request.headers["content-type"] !== "application/json") return json(415, { reason: "invalid_request" });
          let size = 0;
          const chunks = [];
          for await (const chunk of request) {
            size += chunk.length;
            if (size > 4096) return json(413, { reason: "invalid_request" });
            chunks.push(chunk);
          }
          let command;
          try { command = JSON.parse(Buffer.concat(chunks).toString("utf8")); }
          catch { return json(400, { reason: "invalid_request" }); }
          result = await workspace.change(profile, command);
        }
        return json(result.ok ? 200 : result.reason === "permission_denied" ? 403 : 409, result);
      } catch (error) {
        console.error("Échec du registre de recette", error);
        return json(500, { reason: "recipe_unavailable" });
      }
    }
    const step = request.method === "POST" && /^\/api\/(pieces|minutes|signatures|adoption|authorization|execution)$/.exec(request.url)?.[1];
    if (!step) return json(404, { reason: "unknown_step" });
    if (request.headers.origin !== origin) return json(403, { reason: "invalid_origin" });
    if (pending) return json(409, { reason: "step_pending" });
    pending = true;
    try {
      const result = await recipe.dispatch(step);
      return json(result.ok ? 200 : 409, result);
    } catch (error) {
      console.error("Échec de l’étape de recette", step, error);
      return json(500, { reason: "recipe_unavailable" });
    } finally {
      pending = false;
    }
  });
  await new Promise((done, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", done);
  });
  origin = "http://127.0.0.1:" + server.address().port;
  return { origin, close: () => new Promise((done, reject) => server.close(error => error ? reject(error) : done())) };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!/^(127\.0\.0\.1|localhost|\[::1\]):\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST ?? "")) {
    throw new Error("Démarrez la recette depuis l’émulateur Firestore local.");
  }
  const { initializeApp } = await import("firebase-admin/app");
  const { getFirestore, FieldValue } = await import("firebase-admin/firestore");
  const app = initializeApp({ projectId: "wat-connect-staging" });
  const recipe = await createGovernanceRecipe({ app, getFirestore, serverTimestamp: FieldValue.serverTimestamp });
  const { origin } = await startGovernanceRecipeServer(recipe);
  console.log("Recette institutionnelle sur données fictives : " + origin);
}
