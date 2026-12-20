import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const source = fs.readFileSync("firebase-init.js", "utf8");

function createFirebaseHarness({ online = true, clearPersistence = async () => {}, enablePersistence = async () => {},
  waitForPendingWrites = async () => {}, page = "administration.html", hostname = "example.org",
  environment = undefined, existingOptions, timer = setTimeout } = {}) {
  const calls = [];
  const auth = {
    signOut: async () => { calls.push("auth.signOut"); }
  };
  const db = {
    enablePersistence: async () => { calls.push("enablePersistence"); return enablePersistence(); },
    waitForPendingWrites: async () => { calls.push("waitForPendingWrites"); return waitForPendingWrites(); },
    terminate: async () => { calls.push("terminate"); },
    clearPersistence: async () => { calls.push("clearPersistence"); return clearPersistence(); }
  };
  const firebase = {
    apps: existingOptions ? [{ options: existingOptions }] : [],
    initializeApp: (options) => {
      const app = { options };
      firebase.apps.push(app);
      return app;
    },
    app: () => firebase.apps[0],
    auth: () => auth,
    firestore: () => db
  };
  const window = {
    firebase,
    ...(environment ? { WAT_FIREBASE_ENV: environment } : {}),
    location: {
      pathname: "/" + page,
      hostname,
      assign: (url) => calls.push("navigate:" + url)
    }
  };
  const document = {
    readyState: "complete",
    body: null,
    getElementById: () => null
  };
  const network = { onLine: online };
  vm.runInNewContext(source, {
    window,
    document,
    navigator: network,
    console, setTimeout: timer, clearTimeout
  });
  return { wat: window.WATFirebase, calls, network };
}

test("le staging refuse une application Firebase préinitialisée avec un autre service", async () => {
  const current = createFirebaseHarness({ environment: "staging", page: "finance.html" });
  const options = current.wat.app.options;
  for (const [key, value] of Object.entries({
    projectId: "wat-connect",
    authDomain: "wat-connect.firebaseapp.com",
    storageBucket: "wat-connect.firebasestorage.app"
  })) {
    const mismatch = createFirebaseHarness({
      environment: "staging", existingOptions: { ...options, [key]: value }
    });
    assert.equal(mismatch.wat.ready, false, key);
    assert.deepEqual(mismatch.calls, []);
  }
  const acceptable = createFirebaseHarness({ environment: "staging", existingOptions: options });
  assert.equal(await acceptable.wat.persistenceReady, true);
  assert.equal(acceptable.wat.app.options, options);
});

test("une erreur d'effacement du cache (ex. autre onglet actif) bloque la déconnexion", async () => {
  const harness = createFirebaseHarness({
    clearPersistence: async () => {
      const error = new Error("Firestore persistence is still active in another tab");
      error.code = "failed-precondition";
      throw error;
    }
  });

  await harness.wat.persistenceReady;
  await assert.rejects(harness.wat.signOutSafely(), /Fermez les autres onglets/);
  assert.deepEqual(harness.calls, [
    "enablePersistence",
    "waitForPendingWrites",
    "terminate",
    "clearPersistence"
  ]);
  assert.equal(harness.calls.includes("auth.signOut"), false);
  assert.equal(harness.calls.some(call => call.startsWith("navigate:")), false);
});

test("hors connexion, la déconnexion refuse de purger un cache avec persistance active", async () => {
  const harness = createFirebaseHarness({ online: false });
  await harness.wat.persistenceReady;

  await assert.rejects(harness.wat.signOutSafely(), /Reconnectez-vous/);
  assert.deepEqual(harness.calls, ["enablePersistence"]);
  assert.equal(harness.calls.includes("auth.signOut"), false);
});

test("le Club préserve ses écritures en mémoire lorsque le cache persistant est indisponible", async () => {
  let confirm;
  let start;
  const started = new Promise(resolve => { start = resolve; });
  const waiting = new Promise(resolve => { confirm = resolve; });
  const harness = createFirebaseHarness({
    page: "club-khuddam.html",
    online: false,
    enablePersistence: async () => { throw new Error("Cache indisponible"); },
    waitForPendingWrites: () => {
      start();
      return waiting;
    }
  });
  assert.equal(await harness.wat.persistenceReady, false);
  await assert.rejects(harness.wat.signOutSafely(), /Reconnectez-vous/);
  assert.deepEqual(harness.calls, ["enablePersistence"]);
  harness.network.onLine = true;
  const signOut = harness.wat.signOutSafely();
  await started;
  assert.deepEqual(harness.calls, ["enablePersistence", "waitForPendingWrites"]);
  confirm();
  await signOut;
  assert.deepEqual(harness.calls, [
    "enablePersistence", "waitForPendingWrites", "auth.signOut", "navigate:index.html"
  ]);
});

test("une déconnexion immédiate attend l’initialisation du cache et regroupe les appels concurrents", async () => {
  let enable;
  const harness = createFirebaseHarness({enablePersistence:()=>new Promise(resolve=>{enable=resolve})});
  const first=harness.wat.signOutSafely();
  const second=harness.wat.signOutSafely();
  assert.equal(first,second);
  assert.deepEqual(harness.calls,["enablePersistence"]);
  enable();
  await Promise.all([first,second]);
  assert.deepEqual(harness.calls,[
    "enablePersistence","waitForPendingWrites","terminate","clearPersistence","auth.signOut","navigate:index.html"
  ]);
});

test("une nouvelle tentative après un blocage de la purge reprend sur le client Firestore terminé", async () => {
  let attempts=0;
  const harness=createFirebaseHarness({clearPersistence:async()=>{
    if(++attempts===1)throw new Error("another tab is active");
  }});
  await assert.rejects(harness.wat.signOutSafely(),/another tab is active/);
  await harness.wat.signOutSafely();
  assert.deepEqual(harness.calls,[
    "enablePersistence","waitForPendingWrites","terminate","clearPersistence","clearPersistence","auth.signOut","navigate:index.html"
  ]);
});


test("l'application Android et les domaines ordinaires utilisent uniquement Firebase production", async () => {
  const android = createFirebaseHarness({ hostname: "localhost" });
  await android.wat.persistenceReady;
  assert.equal(android.wat.projectId, "wat-connect");
  assert.equal(android.wat.environment, "production");

  const website = createFirebaseHarness({ hostname: "wafaalturath.org" });
  await website.wat.persistenceReady;
  assert.equal(website.wat.projectId, "wat-connect");
  assert.equal(website.wat.environment, "production");
});

test("le domaine staging utilise exclusivement le projet Firebase de test", async () => {
  const staging = createFirebaseHarness({
    hostname: "wat-connect-staging.ongwafaalturathinternational.workers.dev"
  });
  await staging.wat.persistenceReady;
  assert.equal(staging.wat.projectId, "wat-connect-staging");
  assert.equal(staging.wat.environment, "staging");
  assert.equal(staging.wat.app.options.projectId, "wat-connect-staging");
});


test("les aperçus Cloudflare de la branche utilisent Firebase staging et non la production", async () => {
  const preview = createFirebaseHarness({
    hostname: "fix-lot8-club-onboarding-and-access-nour-al-hidaya.ongwafaalturathinternational.workers.dev"
  });
  await preview.wat.persistenceReady;
  assert.equal(preview.wat.projectId, "wat-connect-staging");
  assert.equal(preview.wat.environment, "staging");
});


test("un APK Android de test peut cibler Firebase staging sans changer la configuration de production", async () => {
  const androidStaging = createFirebaseHarness({ hostname: "localhost", environment: "staging" });
  await androidStaging.wat.persistenceReady;
  assert.equal(androidStaging.wat.projectId, "wat-connect-staging");
  assert.equal(androidStaging.wat.environment, "staging");
});

test("Finance peut se déconnecter hors ligne sans ouvrir de cache persistant", async () => {
  const harness = createFirebaseHarness({ page: "finance.html", online: false, environment: "staging" });
  assert.equal(await harness.wat.persistenceReady, false);
  assert.equal(harness.wat.persistenceEnabled, false);
  await harness.wat.signOutSafely();
  assert.deepEqual(harness.calls, ["auth.signOut", "navigate:index.html"]);
});


test("une synchronisation bloquée ne purge pas de données et autorise une nouvelle tentative", async () => {
  let attempts=0;
  const harness=createFirebaseHarness({
    timer: callback => setTimeout(callback, 10),
    waitForPendingWrites:()=> ++attempts===1 ? new Promise(()=>{}) : Promise.resolve()
  });
  await harness.wat.persistenceReady;
  await assert.rejects(harness.wat.signOutSafely(), e=>e.code==="wat/logout-pending-writes");
  assert.deepEqual(harness.calls,["enablePersistence","waitForPendingWrites"]);
  await harness.wat.signOutSafely();
  assert.deepEqual(harness.calls,["enablePersistence","waitForPendingWrites","waitForPendingWrites","terminate","clearPersistence","auth.signOut","navigate:index.html"]);
});
test("une initialisation bloquée ne provoque aucune purge ni sortie", async () => {
  const harness=createFirebaseHarness({
    timer: callback => setTimeout(callback, 10),
    enablePersistence:()=>new Promise(()=>{})
  });
  await assert.rejects(harness.wat.signOutSafely(), e=>e.code==="wat/logout-initializing");
  assert.deepEqual(harness.calls,["enablePersistence"]);
});
