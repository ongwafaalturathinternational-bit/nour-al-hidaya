import {createHash} from "node:crypto";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const portal = fs.readFileSync("index.html", "utf8");
const nour = fs.readFileSync("nour-al-hidaya.html", "utf8");
const capacitor = JSON.parse(fs.readFileSync("capacitor.config.json", "utf8"));
const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));
const build = fs.readFileSync(".github/workflows/android-apk.yml", "utf8");
const prepare = fs.readFileSync("scripts/prepare-capacitor-web.mjs", "utf8");

test("les parcours d’accès Nour traduisent leurs commandes et leurs erreurs", () => {
  const start = nour.search(/Object\.assign\(I18N\.en,\{\r?\n/);
  const end = nour.indexOf("function tx(root)", start);
  assert.ok(start >= 0 && end > start);
  const translations = { en: {}, ar: {}, pat: [] };
  const settings = { set: { lang: "ar" } };
  const translate = vm.runInNewContext(nour.slice(start, end) + "\ntranslated", {
    I18N: translations,
    S: settings
  });
  assert.equal(translate("Se connecter"), "تسجيل الدخول");
  assert.equal(translate("Adresse e-mail ou mot de passe incorrect."), "البريد الإلكتروني أو كلمة المرور غير صحيحة.");
  assert.equal(translate("Adresse e-mail (obligatoire)"), "البريد الإلكتروني (إلزامي)");
  settings.set.lang = "en";
  assert.equal(translate("Retour à WAT Connect"), "Back to WAT Connect");
  settings.set.lang = "fr";
  assert.equal(translate("Mot de passe"), "Mot de passe");
  assert.match(nour, /if\(shouldRender!==false\)render\(\)/);
  assert.match(nour, /aria-current=\\"page\\"/);
});

test("WAT Connect affiche son identité visuelle dans l’en-tête", () => {
  assert.match(portal, /class="wat-entry-logo" src="wat-connect.png"/);
  assert.ok(portal.includes('src="wat-ong.png"'));
  for(const [file,digest] of Object.entries({'wat-ong.png': '6a70c8bd6c50cad0cb4ec0192e8ad66af11769cbc6632de3acfd92ce910941a5', 'wat-connect.png': '0091fb24856b0fef936782157b65c9fb358497bea422144d61c790293791b5bd', 'wat-launch.webp': 'd2d885505fe546614d41f2dfb3d47762210ddb01c89fe2cc51301be4a7f48fed'})){
    assert.equal(createHash("sha256").update(fs.readFileSync(file)).digest("hex"),digest);
  }
});

test("l’échec de connexion conserve le mot de passe pour permettre une nouvelle tentative", () => {
  assert.match(portal, /let signedIn=false/);
  assert.match(portal, /if\(signedIn\)\$\("password"\)\.value=""/);
  assert.match(portal, /compte existe dans Firebase staging/);
});

test("Nour Al-Hidaya garde un écran de récupération si le rendu échoue", () => {
  assert.match(nour, /function renderContent\(\)/);
  assert.match(nour, /document\.defaultView\?\.NodeFilter\?\.SHOW_TEXT\?\?4/);
  assert.match(nour, /n\.parentElement\?\.closest\?\./);
  assert.match(nour, /function render\(\)\{try\{renderContent\(\)\}catch\(error\)/);
  assert.match(nour, /S\.set\.lang="fr";save\(\)/);
  assert.match(nour, /Réessayer en français/);
  assert.match(nour, /id="render-diagnostic"/);
  assert.match(nour, /diagnostic\.textContent=\("Diagnostic : "\+name\+" — "\+message\)\.slice\(0,180\)/);
  assert.match(nour, /Retour à WAT Connect/);
  assert.match(nour, /href="\.\/index\.html#connexion"/);
});

test("le profil Nour Al-Hidaya regroupe les préférences dans des sections repliables", () => {
  assert.match(nour, /<h2>Mon profil<\/h2>/);
  assert.match(nour, /<details class="card"><summary><b>Messages et règlement<\/b><\/summary>/);
  assert.match(nour, /<details class="card"><summary><b>Préférences et notifications<\/b><\/summary>/);
  assert.match(nour, /<button class="btn ghost full" data-a="logout">Se déconnecter<\/button>/);
});

test("la génération Android produit une véritable icône de lanceur", () => {
  assert.equal(pkg.devDependencies["@capacitor/assets"], "^4.0.0");
  assert.equal(pkg.devDependencies.sharp, "^0.34.5");
  assert.match(prepare, /sharp\(path\.join\(assets, "brand", "wat", "ICONE WC\.png"\)\)\.resize\(1024, 1024/);
  assert.match(build, /npx @capacitor\/assets generate --android/);
  assert.equal(capacitor.appName, "WAT Connect");
});

test("le sélecteur Nour annonce la langue et l’état actif de chaque bouton", () => {
  const html = fs.readFileSync("nour-al-hidaya.html", "utf8");
  const source = html.match(/^function langBar\(\).*$/m)?.[0];
  assert.ok(source);
  const render = new Function("S", source + "\nreturn langBar();");
  for (const lang of ["fr", "en", "ar"]) {
    const output = render({ set: { lang } });
    assert.equal((output.match(/aria-pressed="true"/g) || []).length, 1);
    assert.equal((output.match(/translate="no"/g) || []).length, 3);
    for (const code of ["fr", "en", "ar"]) {
      assert.match(output, new RegExp(`data-v="${code}"[^>]* lang="${code}" aria-pressed="${lang === code}"`));
    }
  }
});

test("Nour garde les noms de langues dans leur propre langue tout en traduisant le formulaire", () => {
  const start = nour.indexOf("function tx(root)");
  const end = nour.indexOf("/* ---------- état d'interface", start);
  assert.ok(start >= 0 && end > start);
  const nodes = [
    { nodeValue: "Français", parentElement: { closest: selector => selector.includes("[translate='no']") } },
    { nodeValue: "Français", parentElement: { closest: () => null } }
  ];
  const documents = { createTreeWalker() {
    let index = -1;
    return { nextNode: () => ++index < nodes.length, get currentNode() { return nodes[index]; } };
  } };
  const translate = vm.runInNewContext(nour.slice(start, end) + "\ntx", {
    S: { set: { lang: "ar" } }, I18N: { ar: { Français: "الفرنسية" } }, document: documents
  });
  translate({ querySelectorAll: () => [] });
  assert.deepEqual(nodes.map(node => node.nodeValue), ["Français", "الفرنسية"]);
});

test("le retour depuis Nour remplace seulement l’entrée issue du portail local", () => {
  const start = nour.indexOf("function returnToWatPortal");
  const end = nour.indexOf('document.addEventListener("click",returnToWatPortal)', start);
  assert.ok(start >= 0 && end > start);
  const replaced = [];
  const document = { referrer: "https://localhost/index.html#programme" };
  const location = { href: "https://localhost/nour-al-hidaya.html", replace: url => replaced.push(url) };
  const handle = vm.runInNewContext(nour.slice(start, end) + "\nreturnToWatPortal", { document, location, URL });
  const link = { href: "https://localhost/index.html#connexion", target: "" };
  let prevented = 0;
  const event = { button: 0, target: { closest: () => link }, preventDefault: () => { prevented++; } };
  handle({ ...event, ctrlKey: true });
  handle({ ...event, button: 1 });
  document.referrer = "https://ailleurs.invalid/index.html";
  handle(event);
  document.referrer = "";
  handle(event);
  assert.equal(prevented, 0);
  document.referrer = "https://localhost/portail.html";
  handle(event);
  assert.equal(prevented, 1);
  assert.deepEqual(replaced, [link.href]);
});
