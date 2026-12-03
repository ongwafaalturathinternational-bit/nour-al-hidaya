import assert from "node:assert/strict";
import test from "node:test";
import { initializeApp, deleteApp } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { createGovernanceRecipe } from "../scripts/governance-recipe-data.mjs";
import { startGovernanceRecipeServer } from "../scripts/governance-recipe.mjs";
import { mandateCovers } from "../workers/finance-api/src/institutional-approval.mjs";

test("les actes contrôlés, la séparation des profils et la révision protègent le registre de mandats", async () => {
  const app = initializeApp({ projectId: "wat-connect-staging" }, "gouvernance-registre-mandats");
  let server;
  try {
    const recipe = await createGovernanceRecipe({ app, getFirestore, serverTimestamp: FieldValue.serverTimestamp });
    server = await startGovernanceRecipeServer(recipe);
    const call = async (profile, command) => {
      const response = await fetch(server.origin + "/api/mandats?" + new URLSearchParams({ profile }), command ? {
        method: "POST", body: JSON.stringify(command),
        headers: { Origin: server.origin, "Content-Type": "application/json" }
      } : undefined);
      return { status: response.status, ...await response.json() };
    };
    assert.match(await (await fetch(server.origin + "/mandats")).text(), /Mandats et délégations/);
    const draft = {
      holder: "president", type: "delegated", startsOn: "2026-12-01", endsOn: "2026-12-20",
      scope: "meeting.minutes.sign", exclusion: null
    };
    const prepare = { operation: "prepare", operationId: "c87160d1-1f0a-4d4c-92b0-63e79f5322bc", draft };
    assert.equal((await call("secretary", { ...prepare, operationId: null })).reason, "invalid_request");
    assert.equal((await call("secretary", { ...prepare, draft: { ...draft, endsOn: "2027-01-01" } })).reason, "invalid_request");
    assert.equal((await call("secretary", { ...prepare, draft: { ...draft, scope: "meeting.notice.issue" } })).reason, "invalid_request");
    const preparations = await Promise.all([call("secretary", prepare), call("secretary", prepare)]);
    assert.equal(preparations.filter(result => result.ok && result.replayed).length, 1);
    const prepared = preparations.find(result => result.ok && !result.replayed);
    assert.equal(prepared.status, 200);
    const { id } = prepared.dossier;
    assert.equal(preparations[0].dossier.id, preparations[1].dossier.id);
    assert.equal((await call("secretary", { ...prepare, draft: { ...draft, endsOn: "2026-12-19" } })).reason, "operation_conflict");
    assert.equal((await call("secretary")).dossiers.filter(dossier => dossier.id === id).length, 1);
    const act = (profile, operation, revision) => call(profile, { operation, id, revision });
    assert.deepEqual(await call("external"), { status: 403, ok: false, reason: "permission_denied" });
    assert.equal((await act("secretary", "review", 1)).status, 403);
    assert.equal((await act("authority", "review", 1)).reason, "mandate_evidence_changed");
    assert.equal((await recipe.dispatch("pieces")).ok, true);
    assert.equal((await act("authority", "review", 1)).dossier.status, "reviewed");
    assert.equal((await act("authority", "activate", 2)).status, 403);
    assert.equal((await act("administrator", "activate", 1)).reason, "revision_conflict");
    const applied = (await act("administrator", "activate", 2)).dossier;
    assert.equal(applied.usable, true);
    assert.deepEqual(applied.expiryNotice, { reference: id, dueOn: "2026-12-20" });
    assert.doesNotMatch(JSON.stringify(await call("holder")), /digest|submittedBy|issuerUid/);

    const db = getFirestore(app);
    const proofs = await db.collection("governanceMandates").get();
    const effectiveRef = proofs.docs.find(doc => doc.id.endsWith("-" + id)).ref;
    const active = (await effectiveRef.get()).data();
    const actor = { actorUid: active.holderUid, function: active.function, recordedOn: "2026-12-02" };
    const action = { id: "autre-dossier", action: draft.scope, actDate: "2026-12-02" };
    assert.equal(mandateCovers(active, actor, action, action.actDate), true);
    assert.equal((await act("holder", "recuse", 3)).dossier.usable, false);
    const recused = (await effectiveRef.get()).data();
    assert.equal(mandateCovers(recused, actor, action, action.actDate), true);
    assert.equal(mandateCovers(recused, actor, { ...action, id: recused.recusedDossiers[0] }, action.actDate), false);
    assert.equal((await act("authority", "revoke", 4)).dossier.status, "revoked");
    const revoked = (await effectiveRef.get()).data();
    assert.equal(mandateCovers(revoked, actor, action, action.actDate), false);
    const namespace = effectiveRef.id.slice(0, -(id.length + 1));
    const trace = await db.doc("governanceMandateWorkspaces/" + namespace + "/historique/" + id + "_3").get();
    assert.equal(trace.get("status"), "active");
    assert.equal(trace.get("operation"), "activate");
    assert.equal(trace.get("evidence")[0].digest, active.authorityActDigest);
  } finally {
    await server?.close();
    await deleteApp(app);
  }
});
