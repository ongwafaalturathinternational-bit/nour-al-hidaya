import assert from "node:assert/strict";
import test from "node:test";
import { initializeApp, deleteApp } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { createGovernanceRecipe } from "../scripts/governance-recipe-data.mjs";
import { startGovernanceRecipeServer } from "../scripts/governance-recipe.mjs";

test("la recette locale distingue signatures, adoption, autorisation et exécution", async () => {
  const app = initializeApp({ projectId: "wat-connect-staging" }, "gouvernance-recette-http");
  let server;
  try {
    const recipe = await createGovernanceRecipe({ app, getFirestore, serverTimestamp: FieldValue.serverTimestamp });
    server = await startGovernanceRecipeServer(recipe);
    const query = async (path, options) => {
      const response = await fetch(server.origin + path, options);
      return { status: response.status, data: await response.json() };
    };
    const post = step => query("/api/" + step, { method: "POST", headers: { Origin: server.origin } });
    const page = await fetch(server.origin + "/");
    assert.match(await page.text(), /Recette institutionnelle WAT Connect/);
    const start = await query("/api/state");
    assert.equal(start.data.state.meeting.present, 2);
    assert.equal(start.data.state.meeting.proxies, 1);
    assert.equal(start.data.state.pieces.length, 10);
    assert.equal(start.data.state.pieces.some(piece => piece.verified), false);
    assert.doesNotMatch(JSON.stringify(start.data), /digest|submittedBy|recette-[a-f0-9]{8}/);

    assert.equal((await query("/api/pieces", { method: "POST" })).status, 403);
    assert.equal((await post("minutes")).data.reason, "original_unverified");
    assert.equal((await post("signature")).status, 404);
    assert.equal((await post("execution")).data.reason, "decision_not_executable");
    assert.equal((await post("pieces")).data.state.pieces.every(piece => piece.verified), true);
    assert.equal((await post("minutes")).data.state.minutesRevision, 1);
    assert.equal((await post("minutes")).data.state.minutesRevision, 1);
    const signed = await post("signatures");
    assert.equal(signed.status, 200, JSON.stringify(signed.data));
    assert.equal(signed.data.state.qualified, true);
    assert.equal(signed.data.state.authorized, false);
    assert.equal((await post("execution")).data.reason, "decision_not_executable");
    assert.equal((await post("authorization")).data.reason, "adoption_required");
    const adopted = await post("adoption");
    assert.equal(adopted.data.state.adopted, true);
    assert.equal(adopted.data.state.authorized, false);
    assert.equal((await post("execution")).data.reason, "decision_not_executable");
    assert.equal((await post("authorization")).data.state.authorized, true);
    const executed = await post("execution");
    assert.equal(executed.status, 200, JSON.stringify(executed.data));
    assert.equal(executed.data.state.executed, true);
    assert.equal((await post("execution")).data.state.executed, true);
  } finally {
    await server?.close();
    await deleteApp(app);
  }
});
