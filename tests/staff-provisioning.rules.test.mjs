import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { initializeApp, deleteApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { assertFails, assertSucceeds, initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, getDocFromServer } from "firebase/firestore";
import { createDemoStaffProvisioning } from "../workers/staff-api/src/provisioning.mjs";
import { createDemoStaffProvisioningHandler } from "../workers/staff-api/src/provisioning-http.mjs";
import { createAssistedAttendanceEmulatorAuth } from "../scripts/assisted-attendance-recipe-auth.mjs";

test("la recette administrative applique le mandat courant et limite le retrait à l’accès d’équipe", async () => {
  const local = /^(127\.0\.0\.1|localhost|\[::1\]):\d+$/;
  assert.match(process.env.FIRESTORE_EMULATOR_HOST ?? "", local);
  assert.match(process.env.FIREBASE_AUTH_EMULATOR_HOST ?? "", local);
  const app = initializeApp({ projectId: "demo-wat-connect" }, "staff-provisioning-fictif");
  const env = await initializeTestEnvironment({
    projectId: "demo-wat-connect",
    firestore: { rules: readFileSync("firestore.rules", "utf8") }
  });
  try {
    const auth = getAuth(app);
    const db = getFirestore(app);
    const localAccounts = createAssistedAttendanceEmulatorAuth({ app, getAuth });
    const admin = await localAccounts.createProfile("administration-staff-fictive");
    const appCheckAppId = "appcheck-fictif";
    await auth.setCustomUserClaims(admin, { watAdmin: true });
    await auth.revokeRefreshTokens(admin);
    const authTime = Math.floor(Date.parse((await auth.getUser(admin)).tokensValidAfterTime) / 1000);
    assert.ok(Number.isSafeInteger(authTime));
    const context = { auth: { uid: admin, authTime, watAdmin: true }, app: { appId: appCheckAppId } };
    const adminAccess = db.doc("staffAccess/" + admin);
    await adminAccess.set({ active: true, scopes: ["staff.accounts.manage"] });
    const mandate = db.doc("staffProvisioningTestMandates/" + admin);
    const teamScopes = ["activities.read", "attendance.read", "programs.read"];
    await mandate.set({ active: true, roles: ["agent", "superviseur"], scopes: teamScopes });
    const delivered = new Map();
    const privateInvitationCodes = new Map();
    let loseAcknowledgement = true;
    let remainingDestinationChecks = Infinity;
    const ttl = 60_000;
    let clock = 1_000_000;
    const service = createDemoStaffProvisioning({
      app, getAuth, getFirestore, appCheckAppId, serverTimestamp: FieldValue.serverTimestamp,
      deliveryTtlMs: ttl, deliveryClock: () => clock,
      receiptKey: await crypto.subtle.generateKey({ name: "HMAC", hash: "SHA-256" }, false, ["sign"]),
      async canGrant({ actorUid, role, scopes, read }) {
        const current = await read("staffProvisioningTestMandates/" + actorUid);
        return current?.active === true && current.roles.includes(role) && scopes.every(value => current.scopes.includes(value));
      },
      async authorizeDelivery({ uid, email, read }) {
        const record = await read("staffTestDeliveryDestinations/" + uid);
        return record?.approved === true && record.email === email && remainingDestinationChecks-- > 0;
      },
      async dispatchActionOnce({ to, deliveryId, purpose, expiresAt, requiresEmailVerification }) {
        assert.ok(expiresAt > clock && expiresAt <= clock + ttl);
        if (!delivered.has(deliveryId)) {
          if (requiresEmailVerification) {
            assert.equal(purpose, "invitation");
            const link = await auth.generateEmailVerificationLink(to);
            const code = new URL(link).searchParams.get("oobCode");
            assert.ok(code);
            privateInvitationCodes.set(deliveryId, code);
          }
          delivered.set(deliveryId, { to, purpose, expiresAt, requiresEmailVerification });
        }
        if (loseAcknowledgement) {
          loseAcknowledgement = false;
          throw new Error("accusé fournisseur fictif perdu, détail confidentiel");
        }
        return true;
      }
    });
    const handler = createDemoStaffProvisioningHandler({
      app, service,
      async verifyContext(request) {
        const session = /^Bearer (\S+)$/.exec(request.headers.get("Authorization") ?? "")?.[1];
        if (!session) return null;
        try {
          const claims = await auth.verifyIdToken(session, true);
          return { auth: { uid: claims.uid, authTime: claims.auth_time, watAdmin: claims.watAdmin === true },
            app: { appId: appCheckAppId } };
        } catch {
          return null;
        }
      }
    });
    const token = await localAccounts.tokenFor("administration-staff-fictive");
    assert.equal(typeof token, "string");
    const request = (route, input, session = token) => handler(new Request("http://127.0.0.1/api/staff/accounts/" + route, {
      method: "POST", headers: { "Content-Type": "application/json", ...(session && { Authorization: "Bearer " + session }) },
      body: JSON.stringify(input)
    }));
    const draft = { email: "agent-fictif@example.invalid", displayName: "Agent fictif", role: "agent",
      scopes: ["activities.read"], operationId: "a87160d1-1f0a-4d4c-92b0-63e79f5322bc" };
    assert.equal((await service.create({ ...context, app: null }, draft)).reason, "permission_denied");
    assert.equal((await service.create({ ...context, auth: { ...context.auth, authTime: authTime - 1 } }, draft)).reason, "permission_denied");
    assert.equal((await service.create(context, { ...draft, scopes: ["staff.accounts.manage"] })).reason, "invalid_account");
    assert.equal((await service.create(context, { ...draft, role: "autre-role" })).reason, "permission_denied");
    assert.equal((await request("create", draft, null)).status, 401);
    assert.equal((await request("create", { ...draft, auth: context.auth, app: context.app })).status, 400);
    assert.equal((await request("create?debug=1", draft)).status, 400);
    assert.equal((await request("create", { ...draft, displayName: "a".repeat(8192) })).status, 413);
    const pendingResponse = await request("create", draft);
    assert.equal(pendingResponse.status, 200);
    assert.equal(pendingResponse.headers.get("Cache-Control"), "private, no-store");
    const pending = await pendingResponse.json();
    assert.deepEqual(Object.keys(pending).sort(), ["ok", "replayed", "revision", "status", "uid"]);
    assert.equal(pending.status, "pending_verification");
    const uid = pending.uid;
    assert.equal((await db.doc("staffAccess/" + uid).get()).get("active"), false);
    assert.deepEqual(await service.create(context, draft), { ...pending, replayed: true });
    assert.equal((await service.create(context, { ...draft, displayName: "Autre nom fictif" })).reason, "operation_conflict");
    assert.equal((await service.create(context, { ...draft,
      operationId: "b87160d1-1f0a-4d4c-92b0-63e79f5322bc" })).reason, "identity_conflict");
    const invitation = { uid, purpose: "invitation", revision: 1,
      operationId: "33ddc3eb-ca3f-462d-8d71-46374d80ee00", to: "gestionnaire-fictif@example.invalid" };
    assert.equal((await request("deliver", invitation)).status, 400);
    assert.equal((await service.deliverAction(context, invitation)).reason, "permission_denied");
    assert.equal(delivered.size, 0);
    await db.doc("staffTestDeliveryDestinations/" + uid).set({ approved: true, email: draft.email });
    remainingDestinationChecks = 1;
    assert.deepEqual(await service.deliverAction(context, invitation), { ok: false, reason: "permission_denied" });
    assert.equal(delivered.size, 0);
    remainingDestinationChecks = Infinity;
    assert.deepEqual(await service.deliverAction(context, invitation), { ok: false, reason: "delivery_unconfirmed" });
    assert.equal(delivered.size, 1);
    const newInvitation = { ...invitation, operationId: "22ddc3eb-ca3f-462d-8d71-46374d80ee00" };
    assert.equal((await service.deliverAction(context, newInvitation)).reason, "delivery_active");
    const { to: _extraDestination, ...validInvitation } = invitation;
    const deliveryResponse = await request("deliver", validInvitation);
    assert.equal(deliveryResponse.status, 200);
    assert.deepEqual(await deliveryResponse.json(), { ok: true, state: "delivered" });
    assert.deepEqual(await service.deliverAction(context, invitation), { ok: true, state: "delivered" });
    assert.deepEqual([...delivered.values()], [{
      to: draft.email, purpose: "invitation", expiresAt: clock + ttl, requiresEmailVerification: true
    }]);
    assert.equal((await service.deliverAction(context, { ...invitation, purpose: "recovery" })).reason, "operation_conflict");
    clock += ttl;
    assert.equal((await service.deliverAction(context, invitation)).reason, "delivery_expired");
    const parallel = await Promise.all([
      service.deliverAction(context, newInvitation),
      service.deliverAction(context, { ...invitation, operationId: "11ddc3eb-ca3f-462d-8d71-46374d80ee00" })
    ]);
    assert.equal(parallel.filter(result => result.state === "delivered").length, 1);
    assert.equal(parallel.filter(result => result.reason === "delivery_active").length, 1);
    assert.equal(delivered.size, 2);
    assert.equal([...delivered.values()].at(-1).expiresAt, clock + ttl);
    const change = (operation, revision, extra = {}) => service.change(context, { uid, operation, revision, ...extra });
    assert.equal((await change("activate", 1)).reason, "verification_required");
    // Le destinataire exerce le lien sur Auth local. La vérification de l'adresse
    // laisse l'habilitation institutionnelle en attente de sa propre décision.
    assert.equal(privateInvitationCodes.size, 2);
    const [firstCode, replacementCode] = privateInvitationCodes.values();
    assert.ok(firstCode !== replacementCode);
    // L'émulateur conserve le premier code après réémission et expiration de la
    // fenêtre WAT. Cette limite doit rester visible dans les preuves de recette.
    const confirmAddress = code => fetch(
      "http://" + process.env.FIREBASE_AUTH_EMULATOR_HOST +
      "/identitytoolkit.googleapis.com/v1/accounts:update?key=demo",
      { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ oobCode: code }) }
    );
    const firstConfirmation = await confirmAddress(firstCode);
    assert.equal(firstConfirmation.status, 200);
    assert.equal((await auth.getUser(uid)).emailVerified, true);
    const repeatedConfirmation = await confirmAddress(firstCode);
    assert.equal(repeatedConfirmation.status, 400);
    assert.equal((await repeatedConfirmation.json()).error.message, "INVALID_OOB_CODE");
    assert.equal((await db.doc("staffAccess/" + uid).get()).get("active"), false);
    assert.equal((await change("activate", 1)).reason, "invitation_acceptance_required");
    // Comme pour le gestionnaire, l’émulateur renseigne le seuil de révocation explicitement.
    await auth.revokeRefreshTokens(uid);
    const issued = Math.floor(Date.parse((await auth.getUser(uid)).tokensValidAfterTime) / 1000);
    assert.ok(Number.isSafeInteger(issued));
    const recipient = { auth: { uid, authTime: issued },
      app: { appId: appCheckAppId } };
    const [oldDelivery, expiredDelivery] = privateInvitationCodes.keys();
    clock += ttl;
    assert.equal((await service.acceptInvitation(recipient, { deliveryId: expiredDelivery })).reason, "invitation_unavailable");
    const renewedInvitation = { ...validInvitation, operationId: "ba8af78e-194e-48bf-9e7a-7a175cdf1bb6" };
    assert.deepEqual(await service.deliverAction(context, renewedInvitation), { ok: true, state: "delivered" });
    const [currentDelivery, renewedDelivery] = [...delivered.entries()].at(-1);
    assert.deepEqual(renewedDelivery, {
      to: draft.email, purpose: "invitation", expiresAt: clock + ttl, requiresEmailVerification: false
    });
    assert.equal(privateInvitationCodes.size, 2);
    assert.equal((await service.acceptInvitation(recipient, { deliveryId: expiredDelivery })).reason, "invitation_unavailable");
    assert.equal((await request("accept", { deliveryId: currentDelivery })).status, 403);
    assert.equal((await service.acceptInvitation(recipient, { deliveryId: oldDelivery })).reason, "invitation_unavailable");
    assert.equal((await service.acceptInvitation(context, { deliveryId: currentDelivery })).reason, "invitation_unavailable");
    assert.equal((await service.acceptInvitation({ ...recipient, auth: { uid, authTime: issued - 1 } },
      { deliveryId: currentDelivery })).reason, "invitation_unavailable");
    const accept = () => service.acceptInvitation(recipient, { deliveryId: currentDelivery });
    const acceptances = await Promise.all([accept(), accept()]);
    assert.equal(acceptances.filter(result => result.ok && !result.replayed).length, 1, JSON.stringify(acceptances));
    assert.equal(acceptances.filter(result => result.ok && result.replayed).length, 1);
    assert.equal((await db.doc("staffAccess/" + uid).get()).get("active"), false);
    clock += ttl;
    const duplicateInvitation = { ...validInvitation, operationId: "5f721a8d-7005-4ef3-8863-54d9975c1920" };
    assert.equal((await service.deliverAction(context, duplicateInvitation)).reason, "invalid_transition");
    assert.equal((await db.doc("staffDeliveryWindows/" + uid + "/actions/invitation").get()).get("deliveryId"), currentDelivery);
    await mandate.update({ active: false });
    assert.equal((await change("activate", 1)).reason, "permission_denied");
    assert.equal((await db.doc("staffAccess/" + uid).get()).get("active"), false);
    await mandate.update({ active: true });
    const activation = await request("change", { uid, operation: "activate", revision: 1 });
    assert.equal(activation.status, 200);
    assert.deepEqual(await activation.json(), { ok: true, uid, status: "active", revision: 2, replayed: false });
    assert.equal((await change("update", 1, draft)).reason, "revision_conflict");
    assert.equal((await change("update", 2, { role: "agent", scopes: ["attendance.read"] })).revision, 3);
    assert.deepEqual((await db.doc("staffAccess/" + uid).get()).get("scopes"), ["attendance.read"]);
    assert.equal((await change("update", 3, { role: "agent", scopes: ["activities.read", "programs.read"] })).revision, 4);
    await mandate.update({ scopes: ["activities.read", "attendance.read"] });
    assert.equal((await change("suspend", 4)).reason, "permission_denied");
    assert.equal((await change("revoke", 4)).reason, "permission_denied");
    assert.equal((await change("update", 4, { role: "superviseur", scopes: ["attendance.read"] })).reason, "permission_denied");
    const concurrent = await Promise.all([
      change("update", 4, { role: "agent", scopes: ["attendance.read"] }),
      change("update", 4, { role: "agent", scopes: [] })
    ]);
    assert.equal(concurrent.filter(result => result.ok && result.revision === 5).length, 1);
    assert.equal(concurrent.filter(result => result.reason === "revision_conflict").length, 1);
    const changedScopes = (await db.doc("staffAccess/" + uid).get()).get("scopes");
    assert.ok(changedScopes.includes("programs.read"));
    assert.ok(!changedScopes.includes("activities.read"));

    // La session antérieure perd l'accès d'équipe et conserve l'accès au dossier personnel.
    await db.doc("programs/recette-provisionnement").set({ name: "Programme fictif" });
    await db.doc("users/" + uid).set({ name: "Dossier personnel fictif" });
    const client = env.authenticatedContext(uid, { email_verified: true }).firestore();
    const program = doc(client, "programs", "recette-provisionnement");
    const profile = doc(client, "users", uid);
    await assertSucceeds(getDocFromServer(program));
    const previousAuth = await auth.getUser(uid);
    await mandate.update({ scopes: teamScopes });
    assert.equal((await change("suspend", 5)).status, "suspended");
    assert.equal((await db.doc("staffAccess/" + uid).get()).get("active"), false);
    assert.equal((await change("suspend", 6)).replayed, true);
    await assertFails(getDocFromServer(program));
    await assertSucceeds(getDocFromServer(profile));
    const recovery = { uid, purpose: "recovery", revision: 6, operationId: "6fa963b9-cab2-4fad-b716-49aa2322aff9" };
    assert.deepEqual(await service.deliverAction(context, recovery), { ok: true, state: "delivered" });
    assert.equal((await db.doc("staffAccess/" + uid).get()).get("active"), false);
    assert.equal(delivered.size, 4);
    const receipts = await db.collection("staffDeliveryReceipts").where("uid", "==", uid).get();
    assert.equal(receipts.size, 4);
    assert.equal(receipts.docs.every(item => item.get("state") === "delivered"), true);
    assert.doesNotMatch(JSON.stringify(receipts.docs.map(item => item.data())), /@|https?:|confidentiel/);
    await assertFails(getDocFromServer(doc(client, "staffDeliveryReceipts", receipts.docs[0].id)));
    assert.equal((await change("revoke", 6)).status, "revoked");
    const afterAuth = await auth.getUser(uid);
    assert.equal(afterAuth.disabled, false);
    assert.equal(afterAuth.tokensValidAfterTime, previousAuth.tokensValidAfterTime);
    assert.equal((await change("activate", 7)).reason, "invalid_transition");
    assert.equal((await db.doc("staffAccountAudit/" + uid + "_6").get()).get("action"), "suspend");
    await auth.setCustomUserClaims(admin, {});
    assert.equal((await change("revoke", 7)).reason, "permission_denied");
    assert.equal((await request("change", { uid, operation: "revoke", revision: 7 })).status, 403);
  } finally {
    await env.cleanup();
    await deleteApp(app);
  }
});

test("une création d’équipe interrompue retrouve la même identité et une seule fiche inactive", async () => {
  const app = initializeApp({ projectId: "demo-wat-connect" }, "staff-reconciliation-fictive");
  try {
    const auth = getAuth(app);
    const db = getFirestore(app);
    const actor = "gestion-creation-partielle-fictive";
    const appId = "attestation-creation-fictive";
    await auth.createUser({ uid: actor, email: actor + "@example.invalid", emailVerified: true });
    await auth.setCustomUserClaims(actor, { watAdmin: true });
    await auth.revokeRefreshTokens(actor);
    const authTime = Math.floor(Date.parse((await auth.getUser(actor)).tokensValidAfterTime) / 1000);
    await db.doc("staffAccess/" + actor).set({ active: true, scopes: ["staff.accounts.manage"] });
    const mandate = db.doc("staffProvisioningTestMandates/" + actor);
    await mandate.set({ active: true, roles: ["agent"], scopes: ["activities.read"] });
    let authCalls = 0;
    let deliveries = 0;
    let transactionCount = 0;
    let interruptBefore = -1;
    let interruptAfter = -1;
    const service = createDemoStaffProvisioning({
      app, appCheckAppId: appId, serverTimestamp: FieldValue.serverTimestamp,
      async canGrant({ role, scopes, read }) {
        const current = await read("staffProvisioningTestMandates/" + actor);
        return current?.active === true && current.roles.includes(role) &&
          scopes.every(scope => current.scopes.includes(scope));
      },
      authorizeDelivery: () => true,
      dispatchActionOnce() { deliveries += 1; return true; },
      deliveryTtlMs: 60_000,
      receiptKey: await crypto.subtle.generateKey({ name: "HMAC", hash: "SHA-256" }, false, ["sign"]),
      getAuth: () => ({
        getUser: uid => auth.getUser(uid),
        async createUser(input) {
          authCalls += 1;
          await auth.createUser(input);
          throw new Error("Accusé Auth fictif perdu");
        }
      }),
      getFirestore: () => ({
        doc: path => db.doc(path),
        async runTransaction(callback) {
          const number = ++transactionCount;
          if (number === interruptBefore) throw new Error("Firestore fictivement indisponible");
          const result = await db.runTransaction(callback);
          if (number === interruptAfter) throw new Error("Accusé Firestore fictif perdu");
          return result;
        }
      })
    });
    const draft = { email: "creation-partielle@example.invalid", displayName: "Création fictive", role: "agent",
      scopes: ["activities.read"], operationId: "9c1b9c77-84a4-4cbf-bd63-0560e71ca630" };
    const context = { auth: { uid: actor, authTime, watAdmin: true }, app: { appId } };
    const create = () => service.create(context, draft);
    assert.deepEqual(await create(), { ok: false, reason: "auth_reconciliation_required" });
    const holder = await auth.getUserByEmail(draft.email);
    const access = db.doc("staffAccess/" + holder.uid);
    const receipt = db.doc("staffProvisioningReceipts/" + holder.uid.slice("staff-".length));
    assert.equal((await receipt.get()).get("stage"), "reserved");
    assert.equal((await access.get()).exists, false);
    await mandate.update({ active: false });
    assert.deepEqual(await create(), { ok: false, reason: "permission_denied" });
    assert.equal((await receipt.get()).get("stage"), "reserved");
    assert.equal((await access.get()).exists, false);
    assert.equal(await auth.getUser(holder.uid).then(user => user.emailVerified), false);
    assert.deepEqual(await service.deliverAction(context, {
      uid: holder.uid, revision: 1, purpose: "invitation", operationId: crypto.randomUUID()
    }), { ok: false, reason: "permission_denied" });
    assert.equal(deliveries, 0);
    await mandate.update({ active: true });
    interruptBefore = transactionCount + 2;
    assert.deepEqual(await create(), { ok: false, reason: "firestore_reconciliation_required" });
    assert.equal((await receipt.get()).get("stage"), "reserved");
    assert.equal((await access.get()).exists, false);
    interruptAfter = transactionCount + 2;
    assert.deepEqual(await create(), { ok: false, reason: "firestore_reconciliation_required" });
    assert.equal((await receipt.get()).get("stage"), "finalized");
    assert.equal((await access.get()).get("active"), false);
    assert.deepEqual(await create(), { ok: true, uid: holder.uid, revision: 1,
      status: "pending_verification", replayed: true });
    assert.equal(authCalls, 1);
    assert.equal((await db.collection("staffAccountAudit").where("uid", "==", holder.uid).get()).size, 1);
    assert.doesNotMatch(JSON.stringify((await receipt.get()).data()), /@|Accusé|indisponible/);
  } finally {
    await deleteApp(app);
  }
});
