import assert from "node:assert/strict";
import test from "node:test";
import { reconciliationFixture, startTerrainFinanceRecipe } from "../scripts/terrain-finance-recipe.mjs";
import { reconciliationRecipePath } from "../workers/field-api/src/reconciliation-recipe-http.mjs";

test("la consultation Terrain–Finance relit les deux habilitations et masque les preuves privées", async () => {
  const { origin, close, revoke } = await startTerrainFinanceRecipe();
  try {
    const page = await fetch(origin);
    assert.equal(page.status, 200);
    assert.match(await page.text(), /Révision Finance périmée/);
    const session = async profile => {
      const result = await fetch(origin + "/api/session/" + profile, { method: "POST", headers: { Origin: origin } });
      assert.equal(result.status, 200);
      return (await result.json()).token;
    };
    const [combined, terrain] = await Promise.all([session("rapprochement"), session("terrain")]);
    const { projectId, references } = reconciliationFixture;
    const query = async (token, movementReference, extra = {}) => {
      const result = await fetch(origin + reconciliationRecipePath, {
        method: "POST",
        headers: { Origin: origin, "Content-Type": "application/json", ...(token && { Authorization: "Bearer " + token }) },
        body: JSON.stringify({ projectId, movementReference, ...extra })
      });
      assert.equal(result.headers.get("Cache-Control"), "private, no-store");
      return { code: result.status, data: await result.json() };
    };
    assert.equal((await query(null, references.matched)).code, 401);
    assert.equal((await query(terrain, references.matched)).code, 403);
    assert.equal((await query(combined, references.matched, { actorUid: "autre-compte" })).code, 400);
    assert.equal((await query(combined, references.matched, { financeId: "autre-ecriture" })).code, 400);
    assert.equal((await query(combined, references.matched, { projectId: "autre-projet" })).code, 403);
    const matched = await query(combined, references.matched);
    assert.deepEqual(matched, {
      code: 200, data: { status: "matched", movementReference: references.matched, stockRevision: 2,
        movementType: "distribution", units: 7, fiscalYear: "2096", financeRevision: 8, amountXof: 31500 }
    });
    assert.doesNotMatch(JSON.stringify(matched), /tiers-prive|original-prive|ecriture-fictive/);
    assert.deepEqual(await query(combined, references.unlinked), {
      code: 200, data: { status: "unlinked", movementReference: references.unlinked, stockRevision: 2 }
    });
    assert.deepEqual(await query(combined, references.stale), { code: 409, data: { reason: "finance_revision_changed" } });
    await revoke();
    assert.deepEqual(await query(combined, references.matched), { code: 403, data: { reason: "permission_denied" } });
  } finally {
    await close();
  }
});
