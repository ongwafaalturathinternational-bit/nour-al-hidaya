import { executeFinanceClosure } from "../../../lib/finance-closure.mjs";
import { compareFinanceControl, recalculateFinanceControl } from "./register-balances.mjs";
import { createFinanceLedgerReader } from "./register-ledger.mjs";

const localFirestore = /^(127\.0\.0\.1|localhost|\[::1\]):\d+$/;

// Les dépendances sont fournies par le serveur de recette. Aucun point d'entrée HTTP.
export function createStagingFinanceClosure({ app, getFirestore, authorizeClosure, serverTimestamp }) {
  if (app?.options?.projectId !== "wat-connect-staging") {
    throw new Error("La clôture de recette exige le projet wat-connect-staging.");
  }
  const emulatorHost = process.env.FIRESTORE_EMULATOR_HOST;
  if (!localFirestore.test(emulatorHost ?? "")) {
    throw new Error("La clôture de recette exige un émulateur Firestore local.");
  }
  if (typeof authorizeClosure !== "function" || typeof serverTimestamp !== "function") {
    throw new TypeError("Politique de clôture et horodatage serveur requis.");
  }

  const firestore = getFirestore(app);
  const applyClosure = ({ command, actorUid, businessDate }) => executeFinanceClosure({
    command,
    actorUid,
    businessDate,
    runTransaction: run => firestore.runTransaction(transaction => {
      const doc = path => firestore.doc(path);
      const ledger = createFinanceLedgerReader(firestore, transaction);
      const { readDocument, countLedger } = ledger;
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
        async verifyRegister({ kind, id }, control) {
          const projection = await recalculateFinanceControl({
            kind, id, asOfDate: businessDate, readDocument, countLedger,
            async readLedger(...query) {
              const records = await ledger.readLedger(...query);
              return records && Array.from(records.values());
            }
          });
          if (ledger.capacityExceeded) return { ok: false, reason: "register_capacity" };
          if (!projection) return { ok: false, reason: "unverified_control" };
          if (compareFinanceControl(control, projection).length) return { ok: false, reason: "register_mismatch" };
          return { ok: true };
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
  return async input => {
    if (process.env.FIRESTORE_EMULATOR_HOST !== emulatorHost) return { ok: false, reason: "closure_environment_changed" };
    return applyClosure(input);
  };
}
