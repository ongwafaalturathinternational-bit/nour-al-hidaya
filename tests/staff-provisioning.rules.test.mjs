import assert from "node:assert/strict";
import test from "node:test";
import { initializeApp, deleteApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { createDemoStaffProvisioning } from "../workers/staff-api/src/provisioning.mjs";

test("la recette administrative relit l’autorité, vérifie l’adresse et suspend avant la révocation Auth", async () => {
  const local = /^(127\.0\.0\.1|localhost|\[::1\]):\d+$/;
  assert.match(process.env.FIRESTORE_EMULATOR_HOST ?? "", local);
  assert.match(process.env.FIREBASE_AUTH_EMULATOR_HOST ?? "", local);
  const app = initializeApp({ projectId: "demo-wat-connect" }, "staff-provisioning-fictif");
  try {
    const auth = getAuth(app);
    const db = getFirestore(app);
    const admin = "administration-staff-fictive";
    const appCheckAppId = "appcheck-fictif";
    await auth.createUser({ uid: admin, email: "administration-fictive@example.invalid", emailVerified: true, disabled: false });
    await auth.setCustomUserClaims(admin, { watAdmin: true });
    await auth.revokeRefreshTokens(admin);
    const authTime = Math.floor(Date.parse((await auth.getUser(admin)).tokensValidAfterTime) / 1000);
    assert.ok(Number.isSafeInteger(authTime));
    const context = { auth: { uid: admin, authTime, watAdmin: true }, app: { appId: appCheckAppId } };
    const adminAccess = db.doc("staffAccess/" + admin);
    await adminAccess.set({ active: true, scopes: ["staff.accounts.manage"] });
    let failDisable = false;
    const service = createDemoStaffProvisioning({
      app, getFirestore, appCheckAppId, serverTimestamp: FieldValue.serverTimestamp,
      receiptKey: await crypto.subtle.generateKey({ name: "HMAC", hash: "SHA-256" }, false, ["sign"]),
      canGrant: ({ role, scopes }) => role === "agent" && scopes.every(value => ["activities.read", "attendance.read"].includes(value)),
      getAuth: () => ({
        getUser: uid => auth.getUser(uid),
        createUser: data => auth.createUser(data),
        updateUser(uid, patch) {
          if (failDisable) throw new Error("panne de recette");
          return auth.updateUser(uid, patch);
        },
        revokeRefreshTokens: uid => auth.revokeRefreshTokens(uid)
      })
    });
    const draft = { email: "agent-fictif@example.invalid", displayName: "Agent fictif", role: "agent",
      scopes: ["activities.read"], operationId: "a87160d1-1f0a-4d4c-92b0-63e79f5322bc" };
    assert.equal((await service.create({ ...context, app: null }, draft)).reason, "permission_denied");
    assert.equal((await service.create({ ...context, auth: { ...context.auth, authTime: authTime - 1 } }, draft)).reason, "permission_denied");
    assert.equal((await service.create(context, { ...draft, scopes: ["staff.accounts.manage"] })).reason, "invalid_account");
    assert.equal((await service.create(context, { ...draft, role: "autre-role" })).reason, "permission_denied");
    const pending = await service.create(context, draft);
    assert.equal(pending.status, "pending_verification");
    const uid = pending.uid;
    assert.equal((await db.doc("staffAccess/" + uid).get()).get("active"), false);
    assert.deepEqual(await service.create(context, draft), { ...pending, replayed: true });
    assert.equal((await service.create(context, { ...draft, displayName: "Autre nom fictif" })).reason, "operation_conflict");
    assert.equal((await service.create(context, { ...draft,
      operationId: "b87160d1-1f0a-4d4c-92b0-63e79f5322bc" })).reason, "identity_conflict");
    const change = (operation, revision, extra = {}) => service.change(context, { uid, operation, revision, ...extra });
    assert.equal((await change("activate", 1)).reason, "verification_required");
    await auth.updateUser(uid, { emailVerified: true });
    assert.equal((await change("activate", 1)).status, "active");
    assert.equal((await change("update", 1, draft)).reason, "revision_conflict");
    assert.equal((await change("update", 2, { role: "agent", scopes: ["attendance.read"] })).revision, 3);
    assert.deepEqual((await db.doc("staffAccess/" + uid).get()).get("scopes"), ["attendance.read"]);
    failDisable = true;
    assert.equal((await change("suspend", 3)).reason, "auth_reconciliation_required");
    assert.equal((await db.doc("staffAccess/" + uid).get()).get("active"), false);
    assert.equal((await auth.getUser(uid)).disabled, false);
    failDisable = false;
    assert.equal((await change("suspend", 4)).replayed, true);
    assert.equal((await auth.getUser(uid)).disabled, true);
    assert.equal((await change("revoke", 4)).status, "revoked");
    assert.equal((await change("activate", 5)).reason, "invalid_transition");
    assert.equal((await db.doc("staffAccountAudit/" + uid + "_4").get()).get("action"), "suspend");
    await auth.setCustomUserClaims(admin, {});
    assert.equal((await change("revoke", 5)).reason, "permission_denied");
  } finally {
    await deleteApp(app);
  }
});
