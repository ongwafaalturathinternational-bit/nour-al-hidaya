import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createHash } from "node:crypto";
import { androidStagingBuildProof } from "../scripts/android-staging-build-proof.mjs";

const config = JSON.parse(fs.readFileSync("capacitor.config.json", "utf8"));
const packageJson = JSON.parse(fs.readFileSync("package.json", "utf8"));
const workflow = fs.readFileSync(".github/workflows/android-apk.yml", "utf8");
const script = fs.readFileSync("scripts/prepare-capacitor-web.mjs", "utf8");

test("Capacitor cible WAT Connect avec un dossier web isolé", () => {
  assert.equal(config.appName, "WAT Connect");
  assert.equal(config.appId, "org.wafaalturath.watconnect");
  assert.equal(config.webDir, "web-dist");
  assert.ok(packageJson.dependencies["@capacitor/core"].startsWith("^8."));
  assert.ok(packageJson.dependencies["@capacitor/android"].startsWith("^8."));
  assert.ok(packageJson.devDependencies["@capacitor/cli"].startsWith("^8."));
});

test("la préparation APK ne copie que les pages et ressources web nécessaires", () => {
  for (const file of ["index.html", "site-institutionnel.html", "activites.html", "projets.html", "club-khuddam.html", "firebase-init.js", "wat-brand.css", "sw.js", "manifest.json"]) {
    assert.ok(script.includes(JSON.stringify(file)), file);
  }
  assert.doesNotMatch(script, /firestore\.rules|\.env|service-account|\.jks|\.keystore/);
  assert.match(script, /firebase-app-compat\.js/);
  assert.match(script, /replaceAll\(/);
  assert.match(script, /https:\/\/www\.gstatic\.com\/firebasejs\/11\.10\.0/);
});

test("le build APK est un artefact de test sans clé de signature de production", () => {
  assert.match(workflow, /node-version: 22/);
  assert.match(workflow, /cmdline-tools/);
  assert.doesNotMatch(workflow, /android-actions\/setup-android/);
  assert.match(workflow, /java-version: "21"/);
  assert.match(workflow, /npx cap add android/);
  assert.match(workflow, /assembleDebug/);
  assert.match(workflow, /upload-artifact@v4/);
  assert.doesNotMatch(workflow, /signingConfigs\.release|PLAY_STORE|keystore-password/i);
});

test("le build Android de staging vérifie un identifiant installable séparément", () => {
  const isolate = workflow.indexOf('config.appId += ".staging.essai"');
  const generate = workflow.indexOf("npx cap add android");
  const check = workflow.indexOf("aapt\" dump badging");
  const upload = workflow.indexOf("name: wat-connect-android-staging-debug-apk");
  assert.ok(isolate >= 0 && isolate < generate && generate < check && check < upload);
  assert.match(workflow, /package: name='org\.wafaalturath\.watconnect\.staging\.essai/);
});

test("la préparation Android embarque la charte graphique facettée de WAT", () => {
  assert.ok(script.includes('"wat-brand.css"'));
  const css = fs.readFileSync("wat-brand.css", "utf8");
  for (const token of ["--wat-turquoise", "--wat-blue", "--wat-gold", "linear-gradient(145deg", ".wat-crystal-surface"]) {
    assert.ok(css.includes(token), "élément de charte absent : " + token);
  }
});

test("le build conserve un artefact web après vérification de Firebase staging", () => {
  const verification = workflow.indexOf("grep -Fq");
  const artifact = workflow.indexOf("name: wat-connect-web-staging");
  const sync = workflow.indexOf("npx cap sync android");
  assert.ok(verification >= 0 && artifact > verification && sync > artifact);
  assert.match(workflow, /name: wat-connect-web-staging\s+path: web-dist\/\s+if-no-files-found: error/);
});

test("la preuve Android associe l’APK de recette à son commit et aux certificats de signature", () => {
  const gitSha = "f".repeat(40);
  const applicationId = "org.wafaalturath.watconnect.staging";
  const signature = "5a".repeat(32);
  const apk = Buffer.from("Paquet fictif");
  const badging = `package: name='${applicationId}' versionCode='1'\napplication-debuggable\n`;
  const signatures = `Signer #1 certificate SHA-256 digest: ${signature.toUpperCase()}\r\n` +
    "Signer #1 public key SHA-256 digest: " + "b".repeat(64);
  assert.deepEqual(androidStagingBuildProof({ gitSha, badging, signatures, apk }), {
    gitSha, applicationId, buildType: "debug", apkSha256: createHash("sha256").update(apk).digest("hex"),
    signingCertificateSha256: [signature]
  });
  assert.throws(() => androidStagingBuildProof({ gitSha, badging: badging.replace(".staging", ""), signatures, apk }));
  assert.throws(() => androidStagingBuildProof({ gitSha, badging: badging.replace("application-debuggable", ""), signatures, apk }));
  assert.throws(() => androidStagingBuildProof({ gitSha, badging, signatures: "Sans signature", apk }));
  assert.match(workflow, /apksigner" verify --print-certs/);
  assert.match(workflow, /name: wat-connect-android-staging-debug-apk[\s\S]+path: \|[\s\S]+wat-android-staging-proof\.json/);
});

test("la relance Android est bornée à une nouvelle tentative après 429 de Maven Central", () => {
  const build = workflow.slice(workflow.indexOf("      - name: Construire l'APK de test"),
    workflow.indexOf("      - name: Vérifier l'identifiant isolé de l'APK"));
  assert.match(build, /shell: bash/);
  assert.match(build, /if ! grep -Eq .*repo\\\.maven\\\.apache\\\.org.*Received status code 429/);
  assert.match(build, /sleep 30\r?\n\s+\.\/gradlew --no-daemon assembleDebug/);
  assert.equal([...build.matchAll(/\.\/gradlew --no-daemon assembleDebug/g)].length, 2);
});
