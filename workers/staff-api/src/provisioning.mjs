import { isRegistrationOperationId, registrationOperation } from "../../learning-api/src/registration-idempotency.js";

const local = /^(127\.0\.0\.1|localhost|\[::1\]):\d+$/;
const managedBy = "staff-provisioning-v1";
const id = value => typeof value === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(value);
const scope = value => typeof value === "string" && /^[a-z][a-z0-9]*(?:\.[a-z][a-z0-9]*){1,4}$/.test(value);
const refuse = reason => ({ ok: false, reason });

// Le contexte provient d'un futur adaptateur de session et d'App Check déjà vérifiés.
// Aucun gestionnaire HTTP ni compte distant n'est raccordé à ce service de recette.
export function createDemoStaffProvisioning({
  app, getAuth, getFirestore, appCheckAppId, canGrant, serverTimestamp, receiptKey,
  authorizeDelivery, dispatchActionOnce, deliveryTtlMs, deliveryClock = Date.now
}) {
  if (app?.options?.projectId !== "demo-wat-connect" ||
      !local.test(process.env.FIRESTORE_EMULATOR_HOST ?? "") || !local.test(process.env.FIREBASE_AUTH_EMULATOR_HOST ?? "")) {
    throw new Error("Provisionnement réservé aux émulateurs locaux du projet de démonstration.");
  }
  if (!appCheckAppId || typeof canGrant !== "function" || typeof serverTimestamp !== "function" || !receiptKey) {
    throw new TypeError("Politique, attestation applicative et clé de recette requises.");
  }
  const auth = getAuth(app);
  const db = getFirestore(app);

  async function currentAdmin(context) {
    const uid = context?.auth?.uid;
    const issued = context?.auth?.authTime;
    if (!id(uid) || !Number.isSafeInteger(issued) || issued < 0 ||
        context.auth.watAdmin !== true || context.app?.appId !== appCheckAppId) return null;
    const user = await getIdentity(uid);
    if (!user) return null;
    const validAfter = Date.parse(user.tokensValidAfterTime);
    return user.uid === uid && user.emailVerified === true && user.disabled === false &&
      user.customClaims?.watAdmin === true && Number.isFinite(validAfter) && issued >= Math.floor(validAfter / 1000) ? uid : null;
  }

  function transaction(actorUid, handler) {
    return db.runTransaction(async tx => {
      const read = path => tx.get(db.doc(path)).then(record => record.exists ? record.data() : null);
      const access = await read("staffAccess/" + actorUid);
      if (access?.active !== true || !Array.isArray(access.scopes) || !access.scopes.includes("staff.accounts.manage")) {
        return refuse("permission_denied");
      }
      return handler(tx, read);
    });
  }

  async function getIdentity(uid) {
    try { return await auth.getUser(uid); }
    catch (error) {
      if (error?.code === "auth/user-not-found") return null;
      throw error;
    }
  }

  function permissions(input) {
    if (!id(input?.role) || !Array.isArray(input.scopes) || input.scopes.length > 100 ||
        !input.scopes.every(scope) || new Set(input.scopes).size !== input.scopes.length ||
        input.scopes.includes("staff.accounts.manage")) return null;
    return { role: input.role, scopes: [...input.scopes].sort() };
  }

  function audit(tx, uid, revision, actorUid, action) {
    tx.create(db.doc("staffAccountAudit/" + uid + "_" + revision),
      { uid, revision, actorUid, action, recordedAt: serverTimestamp() });
  }

  return {
    async create(context, input) {
      const actorUid = await currentAdmin(context);
      if (!actorUid) return refuse("permission_denied");
      const grants = permissions(input);
      const email = typeof input?.email === "string" ? input.email.trim().toLowerCase() : "";
      const displayName = typeof input?.displayName === "string" ? input.displayName.trim() : "";
      if (!grants || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
          displayName.length < 2 || displayName.length > 120 || !isRegistrationOperationId(input.operationId)) {
        return refuse("invalid_account");
      }
      const identity = await registrationOperation({
        namespace: "staff-provisioning:" + actorUid, operationId: input.operationId, key: receiptKey,
        payload: { email, displayName, ...grants }
      });
      const uid = "staff-" + identity.receiptId;
      const intent = "staffProvisioningReceipts/" + identity.receiptId;
      const matchesIntent = record => record?.fingerprint === identity.fingerprint &&
        record.uid === uid && record.actorUid === actorUid;
      let reserved;
      try {
        reserved = await transaction(actorUid, async (tx, read) => {
          if (await canGrant({ actorUid, ...grants, read }) !== true) return refuse("permission_denied");
          const record = await read(intent);
          if (record && !matchesIntent(record)) return refuse("operation_conflict");
          if (!record) tx.create(db.doc(intent), {
            fingerprint: identity.fingerprint, uid, actorUid, stage: "reserved", at: serverTimestamp()
          });
          return { ok: true };
        });
      } catch {
        return refuse("firestore_reconciliation_required");
      }
      if (!reserved.ok) return reserved;
      let person;
      try {
        person = await getIdentity(uid);
        if (!person) {
          try {
            person = await auth.createUser({ uid, email, displayName, emailVerified: false, disabled: false });
          } catch (error) {
            if (error?.code !== "auth/email-already-exists" && error?.code !== "auth/uid-already-exists") throw error;
            person = await getIdentity(uid);
            if (!person) return refuse("identity_conflict");
          }
        }
      } catch {
        return refuse("auth_reconciliation_required");
      }
      if (person.uid !== uid || person.email !== email || person.customClaims?.watAdmin === true) return refuse("identity_conflict");
      if (await currentAdmin(context) !== actorUid) return refuse("permission_denied");
      try {
        return await transaction(actorUid, async (tx, read) => {
          const path = "staffAccess/" + uid;
          const [receipt, existing] = await Promise.all([read(intent), read(path)]);
          if (!matchesIntent(receipt)) return refuse("operation_conflict");
          if (receipt.stage === "finalized" && !existing) return refuse("firestore_reconciliation_required");
          if (existing && (existing.managedBy !== managedBy || existing.email !== email)) return refuse("identity_conflict");
          if (await canGrant({ actorUid, ...grants, read }) !== true) return refuse("permission_denied");
          if (receipt.stage !== "finalized") tx.update(db.doc(intent), { stage: "finalized", completedAt: serverTimestamp() });
          if (existing) {
            return { ok: true, uid, revision: existing.revision, status: existing.status, replayed: true };
          }
          const revision = 1;
          const status = "pending_verification";
          tx.create(db.doc(path), { email, displayName, ...grants, active: false, managedBy, revision, status,
            createdAt: serverTimestamp(), createdBy: actorUid, updatedAt: serverTimestamp(), updatedBy: actorUid });
          audit(tx, uid, revision, actorUid, "create");
          return { ok: true, uid, revision, status, replayed: false };
        });
      } catch {
        return refuse("firestore_reconciliation_required");
      }
    },

    async deliverAction(context, input) {
      // La remise et ses secrets appartiennent au canal privé. Il doit dédupliquer le même deliveryId après un accusé perdu.
      if (typeof authorizeDelivery !== "function" || typeof dispatchActionOnce !== "function" ||
          !Number.isSafeInteger(deliveryTtlMs) || deliveryTtlMs < 1 || typeof deliveryClock !== "function") {
        return refuse("delivery_unavailable");
      }
      const actorUid = await currentAdmin(context);
      const { uid, operationId, revision, purpose } = input ?? {};
      if (!actorUid || uid === actorUid) return refuse("permission_denied");
      if (!id(uid) || !isRegistrationOperationId(operationId) || !Number.isSafeInteger(revision) ||
          revision < 1 || !["invitation", "recovery"].includes(purpose)) return refuse("invalid_delivery");
      const target = await getIdentity(uid);
      if (!target?.email || target.disabled !== false || target.customClaims?.watAdmin === true ||
          await currentAdmin(context) !== actorUid) return refuse("permission_denied");
      const identity = await registrationOperation({
        namespace: "staff-account-delivery:" + actorUid, operationId, key: receiptKey,
        payload: { uid, revision, purpose }
      });
      const path = "staffDeliveryReceipts/" + identity.receiptId;
      const windowPath = "staffDeliveryWindows/" + uid + "/actions/" + purpose;
      const checkDelivery = reserve => transaction(actorUid, async (tx, read) => {
        const record = await read("staffAccess/" + uid);
        const grants = permissions(record);
        if (!grants || record.managedBy !== managedBy || record.email !== target.email ||
            await canGrant({ actorUid, targetUid: uid, operation: purpose, ...grants, read }) !== true ||
            await authorizeDelivery({ actorUid, uid, purpose, email: target.email, read }) !== true) {
          return refuse("permission_denied");
        }
        const [previous, window] = await Promise.all([read(path), read(windowPath)]);
        if (!reserve && previous?.state !== "pending" && previous?.state !== "delivered") return refuse("delivery_unavailable");
        if (previous && previous.fingerprint !== identity.fingerprint) return refuse("operation_conflict");
        const now = deliveryClock();
        if (!Number.isSafeInteger(now) || now < 0 || !Number.isSafeInteger(now + deliveryTtlMs)) {
          return refuse("delivery_unavailable");
        }
        if (previous && !Number.isSafeInteger(previous.expiresAt)) return refuse("delivery_expiry_unavailable");
        if (previous && previous.expiresAt <= now) return refuse("delivery_expired");
        if (window && !Number.isSafeInteger(window.expiresAt)) return refuse("delivery_expiry_unavailable");
        if (previous && (window?.deliveryId !== identity.receiptId || window.expiresAt !== previous.expiresAt)) {
          return refuse("delivery_superseded");
        }
        if (previous?.state === "delivered") return { ok: true, state: "delivered" };
        if (record.revision !== revision) return refuse("revision_conflict");
        const ready = purpose === "invitation"
          ? record.status === "pending_verification" && typeof target.emailVerified === "boolean"
          : target.emailVerified === true;
        if (!ready) return refuse("invalid_transition");
        const expiresAt = previous?.expiresAt ?? now + deliveryTtlMs;
        const requiresEmailVerification = previous?.requiresEmailVerification ??
          (purpose === "invitation" && !target.emailVerified);
        if (!previous) {
          // Le titulaire et l’action ne disposent que d’une remise simultanée, même entre deux gestionnaires.
          if (window && window.expiresAt > now) return refuse("delivery_active");
          if (purpose === "invitation" && window?.deliveryId) {
            const priorInvitation = await read("staffDeliveryReceipts/" + window.deliveryId);
            if (priorInvitation?.revision === revision && priorInvitation.acceptedAt) return refuse("invalid_transition");
          }
          tx.create(db.doc(path), {
            uid, actorUid, purpose, revision, expiresAt, fingerprint: identity.fingerprint, requiresEmailVerification,
            state: "pending", requestedAt: serverTimestamp()
          });
          tx.set(db.doc(windowPath), { deliveryId: identity.receiptId, expiresAt });
        }
        return { ok: true, state: "pending", expiresAt, requiresEmailVerification };
      });
      const delivery = await checkDelivery(true);
      if (!delivery.ok || delivery.state === "delivered") return delivery;
      const latestTarget = await getIdentity(uid);
      if (await currentAdmin(context) !== actorUid || latestTarget?.email !== target.email ||
          latestTarget.disabled !== false || latestTarget.emailVerified !== target.emailVerified ||
          latestTarget.customClaims?.watAdmin === true) return refuse("permission_denied");
      const confirmed = await checkDelivery(false);
      if (!confirmed.ok || confirmed.state === "delivered") return confirmed;
      if (deliveryClock() >= confirmed.expiresAt) return refuse("delivery_expired");
      try {
        const acknowledged = await dispatchActionOnce({
          uid, purpose, to: target.email, deliveryId: identity.receiptId, expiresAt: confirmed.expiresAt,
          requiresEmailVerification: confirmed.requiresEmailVerification
        });
        if (acknowledged !== true) return refuse("delivery_unconfirmed");
        await db.runTransaction(async tx => {
          const ref = db.doc(path);
          const receipt = (await tx.get(ref)).data();
          if (receipt?.fingerprint !== identity.fingerprint) throw new Error("Reçu de remise indisponible");
          if (receipt.state === "pending") tx.update(ref, { state: "delivered", deliveredAt: serverTimestamp() });
        });
      } catch {
        return refuse("delivery_unconfirmed");
      }
      return { ok: true, state: "delivered" };
    },

    async acceptInvitation(context, { deliveryId } = {}) {
      const uid = context?.auth?.uid;
      const issued = context?.auth?.authTime;
      if (!id(uid) || !Number.isSafeInteger(issued) || issued < 0 || context.app?.appId !== appCheckAppId ||
          typeof deliveryId !== "string" || !/^[a-f0-9]{64}$/.test(deliveryId)) return refuse("invitation_unavailable");
      const target = await getIdentity(uid);
      const validAfter = Date.parse(target?.tokensValidAfterTime);
      if (target?.uid !== uid || target.emailVerified !== true || target.disabled !== false ||
          target.customClaims?.watAdmin === true || !Number.isFinite(validAfter) || issued < Math.floor(validAfter / 1000)) {
        return refuse("invitation_unavailable");
      }
      return db.runTransaction(async tx => {
        const receiptRef = db.doc("staffDeliveryReceipts/" + deliveryId);
        const [staff, window, receipt] = (await tx.getAll(
          db.doc("staffAccess/" + uid), db.doc("staffDeliveryWindows/" + uid + "/actions/invitation"), receiptRef
        )).map(doc => doc.data());
        const now = deliveryClock();
        if (staff?.managedBy !== managedBy || staff.status !== "pending_verification" || staff.email !== target.email ||
            receipt?.uid !== uid || receipt.purpose !== "invitation" || receipt.state !== "delivered" ||
            receipt.revision !== staff.revision || window?.deliveryId !== deliveryId ||
            window.expiresAt !== receipt.expiresAt || !Number.isSafeInteger(receipt.expiresAt) ||
            !Number.isSafeInteger(now) || now < 0 || now >= receipt.expiresAt) return refuse("invitation_unavailable");
        if (receipt.acceptedAt) return { ok: true, replayed: true };
        tx.update(receiptRef, { acceptedAt: serverTimestamp() });
        return { ok: true, replayed: false };
      });
    },

    async change(context, input) {
      const actorUid = await currentAdmin(context);
      if (!actorUid || input?.uid === actorUid) return refuse("permission_denied");
      const { uid, operation, revision } = input ?? {};
      if (!id(uid) || !Number.isSafeInteger(revision) || revision < 1 ||
          !["activate", "update", "suspend", "revoke"].includes(operation)) return refuse("invalid_account");
      const grants = operation === "update" ? permissions(input) : null;
      if (operation === "update" && !grants) return refuse("invalid_account");
      const target = await getIdentity(uid);
      if (target?.customClaims?.watAdmin === true) return refuse("permission_denied");
      if (await currentAdmin(context) !== actorUid) return refuse("permission_denied");
      return transaction(actorUid, async (tx, read) => {
        const path = "staffAccess/" + uid;
        const record = await read(path);
        if (record?.managedBy !== managedBy) return refuse("permission_denied");
        if (record.revision !== revision || revision >= Number.MAX_SAFE_INTEGER) return refuse("revision_conflict");
        const previousGrants = permissions(record);
        if (!previousGrants) return refuse("permission_denied");
        const permits = async proposed =>
          await canGrant({ actorUid, targetUid: uid, operation, ...proposed, read }) === true;
        let nextGrants = {};
        if (operation === "update") {
          if (!target || target.email !== record.email || !await permits(grants)) return refuse("permission_denied");
          if (grants.role !== previousGrants.role) {
            // Un changement de rôle remplace aussi les pouvoirs liés au rôle actuel.
            if (!await permits(previousGrants)) return refuse("permission_denied");
            nextGrants = grants;
          } else {
            // La liste soumise remplace uniquement les droits du périmètre que le gestionnaire peut administrer.
            const retained = [];
            for (const item of previousGrants.scopes) {
              if (!await permits({ role: previousGrants.role, scopes: [item] })) retained.push(item);
            }
            nextGrants = permissions({ role: grants.role, scopes: [...new Set([...grants.scopes, ...retained])] });
            if (!nextGrants) return refuse("invalid_account");
          }
        } else if (!await permits(previousGrants)) {
          // Activer, suspendre ou révoquer une fiche complète requiert le pouvoir sur tous ses droits d'équipe.
          return refuse("permission_denied");
        }
        const nextStatus = operation === "suspend" ? "suspended" : operation === "revoke" ? "revoked" : record.status;
        if (["suspend", "revoke"].includes(operation) && nextStatus === record.status) {
          return { ok: true, uid, status: record.status, revision, replayed: true };
        }
        if (record.status === "revoked") return refuse("invalid_transition");
        if (operation === "activate" && (record.status !== "pending_verification" ||
            target?.emailVerified !== true || target.disabled !== false || target.email !== record.email)) {
          return refuse("verification_required");
        }
        if (operation === "activate") {
          const window = await read("staffDeliveryWindows/" + uid + "/actions/invitation");
          const receipt = typeof window?.deliveryId === "string" && /^[a-f0-9]{64}$/.test(window.deliveryId)
            ? await read("staffDeliveryReceipts/" + window.deliveryId) : null;
          if (receipt?.uid !== uid || receipt.purpose !== "invitation" || receipt.state !== "delivered" ||
              receipt.revision !== revision || receipt.expiresAt !== window.expiresAt || !receipt.acceptedAt) {
            return refuse("invitation_acceptance_required");
          }
        }
        const status = operation === "activate" ? "active" : nextStatus;
        // L'accès d'équipe dépend de staffAccess. L'identité et ses usages personnels restent distincts.
        tx.update(db.doc(path), { ...nextGrants, status, active: status === "active",
          revision: revision + 1, updatedAt: serverTimestamp(), updatedBy: actorUid });
        audit(tx, uid, revision + 1, actorUid, operation);
        return { ok: true, uid, status, revision: revision + 1, replayed: false };
      });
    }
  };
}
