import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs";
import test from "node:test";
import vm from "node:vm";

const sdkFiles = ["app", "auth", "firestore"].map(sdk => "vendor/firebase-" + sdk + "-compat.js");
if (fs.existsSync("web-dist/vendor/firebase-app-check-compat.js")) sdkFiles.push("vendor/firebase-app-check-compat.js");
const origin = "https://staging.example/";
const revision = /data-wat-staging-revision="([a-f0-9]{40})"/.exec(fs.readFileSync("web-dist/index.html", "utf8"))?.[1];
const revisionedFiles = ["firebase-init.js", "lib/espace.js", "lib/espace.css"];
const cacheName = /const CACHE_NAME = "([^"]+)";/.exec(fs.readFileSync("web-dist/sw.js", "utf8"))?.[1];

test("la recette fictive de présence assistée est exclue du paquet distribué", () => {
  const files = fs.readdirSync("web-dist", { recursive: true });
  assert.equal(files.some(file => file.includes("assisted-attendance-recipe")), false);
});

test("le banc des comptes d’équipe est exclu du paquet distribué", () => {
  const files = fs.readdirSync("web-dist", { recursive: true });
  assert.equal(files.some(file => /staff-accounts-recipe|recette-comptes/.test(file)), false);
});

test("le nom du cache identifie les octets du paquet et change si une ressource change", () => {
  const files = fs.readdirSync("web-dist", { recursive: true })
    .filter(file => fs.statSync("web-dist/" + file).isFile()).map(file => file.replaceAll("\\", "/")).sort();
  const worker = fs.readFileSync("web-dist/sw.js", "utf8")
    .replace(/(const CACHE_NAME = "[^"]+)-embedded-[a-f0-9]{16}(";)/, "$1$2");
  const fingerprint = (changed = false) => {
    const hash = createHash("sha256");
    for (const file of files) {
      const original = file === "sw.js" ? Buffer.from(worker) : fs.readFileSync("web-dist/" + file);
      const bytes = changed && file === "index.html" ? Buffer.concat([original, Buffer.from(" ")]) : original;
      hash.update(file + "\n" + bytes.length + "\n");
      hash.update(bytes);
    }
    return hash.digest("hex").slice(0, 16);
  };
  assert.equal(cacheName?.split("-").at(-1), fingerprint());
  assert.notEqual(fingerprint(), fingerprint(true));
});

function createHarness() {
  assert.match(cacheName ?? "", /-embedded-[a-f0-9]{16}$/, "Cache embarqué identifié par son contenu");
  const handlers = new Map();
  const entries = new Map();
  const names = new Set([cacheName, "wat-connect-shell-v6-embedded", "nour-al-hidaya-shell-v1-embedded",
    "wat-connect-shell-v7-embedded-0000111122223333", "foreign-cache", "wat-connect-shell-v6-embedded-other"]);
  const fetched = [];
  const attempts = [];
  let online = true;
  const key = request => new URL(typeof request === "string" ? request : request.url, origin).href;
  const cache = {
    async put(request, response) {
      assert.equal(response.status, 200);
      entries.set(key(request), response.clone());
    },
    async match(request) { return entries.get(key(request))?.clone(); },
    async delete(request) { return entries.delete(key(request)); }
  };
  vm.runInNewContext(fs.readFileSync("web-dist/sw.js", "utf8"), {
    URL, Response, Headers, crypto: globalThis.crypto,
    self: {
      registration: { scope: origin },
      navigator: { get onLine() { return online; } },
      addEventListener: (event, callback) => handlers.set(event, callback),
      skipWaiting() {}, clients: { claim() {} }
    },
    caches: {
      open: async name => { assert.equal(name, cacheName); return cache; },
      keys: async () => [...names],
      delete: async name => names.delete(name)
    },
    fetch: async request => {
      attempts.push(key(request));
      assert.ok(online, "Requête réseau inattendue hors connexion");
      const url = new URL(key(request));
      assert.equal(url.origin, new URL(origin).origin, "SDK distant interdit dans le paquet embarqué");
      if (url.search) {
        assert.ok(revision && revisionedFiles.includes(url.pathname.slice(1)), "Seulement les trois ressources publiques versionnées");
        assert.equal(url.search, "?watrev=" + revision);
      }
      assert.equal(url.hash, "");
      const name = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
      assert.ok(name && !name.includes(".."));
      fetched.push(url.href);
      return new Response(fs.readFileSync("web-dist/" + name), { status: 200 });
    }
  });
  async function lifecycle(name) {
    let pending;
    handlers.get(name)({ waitUntil: promise => { pending = promise; } });
    assert.ok(pending);
    await pending;
  }
  async function offlineResponse(file) {
    let response;
    handlers.get("fetch")({ request: { method: "GET", url: new URL(file, origin).href }, respondWith: promise => { response = promise; } });
    assert.ok(response, file);
    return response;
  }
  return { entries, names, fetched, attempts, lifecycle, offlineResponse, goOffline: () => { online = false; } };
}

test("le service worker généré sert les SDK embarqués sans accès réseau", async () => {
  const h = createHarness();
  await h.lifecycle("install");
  assert.deepEqual(h.attempts, h.fetched, "Aucune tentative réseau non autorisée");
  const installationAttempts = h.attempts.length;
  h.goOffline();
  for (const name of ["manifest.json", "manifest-nour.json"]) {
    const manifestUrl = new URL(name, origin);
    const cachedManifest = h.entries.get(manifestUrl.href);
    assert.ok(cachedManifest, name);
    const manifest = await cachedManifest.clone().json();
    assert.ok(manifest.start_url, name);
    assert.ok(manifest.icons?.length > 0, name);
    for (const resource of [manifest.start_url, ...manifest.icons.map(icon => icon.src)]) {
      const url = new URL(resource, manifestUrl);
      assert.ok(h.entries.has(url.href), name + ": " + resource);
    }
  }
  for (const file of sdkFiles) {
    assert.ok(h.fetched.includes(new URL(file, origin).href), file);
    const response = await h.offlineResponse(file);
    assert.equal(response.status, 200, file);
    assert.deepEqual(Buffer.from(await response.arrayBuffer()), fs.readFileSync("web-dist/" + file), file);
  }
  assert.equal(h.attempts.length, installationAttempts, "Aucune tentative réseau hors connexion");
});

test("la migration embarquée supprime les anciens caches WAT mais préserve les caches étrangers", async () => {
  const h = createHarness();
  await h.lifecycle("activate");
  assert.deepEqual([...h.names].sort(), [cacheName, "foreign-cache", "wat-connect-shell-v6-embedded-other"].sort());
});

test("les pages Firebase du paquet chargent les SDK du précache avant leur initialisation", () => {
  const expected = sdkFiles.map(file => "./" + file);
  let checked = 0;
  for (const page of fs.readdirSync("web-dist").filter(file => file.endsWith(".html"))) {
    const html = fs.readFileSync("web-dist/" + page, "utf8");
    const sources = [...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/gi)].map(match => match[1]);
    const sdkSources = sources.filter(source => /firebase-(app|auth|firestore|app-check)-compat\.js(?:[?#].*)?$/.test(source));
    if (!sources.some(source => /(?:^|\/)firebase-init\.js(?:[?#].*)?$/.test(source)) && sdkSources.length === 0) continue;
    assert.deepEqual(sdkSources, expected, page);
    const bootstrap = sources.findIndex(source => /(?:^|\/)firebase-init\.js(?:[?#].*)?$/.test(source));
    assert.ok(bootstrap < 0 || sources.indexOf(expected.at(-1)) < bootstrap, page);
    checked++;
  }
  assert.ok(checked > 0, "Aucune page Firebase vérifiée");
});

test("le paquet staging lie le portail aux ressources de la même révision, disponibles hors connexion", async () => {
  if (!revision) return;
  const html = fs.readFileSync("web-dist/index.html", "utf8");
  const init = fs.readFileSync("web-dist/firebase-init.js", "utf8");
  assert.ok(init.includes("window.WAT_STAGING_REVISION = " + JSON.stringify(revision)));
  const h = createHarness();
  await h.lifecycle("install");
  h.goOffline();
  for (const file of revisionedFiles) {
    const url = "./" + file + "?watrev=" + revision;
    assert.ok(html.includes(url), file);
    assert.ok(h.entries.has(new URL(url, origin).href), file);
    const response = await h.offlineResponse(url);
    assert.deepEqual(Buffer.from(await response.arrayBuffer()), fs.readFileSync("web-dist/" + file));
  }
});
