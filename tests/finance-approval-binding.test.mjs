import assert from "node:assert/strict";
import test from "node:test";
import { bindFinanceApproval, hashInstitutionalCommand } from "../lib/finance-approval.mjs";

test("l’écran lie seulement un dossier correspondant à la commande et à la version", async () => {
  const command = {
    collection: "financeTransactions", action: "validate", id: "piece-fictive",
    payload: {}, expectedVersion: { seconds: 10, nanoseconds: 0 }
  };
  const proof = { dossierId: "dossier-fictif", revision: 4, evidenceDigest: "a".repeat(64) };
  const mutationDigest = await hashInstitutionalCommand(command);
  const lookup = async data => {
    assert.deepEqual(Object.keys(data).sort(), ["action", "collection", "id", "mutationDigest"]);
    return { ...proof, mutationDigest };
  };
  assert.deepEqual(await bindFinanceApproval(command, lookup), { ...command, approval: proof });
  assert.equal(await bindFinanceApproval({ ...command, expectedVersion: { seconds: 11, nanoseconds: 0 } }, lookup), null);
  assert.equal(await bindFinanceApproval(command), null);
  assert.equal(await bindFinanceApproval(command, async () => ({ ...proof, revision: -1, mutationDigest })), null);
});
