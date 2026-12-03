import assert from "node:assert/strict";
import test from "node:test";
import { createHash, randomUUID } from "node:crypto";
import { initializeApp, deleteApp } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { createGovernanceRecipe } from "../scripts/governance-recipe-data.mjs";
import { startGovernanceRecipeServer } from "../scripts/governance-recipe.mjs";
import { createCorrespondenceRecipe } from "../scripts/governance-correspondence-data.mjs";

test("le courrier réserve les pièces à son périmètre et le remplacement invalide l’autorisation liée à l’ancienne version", async () => {
  const app = initializeApp({ projectId: "wat-connect-staging" }, "gouvernance-recette-courrier");
  let server;
  try {
    const recipe = await createGovernanceRecipe({ app, getFirestore, serverTimestamp: FieldValue.serverTimestamp });
    server = await startGovernanceRecipeServer(recipe);
    const call = async (profile, command) => {
      const response = await fetch(server.origin + "/api/courrier?" + new URLSearchParams({ profile }), command ? {
        method: "POST", body: JSON.stringify(command),
        headers: { Origin: server.origin, "Content-Type": "application/json" }
      } : undefined);
      return { status: response.status, ...await response.json() };
    };
    const act = (profile, operation, revision) => call(profile, { operation, revision });
    assert.match(await (await fetch(server.origin + "/courrier")).text(), /Courrier et GED/);
    assert.equal((await call("external")).status, 403);
    assert.equal((await call("verifier")).dossier, null);
    assert.equal((await call("secretary")).dossier.status, "received");
    assert.equal((await act("secretary", "assign", 1)).dossier.status, "assigned");
    assert.equal((await act("secretary", "verify", 2)).status, 403);
    assert.equal((await act("verifier", "verify", 2)).dossier.status, "qualified");
    assert.equal((await act("secretary", "archive", 3)).dossier.status, "archived");
    for (const step of ["pieces", "minutes", "signatures", "adoption", "authorization"]) {
      assert.equal((await recipe.dispatch(step)).ok, true, step);
    }

    const content = "Pièce fictive de remplacement, journaux exempts de contenu.";
    const replaced = await call("secretary", { operation: "replace", revision: 4, content, classification: "restreint" });
    assert.equal(replaced.dossier.version, 2);
    assert.equal(replaced.dossier.originalChecked, false);
    assert.equal((await call("verifier")).dossier, null);
    assert.deepEqual((await call("secretary")).versions, [{ status: "archived", classification: "interne", version: 1 }]);
    assert.equal(recipe.state().minutesObsolete, true);
    assert.equal((await recipe.dispatch("execution")).reason, "minutes_changed");
    assert.equal((await recipe.dispatch("minutes")).reason, "original_unverified");
    assert.equal((await act("secretary", "assign", 4)).reason, "revision_conflict");
    assert.equal((await act("secretary", "assign", 5)).dossier.status, "assigned");
    assert.equal((await act("verifier", "return", 6)).dossier.status, "returned");
    const corrected = await call("secretary", {
      operation: "replace", revision: 7, content: content + " Correction.", classification: "restreint"
    });
    assert.equal(corrected.dossier.version, 3);
    assert.equal((await act("secretary", "assign", 8)).dossier.status, "assigned");
    assert.equal((await act("verifier", "verify", 9)).dossier.originalChecked, true);
    assert.equal((await recipe.dispatch("execution")).reason, "minutes_changed");
    const privateView = JSON.stringify(await call("verifier"));
    assert.doesNotMatch(privateView, /digest|Pièce fictive de remplacement|submittedBy/);
    const revised = await recipe.dispatch("minutes");
    assert.equal(revised.state.minutesRevision, 2);
    assert.equal(revised.state.minutesObsolete, false);
    assert.equal(revised.state.qualified, false);
    assert.equal(revised.state.authorized, false);
    assert.equal((await recipe.dispatch("adoption")).reason, "signature_required");
    assert.equal((await recipe.dispatch("execution")).reason, "decision_not_executable");
    assert.equal((await recipe.dispatch("signatures")).state.qualified, true);
    assert.equal((await recipe.dispatch("execution")).reason, "decision_not_executable");
    assert.equal((await recipe.dispatch("adoption")).state.authorized, false);
    assert.equal((await recipe.dispatch("authorization")).state.authorized, true);
    assert.equal((await recipe.dispatch("execution")).state.executed, true);
    const db = getFirestore(app);
    const signed = (await db.collection("governanceQualifiedMinutes").get()).docs.map(doc => doc.data());
    const revisedMinutes = signed.find(record => record.revision === 2);
    const originalMinutes = signed.find(record => record.id === revisedMinutes.id && record.revision === 1);
    assert.ok(originalMinutes);
    assert.notEqual(originalMinutes.evidenceDigest, revisedMinutes.evidenceDigest);
    assert.equal(originalMinutes.signatureIds.some(id => revisedMinutes.signatureIds.includes(id)), false);
  } finally {
    await server?.close();
    await deleteApp(app);
  }
});

test("l’archivage relit les octets de la version vérifiée et scelle sa référence privée", async () => {
  const app = initializeApp({ projectId: "wat-connect-staging" }, "gouvernance-archives-version");
  try {
    const db = getFirestore(app);
    const namespace = "courrier-archive-" + randomUUID();
    const id = namespace + "-piece";
    const authority = "autorite-fictive";
    const meetingId = "reunion-fictive";
    const key = id + "_1";
    const original = Buffer.from("Pièce d’archive fictive");
    const digest = createHash("sha256").update(original).digest("hex");
    const bytesByVersion = new Map([[key, original]]);
    const clerk = "secretaire-fictif";
    await db.batch()
      .create(db.doc("governanceOriginalHeads/" + id), { revision: 1 })
      .create(db.doc("governanceOriginalVersions/" + key), {
        id, revision: 1, kind: "document", submittedBy: clerk, digest, authority, meetingId
      })
      .create(db.doc("governanceOriginalContentChecks/" + key), { digest, verifiedBy: "controleur-fictif" })
      .commit();
    const service = await createCorrespondenceRecipe({
      db, namespace, authority, meetingId, document: { id }, actors: { secretary: clerk, verifier: "controleur-fictif" },
      bytesByVersion, serverTimestamp: FieldValue.serverTimestamp,
      circuits: { verifyOriginal: () => ({ ok: true }) }, onVerification() {}
    });
    await service.change("secretary", { operation: "assign", revision: 1 });
    assert.equal((await service.change("verifier", { operation: "verify", revision: 2 })).dossier.originalChecked, true);
    bytesByVersion.set(key, Buffer.from("Contenu distinct sous la même version"));
    assert.equal((await service.list("secretary")).dossier.originalChecked, false);
    const archive = { operation: "archive", revision: 3 };
    assert.deepEqual(await service.change("secretary", archive), { ok: false, reason: "original_changed" });
    const history = db.doc("governanceCorrespondenceRecipes/" + namespace + "/historique/4");
    assert.equal((await history.get()).exists, false);
    bytesByVersion.set(key, original);
    const result = await service.change("secretary", archive);
    assert.equal(result.dossier.status, "archived");
    assert.doesNotMatch(JSON.stringify(result), /digest|Pièce d’archive/);
    assert.deepEqual((await history.get()).get("original"), { id, revision: 1, digest });
  } finally {
    await deleteApp(app);
  }
});
