import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const html = fs.readFileSync(new URL("../club-khuddam-espace.html", import.meta.url), "utf8");
const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
  .filter(([, attributes]) => !/\bsrc\s*=/.test(attributes))
  .map(([, , source]) => source)
  .filter(source => source.trim());
const confirmed = { fromCache: false, hasPendingWrites: false };

test("l'espace candidat contient un script JavaScript syntaxiquement valide", () => {
  assert.equal(scripts.length, 1);
  assert.doesNotThrow(() => new vm.Script(scripts[0]));
});

test("un changement de session invalide les chargements asynchrones du dossier candidat", () => {
  assert.match(html, /let currentUser = null, authGeneration = 0/);
  assert.match(html, /function isCurrentSession\(user,generation\)/);
  assert.match(html, /authGeneration \+= 1/);
  assert.match(html, /WATFirebase\.auth\.currentUser\?\.uid !== user\.uid/);
  const loader = html.slice(html.indexOf("async function loadAccount"), html.indexOf('$("loginForm")'));
  assert.ok(loader.indexOf("if(WATFirebase.auth.currentUser?.uid !== user.uid)return;") < loader.indexOf("const generation = ++authGeneration;"));
  assert.ok((html.match(/if\(!isCurrentSession\(user,generation\)\)return;/g) || []).length >= 2);
  assert.match(html, /\$\("details"\)\.textContent = ""/);
});

test("le dossier candidat n'est lu qu'après renouvellement du jeton et revalidation de session", () => {
  const tokenRefresh = html.indexOf("await user.getIdToken(true)");
  const documentRead = html.indexOf('WATFirebase.db.collection("volunteerApplications").doc(user.uid)');
  assert.ok(tokenRefresh >= 0 && documentRead > tokenRefresh);
  assert.ok(html.indexOf("if(!isCurrentSession(user,generation))return;", tokenRefresh) < documentRead);
  assert.ok(html.indexOf("if(!isCurrentSession(user,generation))return;", documentRead) > documentRead);
});

test("un statut historique inconnu ne déclenche pas de message de refus", async () => {
  const elements = new Map();
  const candidate = { uid: "candidat-fictif", emailVerified: true, getIdToken: async () => {} };
  let status = "toString";
  const loadAccount = vm.runInNewContext(scripts[0] + "\nloadAccount", {
    document: { getElementById(id) {
      if (!elements.has(id)) elements.set(id, { addEventListener() {} });
      return elements.get(id);
    } },
    window: {},
    WATFirebase: {
      auth: { currentUser: candidate },
      db: { collection: () => ({ doc: () => ({
        get: async () => ({ exists: true, metadata: confirmed, data: () => ({ status }) })
      }) }) }
    }
  });
  await loadAccount(candidate);
  assert.equal(elements.get("status").textContent, "État à confirmer");
  assert.match(elements.get("statusText").textContent, /doit confirmer/);
  status = undefined;
  await loadAccount(candidate);
  assert.equal(elements.get("status").textContent, "État à confirmer");
  status = "refusee";
  await loadAccount(candidate);
  assert.equal(elements.get("status").textContent, "Candidature non retenue");
  assert.match(elements.get("statusText").textContent, /n’a pas été retenue/);
});

test("l’actualisation d’une candidature lit le serveur et efface l’état en cas de perte d’accès", async () => {
  const elements = new Map();
  const candidate = { uid: "membre-fictif", emailVerified: true, getIdToken: async () => {} };
  let revoked = false;
  let metadata = confirmed;
  let reads = 0;
  const load = vm.runInNewContext(scripts[0] + "\nloadAccount", {
    document: { getElementById(id) {
      if (!elements.has(id)) elements.set(id, { addEventListener(event, callback) { this[event] = callback; } });
      return elements.get(id);
    } },
    window: {},
    console: { error() {} },
    WATFirebase: { auth: { currentUser: candidate }, db: { collection: () => ({ doc: () => ({
      async get(options) {
        assert.equal(options.source, "server");
        reads += 1;
        if (revoked) throw new Error("permission_denied");
        return { exists: true, metadata, data: () => ({ status: "acceptee", category: "engage" }) };
      }
    }) }) } }
  });
  await load(candidate);
  const refresh = elements.get("refreshApplication");
  assert.equal(refresh.hidden, false);
  assert.equal(elements.get("applicationBox").hidden, false);
  assert.equal(elements.get("status").textContent, "Candidature acceptée");
  for (const unconfirmed of [undefined, { ...confirmed, fromCache: true }, { ...confirmed, hasPendingWrites: true }]) {
    metadata = unconfirmed;
    await refresh.click();
    assert.equal(elements.get("applicationBox").hidden, true);
    assert.equal(elements.get("status").textContent, "");
    assert.match(elements.get("message").textContent, /pas encore confirmé/);
  }
  revoked = true;
  await refresh.click();
  assert.equal(reads, 5);
  assert.equal(elements.get("applicationBox").hidden, true);
  assert.equal(elements.get("status").textContent, "");
  assert.equal(elements.get("details").textContent, "");
  assert.equal(refresh.disabled, false);
});

test("l’espace candidat isole le renvoi et l’actualisation entre sessions", async () => {
  const elements = new Map();
  const element = id => {
    if (!elements.has(id)) elements.set(id, {
      disabled: false,
      addEventListener(_, handler) { this.handle = handler; }
    });
    return elements.get(id);
  };
  const order = [];
  const pending = {};
  const first = {
    uid: "candidate-a",
    sendEmailVerification() {
      order.push("envoi-a");
      return new Promise(resolve => { pending.first = resolve; });
    }
  };
  const second = {
    uid: "candidate-b",
    sendEmailVerification() {
      order.push("envoi-b");
      return new Promise(resolve => { pending.second = resolve; });
    },
    reload() {
      order.push("actualisation");
      return new Promise(resolve => { pending.reload = resolve; });
    },
    async getIdToken(force) {
      assert.equal(force, true);
      order.push("jeton");
    }
  };
  const auth = { ready: true, currentUser: first };
  const context = vm.createContext({
    document: { getElementById: element },
    window: {},
    WATFirebase: {
      auth,
      db: { collection: () => ({ doc(uid) {
        assert.equal(uid, second.uid);
        order.push("lecture");
        return { get: async () => ({ exists: false, metadata: confirmed }) };
      } }) }
    }
  });
  const loadAccount = vm.runInContext(scripts[0] + "\nloadAccount", context);
  await loadAccount(first);
  const resend = element("resend");
  const firstRequest = resend.handle();
  assert.equal(resend.disabled, true);
  await resend.handle();
  auth.currentUser = second;
  await loadAccount(second);
  const secondRequest = resend.handle();
  pending.first();
  await firstRequest;
  assert.equal(resend.disabled, true);
  assert.match(element("message").textContent, /doit être vérifiée/);
  pending.second();
  await secondRequest;
  assert.equal(resend.disabled, false);

  const refresh = element("refresh");
  const refreshRequest = refresh.handle();
  assert.equal(refresh.disabled, true);
  await refresh.handle();
  second.emailVerified = true;
  pending.reload();
  await refreshRequest;
  await resend.handle();
  assert.equal(refresh.disabled, false);
  assert.deepEqual(order, ["envoi-a", "envoi-b", "actualisation", "jeton", "lecture"]);
});

test("le formulaire public efface les mots de passe lors de chaque transition de session", () => {
  const page = fs.readFileSync(new URL("../club-khuddam-inscription.html", import.meta.url), "utf8");
  const update = page.slice(page.indexOf("async function updateAccount"), page.indexOf("async function checkExisting"));
  assert.match(update, /\$\("registerPassword"\)\.value=""/);
  assert.match(update, /\$\("loginPassword"\)\.value=""/);
  assert.ok(update.indexOf('authGeneration') < update.indexOf('registerPassword'));
});

test("la validation du courriel de réinitialisation accepte les adresses normales", () => {
  const reset = html.slice(html.indexOf('$("forgot").addEventListener'), html.indexOf('$("resend").addEventListener'));
  assert.ok(reset.includes('if(!/^\\S+@\\S+\\.\\S+$/.test(email))'));
  assert.ok(!reset.includes('\\\\S'));
});

test("l'espace candidat efface le mot de passe et protège les actions asynchrones", () => {
  const portal = fs.readFileSync(new URL("../club-khuddam-espace.html", import.meta.url), "utf8");
  assert.match(portal, /\$\("password"\)\.value = ""/);
  const login = portal.slice(portal.indexOf('$("loginForm")'), portal.indexOf('$("forgot")'));
  assert.match(login, /generation=authGeneration/);
  assert.match(login, /finally\{\$\("password"\)\.value="";/);
  const resend = portal.slice(portal.indexOf('$("resend").addEventListener'), portal.indexOf('$("refresh").addEventListener'));
  assert.match(resend, /isCurrentSession\(user,generation\)/);
  const reset = portal.slice(portal.indexOf('$("forgot").addEventListener'), portal.indexOf('$("resend").addEventListener'));
  assert.match(reset, /generation===authGeneration/);
});


test("les formulaires publics effacent les mots de passe et ignorent les erreurs de session obsolètes", () => {
  const page = fs.readFileSync(new URL("../club-khuddam-inscription.html", import.meta.url), "utf8");
  const registerStart = page.indexOf('$("registerForm").addEventListener("submit"');
  const loginStart = page.indexOf('$("loginForm").addEventListener("submit"');
  const resendStart = page.indexOf('$("resend").addEventListener("click"');
  const register = page.slice(registerStart, loginStart);
  const login = page.slice(loginStart, resendStart);
  assert.ok(registerStart >= 0 && loginStart > registerStart && resendStart > loginStart);
  assert.match(register, /generation=authGeneration/);
  assert.match(register, /generation!==authGeneration\|\|WATFirebase\.auth\.currentUser/);
  assert.match(register, /finally\{\$\("registerPassword"\)\.value=""\}/);
  assert.match(login, /generation=authGeneration/);
  assert.match(login, /generation!==authGeneration\|\|WATFirebase\.auth\.currentUser/);
  assert.match(login, /finally\{\$\("loginPassword"\)\.value=""\}/);
});

test("le formulaire Club rend la transition invitée et attend le jeton avant de lire le dossier", async () => {
  const page = fs.readFileSync(new URL("../club-khuddam-inscription.html", import.meta.url), "utf8");
  const start = page.indexOf("async function updateAccount");
  const source = page.slice(start, page.indexOf("async function checkExisting", start));
  const nodes = new Map();
  const order = [];
  const auth = { currentUser: null };
  const context = vm.createContext({
    authGeneration: 0,
    currentUser: null,
    WATFirebase: { auth, persistenceReady: Promise.resolve() },
    clearPrivateView() {},
    $(id) {
      if (!nodes.has(id)) nodes.set(id, { hidden: true });
      return nodes.get(id);
    },
    checkExisting() { order.push("lecture"); },
    say: assert.fail,
  });
  const guard = page.slice(page.indexOf("function isCurrentSession"), page.indexOf("function clearPrivateView"));
  const update = vm.runInContext(guard + source + "\nupdateAccount", context);
  await update(null);
  assert.match(nodes.get("accountState").textContent, /connectez-vous/);
  assert.deepEqual(order, []);
  const user = {
    uid: "candidate",
    emailVerified: true,
    async getIdToken(force) {
      assert.equal(force, true);
      order.push("jeton");
    },
  };
  auth.currentUser = user;
  await update(user);
  assert.deepEqual(order, ["jeton", "lecture"]);
  assert.equal(nodes.get("applicationPanel").hidden, false);
});

test("le renvoi de vérification Club ignore les demandes simultanées d’un même compte", async () => {
  const html = fs.readFileSync(new URL("../club-khuddam-inscription.html", import.meta.url), "utf8");
  const start = html.indexOf('$("resend").addEventListener');
  const end = html.indexOf('$("refresh").addEventListener', start);
  assert.ok(start >= 0 && end > start);
  let click, resolve, sends = 0;
  const button = { disabled: false, addEventListener: (_, callback) => { click = callback; } };
  const user = { emailVerified: false, sendEmailVerification() {
    sends++;
    return new Promise(done => { resolve = done; });
  } };
  const messages = [];
  const auth = { currentUser: user };
  user.uid = "candidate-a";
  const context = vm.createContext({
    currentUser: user, authGeneration: 1, WATFirebase: { auth },
    $: () => button, say: message => messages.push(message),
  });
  const guard = html.slice(html.indexOf("function isCurrentSession"), html.indexOf("function clearPrivateView"));
  vm.runInContext(guard + html.slice(start, end), context);
  const first = click();
  assert.equal(button.disabled, true);
  await click();
  assert.equal(sends, 1);

  const secondUser = { ...user, uid: "candidate-b" };
  auth.currentUser = secondUser;
  context.currentUser = secondUser;
  context.authGeneration++;
  button.disabled = false;
  const finishFirst = resolve;
  const second = click();
  assert.equal(sends, 2);
  finishFirst();
  await first;
  assert.equal(button.disabled, true);
  assert.deepEqual(messages, []);

  resolve();
  await second;
  assert.equal(button.disabled, false);
  assert.equal(messages.length, 1);
});

test("le Club sérialise l’actualisation et permet une nouvelle tentative après un échec", async () => {
  const html = fs.readFileSync(new URL("../club-khuddam-inscription.html", import.meta.url), "utf8");
  const source = html.match(/^\$\("refresh"\)\.addEventListener[\s\S]*?^\}\);/m)?.[0];
  assert.ok(source);
  const guard = html.slice(html.indexOf("function isCurrentSession"), html.indexOf("function clearPrivateView"));
  let click, reject, reloads = 0;
  const button = { disabled: false, addEventListener: (_, callback) => { click = callback; } };
  const user = { uid: "candidate", emailVerified: false, reload() {
    reloads++;
    if (reloads === 1) return new Promise((_, fail) => { reject = fail; });
    this.emailVerified = true;
    return Promise.resolve();
  } };
  const updates = [], messages = [];
  vm.runInNewContext(guard + source, {
    WATFirebase: { auth: { currentUser: user } }, currentUser: user, authGeneration: 1,
    $: () => button, updateAccount: account => updates.push(account.emailVerified),
    say: (_, level) => messages.push(level),
  });
  const first = click();
  assert.equal(button.disabled, true);
  await click();
  assert.equal(reloads, 1);
  reject(Error("indisponible"));
  await first;
  assert.deepEqual(messages, ["error"]);
  assert.equal(button.disabled, false);
  await click();
  assert.deepEqual(updates, [true]);
  await click();
  assert.equal(reloads, 2);
});

test("un dépôt Club en cours bloque une deuxième soumission de la même session", async () => {
  const html = fs.readFileSync(new URL("../club-khuddam-inscription.html", import.meta.url), "utf8");
  const source = html.match(/^\$\("applicationForm"\)\.addEventListener.*$/m)?.[0];
  assert.ok(source);
  let submit, reject, reloads = 0;
  const actor = { uid: "candidate", reload() {
    reloads++;
    return new Promise((_, fail) => { reject = fail; });
  } };
  const messages = [];
  const elements = {
    applicationForm: { addEventListener: (_, callback) => { submit = callback; } },
    privacyConsent: { checked: true },
    submitApplication: { disabled: false },
  };
  vm.runInNewContext(source, {
    navigator: { onLine: true }, currentUser: actor, authGeneration: 1,
    $: id => elements[id], isCurrentSession: () => true,
    console: { error() {} }, say: (_, level) => messages.push(level),
  });
  const event = { preventDefault() {} };
  const pending = submit(event);
  assert.equal(elements.submitApplication.disabled, true);
  await submit(event);
  assert.equal(reloads, 1);
  reject(Error("hors réseau"));
  await pending;
  assert.equal(elements.submitApplication.disabled, false);
  assert.deepEqual(messages, ["error"]);
});

test("un dépôt Club sans accusé vérifie le dossier serveur sans affecter une autre session", async () => {
  const html = fs.readFileSync(new URL("../club-khuddam-inscription.html", import.meta.url), "utf8");
  const start = html.indexOf("async function checkExisting");
  const end = html.indexOf('$("registerForm").addEventListener', start);
  const actor = { uid: "candidat-a" };
  const form = { hidden: false };
  const messages = [];
  const links = [];
  const expectedError = Error("Accusé indisponible");
  let current = actor;
  let answer;
  let startedRead;
  let exists = true;
  let hasPendingWrites = false;
  const calls = [];
  const ref = {
    async set() { throw expectedError; },
    async get(options) {
      calls.push(options.source);
      if (answer) {
        startedRead();
        return answer;
      }
      return { exists, metadata: { fromCache: false, hasPendingWrites } };
    }
  };
  const context = {
    WATFirebase: { db: { collection: name => {
      assert.equal(name, "volunteerApplications");
      return { doc: uid => { assert.equal(uid, actor.uid); return ref; } };
    } } },
    document: { createElement: () => ({ style: {} }) },
    $: id => id === "applicationForm" ? form : { append: (...nodes) => links.push(nodes.at(-1)) },
    isCurrentSession: user => current === user,
    say: (_, level) => messages.push(level)
  };
  const submit = vm.runInNewContext(html.slice(start, end) + "\nsubmitClubApplication", context);
  assert.equal(await submit(actor, 1, {}), false);
  assert.equal(form.hidden, true);
  assert.equal(links[0].href, "club-khuddam-espace.html");
  assert.deepEqual(messages, ["success"]);
  form.hidden = false;
  hasPendingWrites = true;
  await assert.rejects(submit(actor, 1, {}), error => error === expectedError);
  assert.equal(form.hidden, false);
  hasPendingWrites = false;
  exists = false;
  await assert.rejects(submit(actor, 1, {}), error => error === expectedError);
  assert.equal(form.hidden, false);
  let confirm;
  const reading = new Promise(resolve => { startedRead = resolve; });
  answer = new Promise(resolve => { confirm = resolve; });
  const pending = submit(actor, 1, {});
  await reading;
  current = { uid: "candidat-b" };
  confirm({ exists: true });
  assert.equal(await pending, false);
  assert.equal(form.hidden, false);
  assert.deepEqual(messages, ["success"]);
  assert.deepEqual(calls, ["server", "server", "server", "server"]);
});

test("Club · retrait du consentement pendant la revalidation du jeton",async()=>{
 const html=fs.readFileSync(new URL("../club-khuddam-inscription.html",import.meta.url),"utf8");
 const source=html.match(/^\$\("applicationForm"\)\.addEventListener.*$/m)[0];
 let submit,message,written=false;
 const fields={applicationForm:{addEventListener:(_,fn)=>{submit=fn}},privacyConsent:{checked:true},submitApplication:{disabled:false}};
 const actor={uid:"test",emailVerified:true,reload:async()=>{},getIdToken:async()=>{fields.privacyConsent.checked=false}};
 vm.runInNewContext(source,{navigator:{onLine:true},currentUser:actor,authGeneration:1,
   WATFirebase:{auth:{currentUser:actor}},$:id=>fields[id],isCurrentSession:()=>true,
   console:{error(){}},say:value=>{message=value},submitClubApplication:()=>{written=true}});
 await submit({preventDefault(){}});
 assert.match(message,/Consentement retiré/);
 assert.equal(written,false);
 assert.equal(fields.submitApplication.disabled,false);
});
