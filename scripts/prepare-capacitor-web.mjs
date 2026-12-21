import fs from "node:fs/promises";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import sharp from "sharp";

const root = process.cwd();
let stagingRevision;
const revisionedAssets = ["firebase-init.js", "lib/espace.js", "lib/espace.css"];
const output = path.join(root, "web-dist");
const stagingAppCheckKey = process["env"].WAT_FIREBASE_ENV === "staging"
  ? process["env"].WAT_APPCHECK_WEB_SITE_KEY || "6LfLziouAAAAAPiLIT0cr4ybQJmvq5NSCkLyqElR" : undefined;
const files = [
  "index.html",
  "site-institutionnel.html",
  "nour-al-hidaya.html",
  "nour-admissions.html",
  "administration.html",
  "institutionnel.html",
  "lib/wat-institutional-client.mjs",
  "lib/wat-edition.mjs",
  "lib/wat-navigation.js",
  "lib/wat-pilotage.js",
  "wat-connect.png",
  "wat-ong.png",
  "wat-nour.png",
  "wat-khuddam.png",
  "wat-launch.webp",
  "lib/espace.css",
  "lib/espace.js",
  "lib/wat-nour-write-receipt.mjs",
  "lib/wat-appcheck-probe.mjs",
  "lib/wat-appcheck-web.mjs",
  "lib/wat-nour-office.mjs",
  "lib/wat-nour-office-queue.mjs",
  "finance.html",
  "lib/finance-create-attempts.mjs",
  "lib/finance-approval.mjs",
  "programmes.html",
  "activites.html",
  "projets.html",
  "club-khuddam.html",
  "club-khuddam-inscription.html",
  "club-khuddam-espace.html",
  "portail.html",
  "firebase-init.js",
  "wat-brand.css",
  "wat-brand-nour.css",
  "sw.js",
  "manifest.json",
  "manifest-nour.json",
  "icon-192.png",
  "icon-512.png",
  "wat-icon-192.png",
  "wat-icon-512.png",
  "nour-icon-192.png",
  "nour-icon-512.png"
];

await fs.rm(output, { recursive: true, force: true });
await fs.mkdir(output, { recursive: true });
for (const file of files) {
  const source = path.join(root, file);
  const target = path.join(output, file);
  await fs.access(source);
  await fs.mkdir(path.dirname(target), { recursive: true });
  if (file === "site-institutionnel.html") {
    execFileSync(process.execPath,[path.join(root,"scripts/WAT-Vitrine-V22.1-Raccordement.mjs"),source,target]);
    const digest=createHash("sha256").update(await fs.readFile(target)).digest("hex");
    if(digest!=="5b28c0759020e7aada0fae1dbc7044565f8517ab790c14f9cf980361a7636f90") throw Error("Vitrine V22.1 différente du livrable");
  } else await fs.copyFile(source, target);
}

// Le build APK de test peut forcer staging sans modifier les sources de production.
if (process["env"].WAT_FIREBASE_ENV === "staging") {
  const revision = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
  stagingRevision = revision;
  if (!/^[a-f0-9]{40}$/.test(revision)) throw new Error("SHA de recette invalide.");
  const site = path.join(output, "site-institutionnel.html");
  const original = await fs.readFile(site, "utf8");
  const marker = 'id="wat211-config">null';
  if (!original.includes(marker)) throw new Error("Configuration vitrine introuvable");
  const config = { environment: "staging", origin: "https://wat-connect-staging.ongwafaalturathinternational.workers.dev", revision };
  await fs.writeFile(site, original.replace(marker, 'id="wat211-config">' + JSON.stringify(config)));
  const firebaseInit = path.join(output, "firebase-init.js");
  const source = await fs.readFile(firebaseInit, "utf8");
  const financeFlag = process["env"].WAT_FINANCE_REGISTER_STAGING === "true"
    ? "window.WAT_FINANCE_REGISTER_STAGING = true;\n"
    : "";
  const appCheckSiteKey = stagingAppCheckKey;
  if (appCheckSiteKey && !/^[A-Za-z0-9_-]{20,128}$/.test(appCheckSiteKey)) {
    throw new Error("Clé publique App Check Web staging invalide.");
  }
  const read = process["env"].WAT_ENABLE_INSTITUTIONAL_READ === "true";
  const drafts = process["env"].WAT_ENABLE_DRAFTS === "true";
  if ((read || drafts) && !appCheckSiteKey) throw Error("App Check Web staging requis");
  const institutionalFlags = (read ? "window.WAT_ENABLE_INSTITUTIONAL_READ = true;\n" : "") +
    (drafts ? "window.WAT_ENABLE_DRAFTS = true;\n" : "");
  const appCheckFlag = appCheckSiteKey
    ? "window.WAT_APPCHECK_WEB_SITE_KEY = " + JSON.stringify(appCheckSiteKey) + ";\n"
    : "";
  const nourOffice = process["env"].WAT_ENABLE_NOUR_OFFICE === "true" ? "window.WAT_ENABLE_NOUR_OFFICE = true;\n" : "";
  await fs.writeFile(firebaseInit, 'window.WAT_FIREBASE_ENV = "staging";\n' + "window.WAT_STAGING_REVISION = " + JSON.stringify(revision) + ";\n" + financeFlag + appCheckFlag + institutionalFlags + nourOffice + source);
  const portal = path.join(output, "index.html");
  const portalSource = await fs.readFile(portal, "utf8");
  if (!portalSource.includes("</footer>")) throw new Error("Pied de page de recette introuvable.");
  await fs.writeFile(portal, portalSource.replace("</footer>",
    `<small data-wat-staging-revision="${revision}">Recette · ${revision.slice(0, 8)}</small></footer>`));
}

const assets = path.join(root, "assets");
await fs.mkdir(assets, { recursive: true });
await sharp(path.join(assets, "brand", "wat", "ICONE WC.png")).resize(1024, 1024, { fit: "contain" }).png().toFile(path.join(assets, "icon.png"));

const vendor = path.join(output, "vendor");
await fs.mkdir(vendor, { recursive: true });
const sdkFiles = [
  "firebase-app-compat.js",
  "firebase-auth-compat.js",
  "firebase-firestore-compat.js"
];
if (stagingAppCheckKey) sdkFiles.push("firebase-app-check-compat.js");
for (const file of sdkFiles) {
  const url = `https://www.gstatic.com/firebasejs/11.10.0/${file}`;
  const cache = process["env"].WAT_FIREBASE_SDK_DIR;
  if (cache) {
    const hashes = {
      "firebase-app-compat.js": "16fc846e94d74deed335af1fa0edef0b744f62cbcf6b797449e77de7ef161054",
      "firebase-auth-compat.js": "93880bbf2d89094d62df8ece3719516c2b7c748e95a47bcfc01aa9e98dba22d8",
      "firebase-firestore-compat.js": "435c1f0992c3d7ece244e7b13f2ff518ec7a788bae56bb57048c56f1e3223c8c",
      "firebase-app-check-compat.js": "cef431ccd7878dcf16b9cab8127a60cc3f13211c85a4adcd8f75cecf557f812e"
    };
    const bytes = await fs.readFile(path.join(cache, file));
    if (createHash("sha256").update(bytes).digest("hex") !== hashes[file]) throw new Error("SDK invalide " + file);
    await fs.writeFile(path.join(vendor, file), bytes);
    continue;
  }
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Téléchargement Firebase impossible : ${file} (${response.status})`);
  await fs.writeFile(path.join(vendor, file), Buffer.from(await response.arrayBuffer()));
}

const worker = path.join(output, "sw.js");
const workerSource = await fs.readFile(worker, "utf8");
const appFiles = /const APP_FILES = \[([\s\S]*?)\];/;
const externalAssets = /const EXTERNAL_ASSETS = \[[\s\S]*?\];/;
if (!appFiles.test(workerSource) || !externalAssets.test(workerSource)) {
  throw new Error("Listes de ressources du service worker introuvables.");
}
const vendoredAssets = sdkFiles.map(file => "./vendor/" + file);
let packagedWorker = workerSource
  .replace(appFiles, (_, entries) => {
    const files = JSON.parse("[" + entries + "]");
    return "const APP_FILES = " + JSON.stringify([...files, ...vendoredAssets, ...(stagingRevision ? revisionedAssets.map(file => "./" + file + "?watrev=" + stagingRevision) : [])], null, 2) + ";";
  })
  .replace(externalAssets, "const EXTERNAL_ASSETS = [];");

const htmlFiles = files.filter(file => file.endsWith(".html"));
for (const file of htmlFiles) {
  const target = path.join(output, file);
  let html = await fs.readFile(target, "utf8");
  for (const sdk of sdkFiles) {
    html = html.replaceAll(`https://www.gstatic.com/firebasejs/11.10.0/${sdk}`, `./vendor/${sdk}`);
  }
  if (stagingAppCheckKey) {
    html = html.replace(/<script\b[^>]*\bsrc=["'](?:\.\/)?firebase-init\.js["'][^>]*>/i,
      tag => '<script src="./vendor/firebase-app-check-compat.js"></script>' + tag);
  }
  if (stagingRevision) {
    // URL nouvelle même si un ancien service worker contrôle encore le navigateur.
    // Le nouveau worker précache uniquement ces trois URL exactes.
    html = html.replace(/\b(src|href)=(["'])(?:\.\/)?(firebase-init\.js|lib\/espace\.(?:js|css))\2/g,
      (_, attr, quote, asset) => attr + "=" + quote + "./" + asset + "?watrev=" + stagingRevision + quote);
  }
  await fs.writeFile(target, html);
}
const protectedHtml = {};
for (const file of ["administration.html", "club-khuddam-espace.html"]) {
  const bytes = await fs.readFile(path.join(output, file));
  protectedHtml[file] = createHash("sha256").update(bytes).digest("hex");
}
if (!packagedWorker.includes("const PROTECTED_HTML = {};")) throw Error("Contrôle des pages internes absent");
packagedWorker = packagedWorker.replace("const PROTECTED_HTML = {};", "const PROTECTED_HTML = " + JSON.stringify(protectedHtml) + ";");
const fingerprint = createHash("sha256");
const packagedFiles = [...files, ...sdkFiles.map(file => "vendor/" + file)].sort();
for (const file of packagedFiles) {
  const bytes = file === "sw.js" ? Buffer.from(packagedWorker) : await fs.readFile(path.join(output, file));
  fingerprint.update(file + "\n" + bytes.length + "\n");
  fingerprint.update(bytes);
}
const cacheSuffix = "-embedded-" + fingerprint.digest("hex").slice(0, 16);
const versionedWorker = packagedWorker.replace(/(const CACHE_NAME = "[^"]+)"/, '$1' + cacheSuffix + '"');
if (versionedWorker === packagedWorker) throw new Error("Nom de cache du paquet introuvable.");
await fs.writeFile(worker, versionedWorker);
console.log(`Préparation Capacitor terminée : ${files.length} ressources web et ${sdkFiles.length} SDK Firebase locaux copiés dans web-dist.`);
