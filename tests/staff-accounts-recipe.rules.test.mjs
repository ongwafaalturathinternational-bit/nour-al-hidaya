import assert from "node:assert/strict";
import test from "node:test";
import { startStaffAccountsRecipe } from "../scripts/staff-accounts-recipe.mjs";

test("la recette HTTP sépare la préparation, la boîte du titulaire, l’acceptation et l’activation", async () => {
  const { origin, close } = await startStaffAccountsRecipe();
  try {
    const page = await fetch(origin + "/titulaire");
    assert.equal(page.status, 200);
    assert.match(await page.text(), /Accepter l’invitation/);
    const session = (profile, source = origin) => fetch(origin + "/api/session/" + profile, {
      method: "POST", headers: { Origin: source }
    });
    assert.equal((await session("gestionnaire", "http://127.0.0.1:1")).status, 403);
    assert.equal((await session("titulaire")).status, 401);
    const manager = await (await session("gestionnaire")).json();
    const command = async (route, token, data = {}) => {
      const response = await fetch(origin + "/api/staff/accounts/" + route, {
        method: "POST", headers: { Origin: origin, Authorization: "Bearer " + token, "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });
      assert.equal(response.headers.get("Cache-Control"), "private, no-store");
      return { code: response.status, ...await response.json() };
    };
    const create = { email: manager.email, displayName: "Titulaire fictif", role: "agent",
      scopes: ["attendance.read"], operationId: crypto.randomUUID() };
    assert.equal((await command("create", manager.token, { ...create, email: "autre@example.invalid" })).code, 400);
    const { uid, revision, ...preparation } = await command("create", manager.token, create);
    assert.deepEqual(preparation, { code: 200, ok: true, status: "pending_verification", replayed: false });
    assert.equal(revision, 1);
    assert.equal((await command("create", manager.token, create)).uid, uid);
    const delivery = { uid, revision, purpose: "invitation", operationId: crypto.randomUUID() };
    assert.deepEqual(await command("deliver", manager.token, delivery), { code: 200, ok: true, state: "delivered" });
    assert.equal((await command("inbox", manager.token)).code, 403);
    const holderSession = await (await session("titulaire")).json();
    assert.deepEqual(Object.keys(holderSession), ["token"]);
    const activate = { uid, operation: "activate", revision };
    assert.equal((await command("change", manager.token, activate)).reason, "verification_required");
    const envelope = await command("inbox", holderSession.token);
    assert.equal(envelope.status, "address_verified");
    assert.deepEqual(Object.keys(envelope).sort(), ["code", "deliveryId", "status"]);
    const verifiedHolder = await (await session("titulaire")).json();
    assert.equal((await command("change", manager.token, activate)).reason, "invitation_acceptance_required");
    const acceptance = { deliveryId: envelope.deliveryId };
    assert.equal((await command("accept", manager.token, acceptance)).code, 403);
    assert.deepEqual(await command("accept", verifiedHolder.token, acceptance), { code: 200, ok: true, replayed: false });
    assert.deepEqual(await command("accept", verifiedHolder.token, acceptance), { code: 200, ok: true, replayed: true });
    assert.equal((await command("change", verifiedHolder.token, activate)).code, 403);
    assert.deepEqual(await command("change", manager.token, activate),
      { code: 200, ok: true, status: "active", uid, revision: 2, replayed: false });
    assert.equal((await command("change", manager.token, { uid, operation: "suspend", revision: 2 })).status, "suspended");
  } finally {
    await close();
  }
});
