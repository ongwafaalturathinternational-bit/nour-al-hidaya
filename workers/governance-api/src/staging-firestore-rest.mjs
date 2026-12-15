import { createStagingFirestoreRequest, encodeFields, parseResponse } from "../../learning-api/src/firestore-rest.js";

const database = "projects/wat-connect-staging/databases/(default)/documents";
const root = "https://firestore.googleapis.com/v1/" + database;
const id = /^[A-Za-z0-9_-]{1,160}$/;
const collections = new Set([
  "staffAccess", "governancePortalGrants", "governanceMeetingHeads", "governanceQualifiedMinutes",
  "governanceDecisionHeads", "governanceDecisionAuthorizations", "governanceDecisionExecutions",
  "governanceDecisionAdoptions", "governanceMeetingVersions", "governanceOriginalHeads",
  "governanceOriginalVersions", "governanceOriginalWithdrawals", "governanceOriginalContentChecks",
]);
const stamp = Symbol("firestore-server-timestamp");
export const serverTimestamp = () => stamp;

function draftPath(parts) {
  return parts[0] === "governanceDraftOwners" && parts[2] === "authorities" && parts[4] === "roles" &&
    (parts.length === 6 || (parts.length === 8 && parts[6] === "history" && /^[1-9]\d*$/.test(parts[7])));
}

function documentPath(path) {
  const parts = typeof path === "string" ? path.split("/") : [];
  if (!parts.every(part => id.test(part)) ||
      !((parts.length === 2 && collections.has(parts[0])) || draftPath(parts))) {
    throw new Error("institutional_document_path_invalid");
  }
  return path;
}

function decodeFields(fields = {}) {
  return Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, decode(value)]));
}

function decode(value) {
  if (Object.hasOwn(value, "nullValue")) return null;
  if (Object.hasOwn(value, "stringValue")) return value.stringValue;
  if (Object.hasOwn(value, "booleanValue")) return value.booleanValue;
  if (Object.hasOwn(value, "timestampValue")) return value.timestampValue;
  if (Object.hasOwn(value, "integerValue") && Number.isSafeInteger(Number(value.integerValue))) return Number(value.integerValue);
  if (value.arrayValue) return (value.arrayValue.values ?? []).map(decode);
  if (value.mapValue) return decodeFields(value.mapValue.fields);
  throw new Error("institutional_document_value_invalid");
}

export function createStagingInstitutionalFirestore(config, options = {}) {
  const request = createStagingFirestoreRequest(config, options);
  const operation = (name, body) => request(root + ":" + name, { method: "POST", body: JSON.stringify(body) });
  return {
    doc: documentPath,
    async runTransaction(run, settings = {}) {
      const readOnly = settings.readOnly === true;
      const { transaction } = await parseResponse(await operation("beginTransaction", {
        options: readOnly ? { readOnly: {} } : { readWrite: {} },
      }));
      if (typeof transaction !== "string" || !transaction) throw new Error("institutional_transaction_invalid");
      const pending = [];
      const reads = new Map();
      function queue(path, data, create) {
        const parts = documentPath(path).split("/");
        if (readOnly || !draftPath(parts) || create !== (parts.length === 8) ||
            pending.length >= 2 || pending.some(write => write.update.name === database + "/" + path)) {
          throw new Error("institutional_write_not_allowed");
        }
        const { updatedAt, ...fields } = data;
        const expected = create ? "actor,authority,revision" : "record,revision";
        if (updatedAt !== stamp || Object.keys(fields).sort().join() !== expected) {
          throw new Error("institutional_write_invalid");
        }
        pending.push({
          update: { name: database + "/" + path, fields: encodeFields(fields) },
          updateTransforms: [{ fieldPath: "updatedAt", setToServerValue: "REQUEST_TIME" }],
          ...(create ? { currentDocument: { exists: false } } : {}),
        });
      }
      let committed = false;
      try {
        const result = await run({
          get(path) {
            documentPath(path);
            if (!reads.has(path)) {
              if (reads.size >= 32) throw new Error("institutional_read_budget_exceeded");
              reads.set(path, (async () => {
                const response = await request(root + "/" + path + "?transaction=" + encodeURIComponent(transaction));
                if (response.status === 404) return { exists: false, data: () => undefined };
                const record = decodeFields((await parseResponse(response)).fields);
                return { exists: true, data: () => record };
              })());
            }
            return reads.get(path);
          },
          set: (path, data) => queue(path, data, false),
          create: (path, data) => queue(path, data, true),
        });
        if (pending.length) {
          const [head, history] = pending;
          if (pending.length !== 2 ||
              history.update.name !== head.update.name + "/history/" + head.update.fields.revision.integerValue ||
              history.update.fields.revision.integerValue !== head.update.fields.revision.integerValue) {
            throw new Error("institutional_draft_audit_required");
          }
          await parseResponse(await operation("commit", { transaction, writes: pending }));
          committed = true;
        }
        return result;
      } finally {
        if (!committed) {
          try { await operation("rollback", { transaction }); } catch { /* Preserve the result. */ }
        }
      }
    },
  };
}
