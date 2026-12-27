import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const init = fs.readFileSync("firebase-init.js", "utf8");

const nour = fs.readFileSync("nour-al-hidaya.html", "utf8");
const start = nour.indexOf("const queueFlushes = new Map();");
const end = nour.indexOf("const progressQueueKey", start);
const localLocks = { request: (_key, run) => run() };
const createFlusher = (navigator = { locks: localLocks }) =>
  vm.runInNewContext(nour.slice(start, end) + "\nflushQueuedWrites", { navigator });

test("une écriture confirmée ne supprime pas une mise à jour saisie pendant la synchronisation", async () => {
  const flush = createFlusher();
  let items = [{recordId:"reflection_1",value:"première note"}];
  let confirm;
  const sent = [];
  const options = {
    key:"learning:learner",
    isActive:()=>true,
    read:()=>items.slice(),
    save:next=>{items=Array.from(next)},
    send:item=>{
      sent.push(item.value);
      if(sent.length===1)return new Promise(resolve=>{confirm=resolve});
    },
    onError:assert.fail
  };
  const first=flush(options);
  items=[{recordId:"reflection_1",value:"nouvelle note"},{recordId:"practice_2",value:"exercice"}];
  const second=flush(options);
  assert.deepEqual(sent,["première note"]);
  confirm();
  assert.equal(await first,1);
  assert.equal(await second,2);
  assert.deepEqual(sent,["première note","nouvelle note","exercice"]);
  assert.deepEqual(items,[]);
});

test("sans mécanisme inter-onglets la file est conservée sans tentative d’envoi", async () => {
  const flush = createFlusher({});
  const items = [{ recordId: "reflection_1", value: "saisie conservée" }];
  const errors = [];
  const options = {
    key: "learning:learner",
    isActive: () => true,
    read: () => items.slice(),
    save: () => assert.fail("La file doit rester intacte"),
    send: () => assert.fail("L’envoi exige une coordination inter-onglets"),
    onError: error => errors.push(error.message)
  };
  assert.equal(await flush(options), 0);
  assert.match(errors[0], /Les écritures restent en attente/);
  assert.equal(items.length, 1);
});

test("les anciennes saisies Nour obtiennent un identifiant stable avant la première transaction de recette", async () => {
  const source = nour.slice(start, nour.indexOf("function readProgressQueue", start));
  const config = { environment: "production", projectId: "wat-connect" };
  const api = vm.runInNewContext(source + "\n({nourWriteReceiptsEnabled,prepareNourWriteReceipts})", {
    navigator: { locks: localLocks }, crypto,
    window: { WATFirebase: config, WAT_ENABLE_NOUR_WRITE_RECEIPTS: true }
  });
  assert.equal(api.nourWriteReceiptsEnabled(), false);
  config.environment = "staging";
  config.projectId = "wat-connect-staging";
  assert.equal(api.nourWriteReceiptsEnabled(), true);
  let stored = JSON.stringify([{ lessonId: "1", score: 1, total: 2 }]);
  let saves = 0;
  const prepare = active => api.prepareNourWriteReceipts("fictif", () => JSON.parse(stored),
    next => { stored = JSON.stringify(next); saves++; }, () => active);
  assert.equal(await prepare(false), false);
  assert.equal(saves, 0);
  assert.equal(await prepare(true), true);
  const original = stored;
  assert.match(JSON.parse(original)[0].operationId, /^[a-f0-9-]{36}$/);
  assert.equal(await prepare(true), true);
  assert.equal(stored, original);
  assert.equal(saves, 1);
});

test("un refus et un changement de session laissent les écritures à reprendre", async () => {
  const flush = createFlusher();
  let active=true;
  let items=[{lessonId:"1"},{lessonId:"2"},{lessonId:"3"}];
  const sent=[];
  const errors=[];
  const options={
    key:"progress:learner",
    isActive:()=>active,
    read:()=>items.slice(),
    save:next=>{items=Array.from(next)},
    send:async item=>{
      sent.push(item.lessonId);
      if(item.lessonId==="1")throw Error("hors réseau");
      active=false;
    },
    onError:error=>errors.push(error.message)
  };
  assert.equal(await flush(options),0);
  assert.deepEqual(sent,["1","2"]);
  assert.deepEqual(errors,["hors réseau"]);
  assert.deepEqual(items.map(item=>item.lessonId),["1","2","3"]);
  active=true;
  assert.equal(await flush({...options, send:async()=>{}}),3);
  assert.deepEqual(items,[]);
});

test("les modules opérationnels activent le cache Firestore hors connexion multi-onglets", () => {
  assert.match(init, /db\.enablePersistence\(\{\s*synchronizeTabs:\s*true\s*\}\)/);
  assert.doesNotMatch(init, /club-khuddam-inscription\.html/);
  assert.match(init, /persistenceReady/);
  assert.match(init, /persistenceEnabled/);
});

test("les écritures en attente sont synchronisées avant l'effacement du cache à la déconnexion", () => {
  const wait = /await awaitSignOutStep\(db\.waitForPendingWrites\(\), "wat\/logout-pending-writes"/.exec(init);
  const terminate = /await db\.terminate\(\)/.exec(init);
  const purge = /await db\.clearPersistence\(\)/.exec(init);
  const signOut = /await window\.firebase\.auth\(\)\.signOut\(\)/.exec(init);
  assert.ok(wait && terminate && purge && signOut);
  assert.ok(wait.index < terminate.index && terminate.index < purge.index && purge.index < signOut.index);
  assert.match(init, /Promise\.race\(\[promise, deadline\]\)/);
  assert.match(init, /Reconnectez-vous pour synchroniser les modifications en attente/);
});

test("les écrans Projets, Activités et Club attendent l'initialisation du cache avant lecture", () => {
  for (const file of ["index.html", "activites.html", "projets.html", "club-khuddam.html"]) {
    const html = fs.readFileSync(file, "utf8");
    assert.match(html, /await WATFirebase\.persistenceReady/, file);
    assert.match(html, /WATFirebase\.signOutSafely\(\)/, file);
  }
});

test("le message hors connexion distingue le cache disponible du mode non pris en charge", () => {
  assert.match(init, /données déjà consultées restent disponibles/);
  assert.match(init, /seront synchronisées au retour du réseau/);
  assert.match(init, /cache hors connexion n'est pas disponible/);
});


test("deux onglets coordonnent l’envoi d’une même file quand Web Locks est disponible", async () => {
  const locks = new Map();
  const navigator = {
    locks: {
      request(name, callback) {
        const previous = locks.get(name) ?? Promise.resolve();
        const pending = previous.then(callback, callback);
        locks.set(name, pending);
        return pending;
      }
    }
  };
  const firstTab = createFlusher(navigator);
  const secondTab = createFlusher(navigator);
  let items = [{ lessonId: "1" }];
  const sent = [];
  let confirm;
  let started;
  const firstSend = new Promise(resolve => { started = resolve; });
  const options = {
    key: "progress:learner",
    isActive: () => true,
    read: () => items.slice(),
    save: next => { items = Array.from(next); },
    send: item => {
      sent.push(item.lessonId);
      return new Promise(resolve => {
        confirm = resolve;
        started();
      });
    },
    onError: assert.fail
  };
  const first = firstTab(options);
  await firstSend;
  const second = secondTab({ ...options, send: item => { sent.push(item.lessonId); } });
  await Promise.resolve();
  assert.deepEqual(sent, ["1"]);
  confirm();
  assert.deepEqual(await Promise.all([first, second]), [1, 0]);
  assert.deepEqual(sent, ["1"]);
  assert.deepEqual(items, []);
});

test("les deux onglets sérialisent les mutations locales sans attendre l’envoi réseau", async () => {
  const pendingLocks = new Map();
  const locks = {
    request(name, callback) {
      const pending = (pendingLocks.get(name) ?? Promise.resolve()).then(callback);
      pendingLocks.set(name, pending);
      return pending;
    }
  };
  const stored = new Map();
  const localStorage = { getItem: key => stored.get(key) ?? null, setItem: (key, value) => stored.set(key, value) };
  const code = nour.slice(start, nour.indexOf("/* ---------- authentification Firebase", start));
  const makeTab = () => vm.runInNewContext(code + "\n({queueAndSyncProgress,flushQueuedWrites})", {
    navigator: { locks, onLine: false }, localStorage, firebaseAuthGeneration: 1,
    isCurrentFirebaseSession: () => true, toast: assert.fail
  });
  const first = makeTab();
  const second = makeTab();
  const key = "nh_progress_queue_learner";
  const read = () => JSON.parse(stored.get(key) ?? "[]");
  await first.queueAndSyncProgress("learner", "1", 1, 2);
  let confirm;
  let startSend;
  const sending = new Promise(resolve => { startSend = resolve; });
  const flush = first.flushQueuedWrites({
    key, isActive: () => true, read, save: items => stored.set(key, JSON.stringify(items)), onError: assert.fail,
    send: () => new Promise(resolve => { confirm = resolve; startSend(); })
  });
  await sending;
  let releaseMutation;
  const held = locks.request("wat:nour:outbox-mutation:" + key,
    () => new Promise(resolve => { releaseMutation = resolve; }));
  await Promise.resolve();
  const enqueue = second.queueAndSyncProgress("learner", "2", 2, 2);
  assert.deepEqual(read().map(item => item.lessonId), ["1"]);
  releaseMutation();
  await held;
  await enqueue;
  assert.deepEqual(read().map(item => item.lessonId), ["1", "2"]);
  confirm();
  assert.equal(await flush, 1);
  assert.deepEqual(read().map(item => item.lessonId), ["2"]);
});

test("un échec de confirmation locale ne compte pas l’écriture et interrompt l’envoi", async () => {
  const flush = createFlusher();
  const items = [{ lessonId: "1" }, { lessonId: "2" }];
  const sent = [];
  const errors = [];
  const count = await flush({
    key: "progress:learner",
    isActive: () => true,
    read: () => items.slice(),
    save: () => { throw Error("stockage indisponible"); },
    send: async item => sent.push(item.lessonId),
    onError: error => errors.push(error.message),
  });
  assert.equal(count, 0);
  assert.deepEqual(sent, ["1"]);
  assert.deepEqual(errors, ["stockage indisponible"]);
  assert.equal(items.length, 2);
});

test("les files Nour isolent les entrées locales illisibles et gardent les éléments valides", () => {
  const readerSource = ["function readStoredQueue", "const progressQueueKey", "function readProgressQueue",
    "const learningQueueKey", "function readLearningQueue"].map(marker => {
    const offset = nour.indexOf(marker);
    assert.notEqual(offset, -1);
    const end = nour.indexOf(marker.startsWith("const") ? "\n" : "\n}", offset);
    return nour.slice(offset, end + (marker.startsWith("const") ? 0 : 2));
  }).join("\n");
  const storage = new Map();
  const { readProgressQueue, readLearningQueue } = vm.runInNewContext(
    readerSource + "\n({ readProgressQueue, readLearningQueue })",
    { localStorage: { getItem: key => storage.get(key) } },
  );
  const progress = { lessonId: 1, score: 2, total: 3 };
  const learning = { recordId: "reflection_1", data: { kind: "reflection", value: "" } };
  storage.set("nh_progress_queue_learner", JSON.stringify([null, {}, progress]));
  storage.set("nh_learning_queue_learner", JSON.stringify([null, { recordId: "bad", data: [] }, learning]));
  assert.deepEqual(JSON.parse(JSON.stringify(readProgressQueue("learner"))), [progress]);
  assert.deepEqual(JSON.parse(JSON.stringify(readLearningQueue("learner"))), [learning]);
  storage.set("nh_progress_queue_learner", "{}");
  storage.set("nh_learning_queue_learner", "[");
  assert.equal(readProgressQueue("learner").length, 0);
  assert.equal(readLearningQueue("learner").length, 0);
});

test("Nour signale un refus du stockage local pour les deux files", async () => {
  const messages = [];
  const queues = vm.runInNewContext(
    nour.slice(start, nour.indexOf("/* ---------- authentification Firebase", start)) +
      "\n({queueAndSyncProgress,queueAndSyncLearning})",
    {
      localStorage: {
        getItem: () => "[]",
        setItem: () => { throw Error("quota"); }
      },
      toast: message => messages.push(message),
      firebaseAuthGeneration: 0, isCurrentFirebaseSession: () => true,
      console: { error() {} }
    }
  );
  await queues.queueAndSyncProgress("learner", "1", 1, 2);
  await queues.queueAndSyncLearning("learner", "reflection_1", { value: "test" });
  assert.equal(messages.length, 2);
  assert.ok(messages.every(message => /file de synchronisation/.test(message)));
});

test("Nour garde la saisie antérieure au quota jusqu’au retour du bon compte et de l’espace", async () => {
  const saved = new Map();
  const notices = [];
  const writes = [];
  const navigator = { onLine: false, locks: localLocks };
  let currentAccount = "compte-a";
  let generation = 1;
  let saturated = false;
  const storage = {
    getItem: key => saved.get(key) ?? null,
    setItem(key, value) {
      if (saturated) throw new DOMException("Stockage plein", "QuotaExceededError");
      saved.set(key, value);
    }
  };
  const WATFirebase = {
    ready: true,
    db: {
      collection: name => ({ doc: uid => ({
        collection: kind => ({ doc: id => ({
          async set(data) { writes.push({ path: [name, uid, kind, id].join("/"), score: data.score }); }
        }) })
      }) })
    }
  };
  const queues = vm.runInNewContext(
    nour.slice(start, nour.indexOf("/* ---------- authentification Firebase", start)) +
      "\n({queueAndSyncProgress,syncPendingProgress})",
    {
      localStorage: storage, navigator, window: { WATFirebase }, WATFirebase,
      get firebaseAuthGeneration() { return generation; },
      isCurrentFirebaseSession: (uid, revision) => uid === currentAccount && revision === generation,
      firebase: { firestore: { FieldValue: { serverTimestamp: () => "horodatage-fictif" } } },
      toast: message => notices.push(message), console: { error() {} }
    }
  );
  await queues.queueAndSyncProgress("compte-a", "1", 1, 2);
  const initialQueue = saved.get("nh_progress_queue_compte-a");
  assert.ok(initialQueue);
  saturated = true;
  await queues.queueAndSyncProgress("compte-a", "2", 2, 2);
  assert.equal(saved.get("nh_progress_queue_compte-a"), initialQueue);
  assert.equal(notices.length, 1);
  assert.match(notices[0], /Impossible de mettre le résultat en file/);
  currentAccount = "compte-b";
  generation = 2;
  navigator.onLine = true;
  assert.equal(await queues.syncPendingProgress("compte-a", 1), 0);
  assert.equal(await queues.syncPendingProgress("compte-b", 2), 0);
  assert.deepEqual(writes, []);
  saturated = false;
  currentAccount = "compte-a";
  generation = 3;
  assert.equal(await queues.syncPendingProgress("compte-a", 3), 1);
  assert.equal(await queues.syncPendingProgress("compte-a", 3), 0);
  assert.deepEqual(writes, [{ path: "users/compte-a/progress/1", score: 1 }]);
});

test("Nour préserve les deux files quand leur lecture échoue avant une mise en file", () => {
  const queues = vm.runInNewContext(
    nour.slice(start, nour.indexOf("/* ---------- authentification Firebase", start)) +
      "\n({enqueueProgress,enqueueLearning})",
    {
      localStorage: {
        getItem: () => { throw Error("lecture temporairement indisponible"); },
        setItem: () => assert.fail("Une file inaccessible ne doit pas être écrasée"),
      },
      console: { error() {} }
    }
  );
  assert.equal(queues.enqueueProgress("learner", "1", 1, 2), false);
  assert.equal(queues.enqueueLearning("learner", "reflection_1", { value: "test" }), false);
});

test("une lecture impossible après confirmation conserve la file et ne compte aucun retrait", async () => {
  const items = [{ lessonId: "1" }, { lessonId: "2" }];
  const sent = [];
  const errors = [];
  let reads = 0;
  const count = await createFlusher()({
    key: "progress:learner",
    isActive: () => true,
    read: () => {
      if (++reads === 3) throw Error("lecture temporairement indisponible");
      return items;
    },
    save: () => assert.fail("La file doit rester intacte"),
    send: async item => sent.push(item.lessonId),
    onError: error => errors.push(error.message),
    onConfirmed: () => assert.fail("Aucun retrait local confirmé")
  });
  assert.equal(count, 0);
  assert.deepEqual(sent, ["1"]);
  assert.deepEqual(errors, ["lecture temporairement indisponible"]);
  assert.equal(items.length, 2);
});

test("les deux files préservent le stockage corrompu puis acceptent une reprise après récupération", () => {
  const stored = new Map();
  const queues = vm.runInNewContext(
    nour.slice(start, nour.indexOf("/* ---------- authentification Firebase", start)) +
      "\n({enqueueProgress,enqueueLearning})",
    {
      localStorage: {
        getItem: key => stored.get(key),
        setItem: (key, value) => stored.set(key, value)
      },
      console: { error() {} }
    }
  );
  const progress = { lessonId: "1", score: 1, total: 2 };
  const learning = { recordId: "reflection_1", data: { kind: "reflection", value: "ancienne" } };
  for (const [key, existing, enqueue] of [
    ["nh_progress_queue_learner", progress, () => queues.enqueueProgress("learner", "2", 2, 2)],
    ["nh_learning_queue_learner", learning, () => queues.enqueueLearning("learner", "reflection_2", { value: "nouvelle" })]
  ]) {
    for (const raw of ["", "[", "{}", JSON.stringify([existing, null])]) {
      stored.set(key, raw);
      assert.equal(enqueue(), false);
      assert.equal(stored.get(key), raw);
    }
    stored.set(key, JSON.stringify([existing]));
    assert.equal(enqueue(), true);
    const entries = JSON.parse(stored.get(key));
    assert.equal(entries.length, 2);
    assert.deepEqual(entries[0], existing);
  }
});

test("un devoir Nour reste en attente jusqu’à la confirmation de son envoi", async () => {
  const stored = new Map();
  const state = { subs: [] };
  const confirmations = [];
  const navigator = { onLine: false, locks: localLocks };
  const user = { emailVerified: true };
  const firebase = {
    ready: true,
    auth: { currentUser: user },
    db: {
      collection() { return this; },
      doc() { return this; },
      set() { return new Promise(resolve => { confirmations.push(resolve); }); }
    }
  };
  const queues = vm.runInNewContext(
    nour.slice(start, nour.indexOf("/* ---------- authentification Firebase", start)) +
      "\n({queueAndSyncLearning,syncPendingLearning})",
    {
      S: state,
      navigator,
      localStorage: { getItem: key => stored.get(key), setItem: (key, value) => stored.set(key, value) },
      window: { WATFirebase: firebase },
      WATFirebase: firebase,
      firebase: { firestore: { FieldValue: { serverTimestamp() {} } } },
      firebaseAuthGeneration: 0,
      isCurrentFirebaseSession: () => true,
      render() {},
      console
    }
  );

  const data = { kind: "submission", itemId: "1", value: "devoir", date: "2026-11-24" };
  await queues.queueAndSyncLearning("learner", "submission_1", data);
  assert.equal(state.subs[0].pending, true);
  navigator.onLine = true;
  const flush = queues.syncPendingLearning("learner");
  assert.equal(state.subs[0].pending, true);
  const edited = queues.queueAndSyncLearning("learner", "submission_1", {
    ...data, value: "devoir modifié"
  });
  confirmations.shift()();
  assert.equal(await flush, 1);
  assert.equal(state.subs[0].text, "devoir modifié");
  assert.equal(state.subs[0].pending, true);
  assert.equal(confirmations.length, 1);
  confirmations.shift()();
  await edited;
  assert.equal(state.subs[0].text, "devoir modifié");
  assert.equal(state.subs[0].pending, false);
});

test("la reprise restaure un devoir local même si la lecture distante échoue", async () => {
  const state = { subs: [] };
  const user = { emailVerified: true };
  const firebase = {
    ready: true,
    auth: { currentUser: user },
    db: {
      collection() { return this; },
      doc() { return this; },
      async get() { throw Error("cache distant indisponible"); }
    }
  };
  const load = vm.runInNewContext(
    nour.slice(start, nour.indexOf("/* ---------- authentification Firebase", start)) +
      "\nloadFirebaseLearning",
    {
      S: state,
      WATFirebase: firebase,
      localStorage: { getItem: () => JSON.stringify([{
        recordId: "submission_1",
        data: { kind: "submission", itemId: "1", value: "test", date: "2026-11-24" }
      }]) },
      isCurrentFirebaseSession: () => true,
      firebaseAuthGeneration: 0
    }
  );
  await assert.rejects(load("learner"), /cache distant indisponible/);
  assert.equal(state.subs[0].text, "test");
  assert.equal(state.subs[0].pending, true);
});

test("la reprise restaure un résultat de quiz avant une lecture distante indisponible", async () => {
  const state = { done: {} };
  const db = {
    collection() { return this; },
    doc() { return this; },
    async get() { throw Error("cache distant indisponible"); }
  };
  const load = vm.runInNewContext(
    nour.slice(start, nour.indexOf("/* ---------- authentification Firebase", start)) +
      "\nloadFirebaseProgress",
    {
      S: state,
      AVAIL: [1],
      WATFirebase: { db },
      localStorage: { getItem: () => JSON.stringify([{ lessonId: "1", score: 2, total: 3 }]) },
      isCurrentFirebaseSession: () => true,
      firebaseAuthGeneration: 0
    }
  );
  await assert.rejects(load("learner"), /cache distant indisponible/);
  assert.equal(state.done.learner[1].s, 2);
  assert.equal(state.done.learner[1].t, 3);
});

test("une lecture distante refusée ne bloque pas l’envoi des files au démarrage en ligne", async () => {
  const stored = new Map([
    ["nh_progress_queue_learner", JSON.stringify([{ lessonId: "1", score: 2, total: 3 }])],
    ["nh_learning_queue_learner", JSON.stringify([{ recordId: "reflection_1",
      data: { kind: "reflection", itemId: "1", value: "test" } }])]
  ]);
  const sent = [];
  const db = {
    collection() { return this; },
    doc() { return this; },
    async get() { throw Error("lecture indisponible"); },
    async set(data) { sent.push(data); }
  };
  const WATFirebase = { ready: true, auth: { currentUser: { emailVerified: true } }, db };
  const app = vm.runInNewContext(
    nour.slice(start, nour.indexOf("/* ---------- authentification Firebase", start)) +
      "\n({loadFirebaseProgress,loadFirebaseLearning})",
    {
      S: { done: {}, reflect: {} }, AVAIL: [1], render() {},
      window: { WATFirebase }, WATFirebase, navigator: { onLine: true, locks: localLocks },
      localStorage: { getItem: key => stored.get(key), setItem: (key, value) => stored.set(key, value) },
      firebase: { firestore: { FieldValue: { serverTimestamp() {} } } },
      isCurrentFirebaseSession: () => true, firebaseAuthGeneration: 0, console
    }
  );
  await assert.rejects(app.loadFirebaseProgress("learner"), /lecture indisponible/);
  await assert.rejects(app.loadFirebaseLearning("learner"), /lecture indisponible/);
  assert.equal(sent.length, 2);
  assert.equal(stored.get("nh_progress_queue_learner"), "[]");
  assert.equal(stored.get("nh_learning_queue_learner"), "[]");
});

test("DS003-A : le HTML historique réapplique la réflexion locale après récupération du stockage", async () => {
  const uid = "learner";
  const latest = { kind: "reflection", itemId: "1", value: "nouveau" };
  let stored = JSON.stringify([{ recordId: "reflection_1", data: latest }]);
  let reads = 0;
  const writes = [];
  const state = { reflect: {} };
  const db = {
    collection() { return this; },
    doc() { return this; },
    async get() {
      return [{ data: () => ({ ...latest, value: "ancien" }) }];
    },
    async set(data) { writes.push(data.value); }
  };
  const WATFirebase = { ready: true, auth: { currentUser: { emailVerified: true } }, db };
  const load = vm.runInNewContext(
    nour.slice(start, nour.indexOf("/* ---------- authentification Firebase", start)) +
      "\nloadFirebaseLearning",
    {
      S: state, window: { WATFirebase }, WATFirebase, navigator: { onLine: true, locks: localLocks }, render() {},
      localStorage: {
        getItem() {
          if (++reads <= 2) throw Error("lecture temporairement indisponible");
          return stored;
        },
        setItem(_key, value) { stored = value; }
      },
      firebase: { firestore: { FieldValue: { serverTimestamp() {} } } },
      isCurrentFirebaseSession: () => true, firebaseAuthGeneration: 0, console
    }
  );
  assert.equal(await load(uid), true);
  assert.deepEqual(writes, ["nouveau"]);
  assert.equal(stored, "[]");
  assert.equal(state.reflect[uid + ":1"], "nouveau");
});

test("DS003-A : une progression confirmée pendant une lecture est relue même si la file redevient identique", async () => {
  const state = { done: {} };
  let stored = "[]";
  const delayed = Promise.withResolvers();
  const reads = [];
  let written;
  const db = {
    collection() { return this; },
    doc() { return this; },
    get(options) {
      reads.push(options?.source);
      return options ? Promise.resolve([{ id: "1", data: () => written }]) : delayed.promise;
    },
    async set(data) { written = data; }
  };
  const WATFirebase = { ready: true, auth: { currentUser: { emailVerified: true } }, db };
  const layer = vm.runInNewContext(
    nour.slice(start, nour.indexOf("/* ---------- authentification Firebase", start)) +
      "\n({loadFirebaseProgress,queueAndSyncProgress})",
    {
      S: state, AVAIL: [1], window: { WATFirebase }, WATFirebase, navigator: { onLine: true, locks: localLocks },
      localStorage: { getItem: () => stored, setItem: (_key, value) => { stored = value; } },
      firebase: { firestore: { FieldValue: { serverTimestamp() {} } } },
      isCurrentFirebaseSession: () => true, firebaseAuthGeneration: 0, console
    }
  );
  const loading = layer.loadFirebaseProgress("learner");
  await layer.queueAndSyncProgress("learner", "1", 3, 3);
  assert.equal(stored, "[]");
  delayed.resolve([{ id: "1", data: () => ({ score: 1, total: 3 }) }]);
  assert.equal(await loading, true);
  assert.deepEqual(reads, [undefined, "server"]);
  assert.equal(state.done.learner[1].s, 3);
});

test("DS003-A : une saisie confirmée dans un autre onglet écarte la lecture pédagogique antérieure", async () => {
  const latest = { kind: "reflection", itemId: "1", value: "texte confirmé" };
  const state = { reflect: {} };
  const delayed = Promise.withResolvers();
  const reads = [];
  let stored = JSON.stringify([{ recordId: "reflection_1", data: latest }]);
  let written;
  const db = {
    collection() { return this; },
    doc() { return this; },
    get(options) {
      reads.push(options?.source);
      return options ? Promise.resolve([{ data: () => written }]) : delayed.promise;
    },
    async set(data) { written = data; }
  };
  const WATFirebase = { ready: true, auth: { currentUser: { emailVerified: true } }, db };
  const context = S => ({
    S, window: { WATFirebase }, WATFirebase, navigator: { onLine: true, locks: localLocks }, render() {},
    localStorage: { getItem: () => stored, setItem: (_key, value) => { stored = value; } },
    firebase: { firestore: { FieldValue: { serverTimestamp() {} } } },
    isCurrentFirebaseSession: () => true, firebaseAuthGeneration: 0, console
  });
  const code = nour.slice(start, nour.indexOf("/* ---------- authentification Firebase", start));
  const load = vm.runInNewContext(code + "\nloadFirebaseLearning", context(state));
  const send = vm.runInNewContext(code + "\nsyncPendingLearning", context({ reflect: {} }));
  const loading = load("learner");
  assert.equal(await send("learner"), 1);
  assert.equal(stored, "[]");
  delayed.resolve([{ data: () => ({ ...latest, value: "ancien texte" }) }]);
  assert.equal(await loading, true);
  assert.deepEqual(reads, [undefined, "server"]);
  assert.equal(state.reflect["learner:1"], "texte confirmé");
});

test("un chargement de progression lent ne bloque pas la reprise des saisies pédagogiques", async () => {
  const startEntry = nour.indexOf("async function enterFirebaseUser");
  const user = { uid: "learner", emailVerified: true, async reload() {} };
  const started = [];
  let finishProgress;
  const entered = vm.runInNewContext(
    nour.slice(startEntry, nour.indexOf("/* ---------- actions", startEntry)) + "\nenterFirebaseUser",
    {
      WATFirebase: {
        auth: { currentUser: user },
        db: { collection() { return this; }, doc() { return this; },
          async get() { return { exists: true, data: () => ({ role: "apprenant" }) }; } }
      },
      S: { done: {} }, R: {}, learner: () => ({}),
      isCurrentFirebaseSession: () => true,
      loadFirebaseProgress: () => new Promise(resolve => {
        started.push("progress");
        finishProgress = resolve;
      }),
      loadFirebaseLearning: async () => { started.push("learning"); },
      save() {}, render() {}, console
    }
  )(user, 0);

  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(started, ["progress", "learning"]);
  finishProgress();
  assert.equal(await entered, true);
});

test("une réponse de l’ancienne session est ignorée après reconnexion du même compte", async () => {
  let generation = 1;
  const reads = [];
  const state = { done: {}, reflect: {} };
  const WATFirebase = { db: {
    collection() { return this; },
    doc() { return this; },
    get() { return new Promise(resolve => reads.push(resolve)); }
  } };
  const app = vm.runInNewContext(
    nour.slice(start, nour.indexOf("/* ---------- authentification Firebase", start)) +
      "\n({loadFirebaseProgress,loadFirebaseLearning})",
    {
      S: state, AVAIL: [1], WATFirebase,
      localStorage: { getItem: () => "[]" },
      isCurrentFirebaseSession: (uid, requested) => uid === "learner" && requested === generation
    }
  );

  const pending = [app.loadFirebaseProgress("learner", 1), app.loadFirebaseLearning("learner", 1)];
  assert.equal(reads.length, 2);
  generation = 2;
  for (const resolve of reads) {
    resolve({ forEach() { assert.fail("Ancienne réponse appliquée à la nouvelle session"); } });
  }
  assert.deepEqual(await Promise.all(pending), [false, false]);
  assert.equal(state.done.learner[1], undefined);
  assert.deepEqual(state.reflect, {});
});


import {writeNourWithReceipt} from "../lib/wat-nour-write-receipt.mjs";

test("Nour • une déconnexion pendant la relecture du reçu masque la note courante", async () => {
  let active=true, receipt;
  const db={
    collection:()=>db, doc:id=>id==="learner"?db:id,
    runTransaction:run=>run({
      set(id,data){if(id!=="reflection_1")receipt=data},
      async get(id){
        if(id==="reflection_1"){
          active=false;
          return {exists:true,data:()=>assert.fail("lecture après déconnexion")};
        }
        return {exists:!!receipt,data:()=>receipt};
      }
    })
  };
  const save=()=>writeNourWithReceipt({db,uid:"learner",collection:"learning",
    recordId:"reflection_1",operationId:"11111111-1111-4111-8111-111111111111",
    data:{value:"test"},serverTimestamp:()=>1,isCurrent:()=>active});
  assert.equal((await save()).replayed,false);
  await assert.rejects(save,/Session Nour modifiée/);
});
