import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { initializeTestEnvironment, assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { collection, deleteDoc, doc, getDoc, getDocs, runTransaction, setDoc, updateDoc, serverTimestamp } from "firebase/firestore";
import { writeNourWithReceipt } from "../lib/wat-nour-write-receipt.mjs";

const env = await initializeTestEnvironment({
  projectId: "demo-wat-connect",
  firestore: { rules: fs.readFileSync("firestore.rules", "utf8") }
});
after(async () => env.cleanup());

const uid = "learner-private-test";
const db = env.authenticatedContext(uid, {
  email: uid + "@example.org",
  email_verified: true
}).firestore();

function record(extra = {}) {
  return {
    kind: "reflection",
    itemId: "lesson-1",
    value: "Réflexion fictive.",
    date: "2026-11-22",
    updatedAt: serverTimestamp(),
    ...extra
  };
}

test("les données pédagogiques privées acceptent les identifiants et dates valides", async () => {
  await assertSucceeds(setDoc(doc(db, "users", uid, "learning", "reflection-1"), record()));
  await assertSucceeds(setDoc(doc(db, "users", uid, "learning", "leap-date"), record({
    date: "2028-02-29"
  })));
});

test("les entrées pédagogiques refusent les identifiants, dates et textes hors limites", async () => {
  const invalidRecords = [
    { itemId: "i".repeat(121) },
    { date: "2027-02-29" },
    { date: "2027-04-31" },
    { date: "2026-11-22T12:00:00.000Z" },
    { value: "R".repeat(5001) }
  ];
  for (let index = 0; index < invalidRecords.length; index += 1) {
    await assertFails(setDoc(
      doc(db, "users", uid, "learning", "invalid-" + index),
      record(invalidRecords[index])
    ));
  }
  await assertFails(updateDoc(doc(db, "users", uid, "learning", "reflection-1"), {
    date: "2027-02-29",
    updatedAt: serverTimestamp()
  }));
});

test("un accusé Nour perdu se rejoue sans écraser la saisie suivante et reste propre au titulaire", async () => {
  const user = "learner-write-receipt";
  const store = env.authenticatedContext(user, { email_verified: true }).firestore();
  const other = env.authenticatedContext("other-receipt", { email_verified: true }).firestore();
  const unverified = env.authenticatedContext(user, { email_verified: false }).firestore();
  const ref = (section, id) => doc(store, "users", user, section, id);
  const run = callback => runTransaction(store, transaction => callback({
    async get(reference) {
      const snapshot = await transaction.get(reference);
      return { exists: snapshot.exists(), data: () => snapshot.data() };
    },
    set: (reference, value) => transaction.set(reference, value)
  }));
  const adapter = {
    collection: () => ({ doc: () => ({ collection: section => ({ doc: id => ref(section, id) }) }) }),
    runTransaction: run
  };
  const operation = "02416d5d-94eb-4d4e-9014-d4bde889e908";
  const nextOperation = "02416d5d-94eb-4d4e-9014-d4bde889e909";
  const otherOperation = "02416d5d-94eb-4d4e-9014-d4bde889e910";
  const progress = { lessonId: "1", score: 1, total: 3 };
  const write = (section, recordId, operationId, data) => writeNourWithReceipt({
    db: adapter, uid: user, collection: section, recordId, operationId, data, serverTimestamp, isCurrent: () => true
  });
  assert.deepEqual(await write("progress", "1", operation, progress), { replayed: false });
  assert.deepEqual(await write("progress", "1", nextOperation, { ...progress, score: 3 }), { replayed: false });
  const retried = await write("progress", "1", operation, progress);
  assert.equal(retried.replayed, true);
  assert.equal(retried.current.score, 3);
  assert.equal((await getDoc(ref("progress", "1"))).get("score"), 3);
  await assert.rejects(write("progress", "1", operation, { ...progress, score: 2 }), /autre saisie/);
  const receipt = ref("nourWriteReceipts", operation);
  assert.deepEqual(Object.keys((await getDoc(receipt)).data()).sort(), ["collection", "createdAt", "fingerprint", "recordId"]);
  await assertFails(getDoc(doc(other, receipt.path)));
  await assertFails(getDoc(doc(unverified, receipt.path)));
  await assertFails(getDocs(collection(store, "users", user, "nourWriteReceipts")));
  await assertFails(updateDoc(receipt, { recordId: "2" }));
  await assertFails(deleteDoc(receipt));
  await assertFails(setDoc(ref("nourWriteReceipts", otherOperation), {
    collection: "progress", recordId: "1", fingerprint: "a".repeat(64), createdAt: serverTimestamp()
  }));
  const pedagogy = { kind: "reflection", itemId: "fictive", value: "Note privée fictive", date: "2026-12-04" };
  assert.deepEqual(await write("learning", "reflection-fictive", otherOperation, pedagogy), { replayed: false });
  assert.equal((await write("learning", "reflection-fictive", otherOperation, pedagogy)).replayed, true);
  assert.doesNotMatch(JSON.stringify((await getDoc(ref("nourWriteReceipts", otherOperation))).data()), /Note privée/);
  const invalidOperation = "02416d5d-94eb-4d4e-9014-d4bde889e911";
  await assertFails(write("progress", "1", invalidOperation, { ...progress, score: 9 }));
  assert.equal((await getDoc(ref("nourWriteReceipts", invalidOperation))).exists(), false);
});
