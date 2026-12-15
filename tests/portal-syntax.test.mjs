import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

test("les scripts JavaScript du portail WAT Connect sont syntaxiquement valides", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
    .filter(([, attributes]) => !/\bsrc\s*=/.test(attributes))
    .map(([, , source]) => source)
    .filter(source => source.trim());
  assert.ok(scripts.length > 0, "un script du portail doit être présent");
  scripts.forEach((source, index) => {
    assert.doesNotThrow(() => new vm.Script(source), "script WAT Connect n°" + (index + 1));
  });
});


test("la vitrine publique présente les missions, programmes et appels à participation", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  for (const fragment of [
    'data-action="v23:site"',
    'data-action="go:login"',
    'id="connexion"',
    'Nour Al-Hidaya',
    'Club Khuddam Al-Turath',
    'Éduquer',
    'Servir',
    'Préserver',
    'club-khuddam-inscription.html',
    'id="loginForm"',
    'id="workspace"',

    'Éduquer – Servir – Préserver',
    'Il n’existe pas d’inscription libre au portail interne.'
  ]) assert.ok(html.includes(fragment), "élément de vitrine absent : " + fragment);
});

test("la vitrine conserve une navigation accessible et respecte les préférences de mouvement réduit", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.match(html, /<nav[^>]+aria-label="Navigation principale"/);
  const entry=readFileSync(new URL("../lib/espace.js",import.meta.url),"utf8");
  assert.match(html, /prefers-reduced-motion: reduce/);
  assert.ok(html.indexOf('dataset.watLaunch = ""') < html.indexOf('id="splash"'));
  assert.doesNotMatch(entry, /location\.reload\(\)/);
  assert.ok(entry.includes('location.assign("site-institutionnel.html")'));
  assert.match(html, /name="description"/);
  assert.match(html, /property="og:title"/);
});

test("les scripts de l'espace candidat sont syntaxiquement valides et isolés", () => {
  const html = readFileSync(new URL("../club-khuddam-espace.html", import.meta.url), "utf8");
  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
    .filter(([, attributes]) => !/\bsrc\s*=/.test(attributes))
    .map(([, , source]) => source)
    .filter(source => source.trim());
  assert.ok(scripts.length > 0);
  scripts.forEach((source, index) => assert.doesNotThrow(() => new vm.Script(source), "script espace candidat n°" + (index + 1)));
  assert.match(html, /collection\("volunteerApplications"\)/);
  assert.match(html, /doc\(user\.uid\)/);
  assert.match(html, /function clearPrivateView\(\)/);
  assert.match(html, /clearPrivateView\(\)/);
  assert.match(html, /authGeneration \+= 1/);
  assert.match(html, /if\(!isCurrentSession\(user,generation\)\)return/);
});

test("les pages opérationnelles ne référencent pas d'identifiants DOM inexistants", () => {
  for (const file of [
    "index.html",
    "club-khuddam-inscription.html",
    "club-khuddam-espace.html",
    "club-khuddam.html",
    "administration.html",
    "projets.html",
    "activites.html"
  ]) {
    const html = readFileSync(new URL("../" + file, import.meta.url), "utf8");
    const ids = new Set([...html.matchAll(/\bid=["']([^"']+)["']/g)].map(match => match[1]));
    const lookups = [...html.matchAll(/\$\(["']([^"']+)["']\)/g)].map(match => match[1]);
    const missing = [...new Set(lookups.filter(id => !ids.has(id)))];
    assert.deepEqual(missing, [], file + " référence des identifiants DOM absents");
  }
});


test("la candidature actualise les informations et le jeton de vérification avant l'envoi", () => {
  const html = readFileSync(new URL("../club-khuddam-inscription.html", import.meta.url), "utf8");
  assert.match(html, /await (?:currentUser|actor)\.reload\(\)/);
  assert.match(html, /await (?:currentUser|active)\.getIdToken\(true\)/);
  assert.match(html, /(?:currentUser|active)\.emailVerified/);
  assert.match(html, /permission-denied/);
  assert.match(html, /club-khuddam-espace\.html/);
});

test("le suivi des affectations exige les périmètres projets et bénévoles dans le Club", () => {
  const club = readFileSync(new URL("../club-khuddam.html", import.meta.url), "utf8");
  const projects = readFileSync(new URL("../projets.html", import.meta.url), "utf8");
  assert.match(club, /canAssignmentsRead=canProjectsRead&&canRead/);
  assert.match(club, /if\(canAssignmentsRead\)tasks/);
  assert.match(projects, /canAssign=canManage&&\(scopes\.includes\("volunteers\.read"\)\|\|scopes\.includes\("volunteers\.manage"\)\)/);
});

test("le site institutionnel est une page publique distincte et reprend les trois axes officiels", () => {
  const html = readFileSync(new URL("../site-institutionnel.html", import.meta.url), "utf8");
  for (const fragment of ["ONG Wafa Alturath", "Éduquer", "Servir", "Préserver", "Nour Al-Hidaya", "Club Khuddam Al-Turath", '"portal": "index.html#connexion"', 'portal-open']) {
    assert.ok(html.includes(fragment), "élément du site institutionnel absent : " + fragment);
  }
  assert.match(html, /<a class="v8-skip" href="#accueil"/);
  assert.match(html, /<main id="wat-home">/);
  assert.match(html, /prefers-reduced-motion:\s*reduce/);
  assert.match(html, /name="theme-color" content="#103047"/);
  assert.match(html, /property="og:title"/);
  assert.match(html, /property="og:description"/);
});

test("la vitrine ne présente pas un monogramme provisoire comme logo officiel", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.doesNotMatch(html, /class="logo">WAT<|class="orbit-mark">WAT</);
  assert.match(html, /ONG Wafa Alturath/);
  assert.ok(html.includes('<img class="wat-entry-logo" src="wat-connect.png"'));
});

test("le portail public propose un seul point d'entrée principal vers le Club", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const publicArea = html.slice(html.indexOf('<div id="public">'), html.indexOf('<section id="workspace"'));
  const entries = publicArea.match(/href="club-khuddam-inscription\.html"/g) || [];
  assert.equal(entries.length, 1);
});

test("Nour Al-Hidaya offre toujours un retour au portail après navigation ou déconnexion", () => {
  const html = readFileSync(new URL("../nour-al-hidaya.html", import.meta.url), "utf8");
  assert.match(html, /class="portal-link" href="\.\/index\.html#connexion"/);
  assert.match(html, /location\.assign\("\.\/index\.html#connexion"\)/);
});

test("les quinze profils V2.5 ont un libellé dans les trois langues", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const selector = html.match(/<select id="loginProfile"[^>]*>([\s\S]*?)<\/select>/)[1];
  const profiles = [...selector.matchAll(/<option value="([^"]+)"([^>]*)>([^<]+)<\/option>/g)];
  assert.equal(profiles.length, 15);
  assert.equal(new Set(profiles.map(profile => profile[1])).size, 15);
  for (const [, , attributes, french] of profiles) {
    assert.ok(french.trim());
    assert.match(attributes, /data-en="[^"]+"/);
    assert.match(attributes, /data-ar="[^"]*[\u0600-\u06FF][^"]*"/);
  }
});

test("Nour reprend la langue explicite de WAT et démarre en français sans préférence", () => {
  const html = readFileSync(new URL("../nour-al-hidaya.html", import.meta.url), "utf8");
  assert.match(html, /getItem\("wat-v9-language"\)/);
  assert.match(html, /if \(\["fr","en","ar"\].includes\(preferred\)\) S.set.lang = preferred/);
  assert.match(html, /set:\{fs:1,discreet:false,lang:"fr"/);
  assert.doesNotMatch(html, /navigator\.language/);
});


test("le portail invalide les chargements d'accès et masque l'espace après un changement de compte", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.match(html, /authGeneration=0/);
  assert.match(html, /function clearWorkspace\(\)/);
  assert.match(html, /\$\("workspace"\)\.hidden=true/);
  assert.match(html, /const generation=\+\+authGeneration;clearWorkspace\(\)/);
  assert.match(html, /generation!==authGeneration\|\|WATFirebase\.auth\.currentUser\?\.uid!==user\.uid/);
  assert.match(html, /if\(generation===authGeneration\)message/);
});

test("le portail efface le mot de passe du formulaire lors d'un changement de session", () => {
 const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
 assert.match(html,/function clearWorkspace\(\)[\s\S]*?\$\("password"\)\.value=""/);
});


test("les modules Programmes et Membres isolent les données entre sessions", () => {
  for (const file of ["programmes.html", "administration.html"]) {
    const html = readFileSync(new URL("../" + file, import.meta.url), "utf8");
    const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
      .filter(([, attributes]) => !/\bsrc\s*=/.test(attributes))
      .map(([, , source]) => source)
      .filter(source => source.trim());
    assert.ok(scripts.length > 0, file + " doit contenir son script applicatif");
    scripts.forEach((source, index) => assert.doesNotThrow(() => new vm.Script(source), file + " script n°" + (index + 1)));
    assert.match(html, /authGeneration=0/);
    assert.match(html, /function clearPrivateView\(\)/);
    assert.match(html, /const generation=\+\+authGeneration;clearPrivateView\(\)/);
    assert.match(html, /generation!==authGeneration/);
    assert.match(html, /WATFirebase\.auth\.currentUser\?\.uid/);
    assert.match(html, /if\(generation===authGeneration\)say/);
  }
});
