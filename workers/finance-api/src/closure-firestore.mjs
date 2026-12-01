import { executeFinanceClosure } from "../../../lib/finance-closure.mjs";

// Les dépendances sont fournies par le serveur de recette. Aucun point d'entrée HTTP.
export function createStagingFinanceClosure({ app, getFirestore, authorizeClosure, serverTimestamp }) {
  if (app?.options?.projectId !== "wat-connect-staging") {
    throw new Error("La clôture de recette exige le projet wat-connect-staging.");
  }
  if (typeof authorizeClosure !== "function" || typeof serverTimestamp !== "function") {
    throw new TypeError("Politique de clôture et horodatage serveur requis.");
  }

  const firestore = getFirestore(app);
  return ({ command, actorUid, businessDate }) => executeFinanceClosure({
    command,
    actorUid,
    businessDate,
    runTransaction: run => firestore.runTransaction(transaction => {
      const doc = path => firestore.doc(path);
      const readDocument = async path => {
        const snapshot = await transaction.get(doc(path));
        return snapshot.exists ? snapshot.data() : null;
      };
      const controlPath = (kind, id) => "financeClosureControls/" + kind + "_" + id;
      const receiptPath = operationId => "financeClosureReceipts/" + operationId;
      const registerPath = (kind, id) => (kind === "account" ? "financeAccounts/" : "financePeriods/") + id;

      return run({
        async canClose(request) {
          const activation = await readDocument("financeClosureConfig/activation");
          if (activation?.enabled !== true || activation.registerMutationsEnabled !== true ||
              activation.registerMigrationComplete !== true) return false;
          return authorizeClosure({ ...request, readDocument });
        },
        readReceipt: operationId => readDocument(receiptPath(operationId)),
        async readControl({ kind, id }) {
          const control = await readDocument(controlPath(kind, id));
          if (!control || control.revision === Number.MAX_SAFE_INTEGER) return null;
          const register = await readDocument(registerPath(kind, id));
          if (kind === "account" ? register?.status !== "actif" : register !== null) return null;
          return control;
        },
        createClosure(receipt) {
          const { kind, id, operationId, expectedRevision, actorUid, snapshot } = receipt;
          const closedAt = serverTimestamp();
          transaction.update(doc(controlPath(kind, id)), {
            status: "closed", revision: expectedRevision + 1, closedAt, closedBy: actorUid
          });
          if (kind === "account") {
            transaction.update(doc(registerPath(kind, id)), {
              status: "clos", updatedAt: closedAt, updatedBy: actorUid
            });
          } else {
            transaction.create(doc(registerPath(kind, id)), {
              year: id, status: "clos", snapshot, closedAt, closedBy: actorUid,
              createdAt: closedAt, createdBy: actorUid
            });
          }
          transaction.create(doc(receiptPath(operationId)), receipt);
          transaction.create(doc("financeClosureAudit/" + operationId), {
            kind, id, operationId, expectedRevision, actorUid, closedAt
          });
        }
      });
    })
  });
}
