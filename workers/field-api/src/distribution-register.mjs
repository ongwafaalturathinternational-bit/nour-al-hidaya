import {isPrivateStagingReader} from "./campaign-staging-store.mjs";
import { isRegistrationOperationId, registrationOperation } from "../../learning-api/src/registration-idempotency.js";

const id = value => typeof value === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(value);
const count = value => Number.isSafeInteger(value) && value >= 0;
const refuse = reason => ({ ok: false, reason });
const receiptId = value => typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
const openLot = lot => lot.status === "open" && count(lot.received) && count(lot.remaining) &&
  lot.remaining <= lot.received && count(lot.revision) && lot.revision < Number.MAX_SAFE_INTEGER;
const reportMovementLimit = 500;
const proofVersionKey = (reference, revision) => reference + "_" + revision;

async function readReturnProof(read, proofRef, revision) {
  const head = await read("fieldReturnProofHeads/" + proofRef);
  if (head?.revision !== revision) return null;
  const current = await read("fieldReturnProofVersions/" + proofVersionKey(proofRef, revision));
  if (current?.reference !== proofRef || current.revision !== revision ||
      ![current.projectId, current.lotId, current.submittedBy].every(id) || !receiptId(current.distributionReference) ||
      !receiptId(current.digest) || !count(current.units) || current.units === 0 ||
      await read("fieldReturnProofWithdrawals/" + proofVersionKey(proofRef, revision))) return null;
  const { projectId, lotId, distributionReference, units, submittedBy, digest } = current;
  return { proofRef, revision, projectId, lotId, distributionReference, units, submittedBy, digest };
}

// Le UID et l’autorisation proviennent du serveur de recette. Aucune route distante n’est ouverte.
export function createStagingDistributionRegister({
  app, getFirestore, authorize, authorizeReturn, authorizeReport, authorizeProofReview, readProofOriginal,
  authorizeFinanceReconciliation, authorizeFinanceLink, verifyFinancialEvidence, requireReturnOriginal = false,
  serverTimestamp, receiptKey
}) {
  if (app?.options?.projectId !== "wat-connect-staging" ||
      (!isPrivateStagingReader(app,getFirestore) && !/^(127\.0\.0\.1|localhost|\[::1\]):\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST ?? ""))) {
    throw new Error("Distribution réservée à l’émulateur local staging ou au lecteur privé dédié.");
  }
  if (typeof authorize !== "function" || typeof serverTimestamp !== "function" || !receiptKey) {
    throw new TypeError("Les dépendances de recette et la clé de reçu sont requises.");
  }
  const db = getFirestore(app);
  async function distribute({ actorUid, lotId, units, trackingRef, expectedRevision, expectedRequestRevision, operationId } = {}) {
    if (![actorUid, lotId, trackingRef].every(id) || !isRegistrationOperationId(operationId) ||
        !count(units) || units === 0 || !count(expectedRevision)) return refuse("invalid_distribution");
    const identity = await registrationOperation({
      namespace: "field-distribution:" + actorUid, operationId, key: receiptKey, payload: { lotId, units, trackingRef }
    });
    return db.runTransaction(async transaction => {
      const read = path => transaction.get(db.doc(path)).then(snapshot => snapshot.exists ? snapshot.data() : null);
      const lotPath = "fieldStockLots/" + lotId;
      const lot = await read(lotPath);
      if (!id(lot?.projectId) || await authorize({ actorUid, projectId: lot.projectId, lotId, trackingRef, read }) !== true) {
        return refuse("permission_denied");
      }
      const [project, request] = await Promise.all([
        read("projects/" + lot.projectId), read("fieldDistributionRequests/" + trackingRef)
      ]);
      if (!id(project?.programId) || request?.reference !== trackingRef || request.status !== "approved" ||
          request.projectId !== lot.projectId || request.programId !== project.programId ||
          !count(request.revision) || request.revision === 0 || !count(request.maximumUnits) ||
          !id(request.preparedBy) || !id(request.reviewedBy) || request.preparedBy === request.reviewedBy) {
        return refuse("permission_denied");
      }
      const receiptPath = "fieldDistributionReceipts/" + identity.receiptId;
      const previous = await read(receiptPath);
      if (previous) {
        if (previous.fingerprint !== identity.fingerprint) return refuse("operation_conflict");
        if (previous.lotId !== lotId || previous.units !== units || !count(previous.remaining) || !count(previous.revision) ||
            (previous.requestReference !== undefined && previous.requestReference !== trackingRef)) {
          return refuse("invalid_receipt");
        }
        return { ok: true, receiptReference: identity.receiptId, units, remaining: previous.remaining,
          revision: previous.revision, replayed: true };
      }
      if (!openLot(lot)) return refuse("stock_unavailable");
      if (lot.revision !== expectedRevision) return refuse("revision_conflict");
      if (request.revision !== expectedRequestRevision) return refuse("request_revision_conflict");
      if (units > lot.remaining) return refuse("stock_insufficient");
      const balancePath = "fieldDistributionRequestBalances/" + trackingRef;
      const balance = await read(balancePath);
      if (balance?.projectId !== lot.projectId || balance.programId !== project.programId || !count(balance.distributed)) {
        return refuse("request_balance_unavailable");
      }
      if (units > request.maximumUnits - balance.distributed) return refuse("request_units_insufficient");
      const remaining = lot.remaining - units;
      const revision = lot.revision + 1;
      const at = serverTimestamp();
      transaction.update(db.doc(lotPath), { remaining, revision, updatedAt: at });
      transaction.update(db.doc(balancePath), { distributed: balance.distributed + units, updatedAt: at });
      transaction.create(db.doc(receiptPath), {
        fingerprint: identity.fingerprint, lotId, units, remaining, revision,
        requestReference: trackingRef, requestRevision: request.revision, at
      });
      transaction.create(db.doc("fieldStockMovements/" + identity.receiptId), {
        type: "distribution", projectId: lot.projectId, lotId, units, remaining, revision, actorUid, at
      });
      return { ok: true, receiptReference: identity.receiptId, units, remaining, revision, replayed: false };
    });
  }

  async function verifyReturnProof({ actorUid, proofRef, revision } = {}) {
    if (typeof authorizeProofReview !== "function" || typeof readProofOriginal !== "function") return refuse("proof_unavailable");
    if (![actorUid, proofRef].every(id) || !count(revision) || revision === 0) return refuse("invalid_proof");
    const check = async read => {
      const proof = await readReturnProof(read, proofRef, revision);
      if (!proof) return refuse("proof_changed");
      if (actorUid === proof.submittedBy || await authorizeProofReview({ actorUid, ...proof, read }) !== true) {
        return refuse("permission_denied");
      }
      return { ok: true, proof };
    };
    const inspected = await db.runTransaction(transaction => {
      const read = path => transaction.get(db.doc(path)).then(snapshot => snapshot.exists ? snapshot.data() : null);
      return check(read);
    }, { readOnly: true });
    if (!inspected.ok) return inspected;
    let bytes;
    try {
      bytes = await readProofOriginal(inspected.proof);
    } catch {
      return refuse("proof_unavailable");
    }
    if (!(bytes instanceof Uint8Array) || bytes.byteLength === 0 || bytes.byteLength > 10 * 1024 * 1024) {
      return refuse("proof_unavailable");
    }
    const digest = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
      byte => byte.toString(16).padStart(2, "0")).join("");
    if (digest !== inspected.proof.digest) return refuse("proof_changed");
    return db.runTransaction(async transaction => {
      const read = path => transaction.get(db.doc(path)).then(snapshot => snapshot.exists ? snapshot.data() : null);
      const current = await check(read);
      if (!current.ok) return current;
      if (Object.keys(inspected.proof).some(field => current.proof[field] !== inspected.proof[field])) return refuse("proof_changed");
      const path = "fieldReturnProofChecks/" + proofVersionKey(proofRef, revision);
      const previous = await read(path);
      if (previous) return Object.entries(current.proof).every(([field, value]) => previous[field] === value) &&
        id(previous.verifiedBy) && previous.verifiedBy !== current.proof.submittedBy
        ? { ok: true, replayed: true } : refuse("proof_changed");
      transaction.create(db.doc(path), { ...current.proof, verifiedBy: actorUid, checkedAt: serverTimestamp() });
      return { ok: true, replayed: false };
    });
  }

  async function returnUnits({ actorUid, lotId, distributionReference, proofRef, proofRevision, units, expectedRevision, operationId } = {}) {
    if (typeof authorizeReturn !== "function") return refuse("return_unavailable");
    if (![actorUid, lotId, proofRef].every(id) || !receiptId(distributionReference) ||
        !isRegistrationOperationId(operationId) || !count(units) || units === 0 || !count(expectedRevision) ||
        !count(proofRevision) || proofRevision === 0) {
      return refuse("invalid_return");
    }
    const identity = await registrationOperation({
      namespace: "field-return:" + actorUid, operationId, key: receiptKey,
      payload: { lotId, distributionReference, proofRef, units }
    });
    return db.runTransaction(async transaction => {
      const read = path => transaction.get(db.doc(path)).then(snapshot => snapshot.exists ? snapshot.data() : null);
      const lotPath = "fieldStockLots/" + lotId;
      const lot = await read(lotPath);
      if (!id(lot?.projectId) ||
          await authorizeReturn({ actorUid, projectId: lot.projectId, lotId, distributionReference, proofRef, units, read }) !== true) {
        return refuse("permission_denied");
      }
      const proof = await readReturnProof(read, proofRef, proofRevision);
      const check = await read("fieldReturnProofChecks/" + proofVersionKey(proofRef, proofRevision));
      if (!proof || !check || Object.keys(proof).some(field => proof[field] !== check[field]) ||
          proof.projectId !== lot.projectId || proof.lotId !== lotId || proof.distributionReference !== distributionReference ||
          proof.units !== units || !id(check.verifiedBy) || [actorUid, proof.submittedBy].includes(check.verifiedBy)) {
        return refuse("proof_unverified");
      }
      if (requireReturnOriginal || isPrivateStagingReader(app,getFirestore)) {
        let original;
        try { original = await readProofOriginal(proof); } catch { return refuse("proof_unavailable"); }
        if (!(original instanceof Uint8Array) || !original.length || original.length > 10485760)
          return refuse("proof_unavailable");
        const digest = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", original)),
          byte => byte.toString(16).padStart(2, "0")).join("");
        if (digest !== proof.digest) return refuse("proof_changed");
      }
      const receiptPath = "fieldReturnReceipts/" + identity.receiptId;
      const previous = await read(receiptPath);
      if (previous) {
        if (previous.fingerprint !== identity.fingerprint) return refuse("operation_conflict");
        if (previous.proofRevision !== undefined && previous.proofRevision !== proofRevision) return refuse("operation_conflict");
        if (previous.lotId !== lotId || previous.distributionReference !== distributionReference ||
            previous.units !== units || !count(previous.remaining) || !count(previous.revision)) return refuse("invalid_receipt");
        return { ok: true, receiptReference: identity.receiptId, units, remaining: previous.remaining,
          revision: previous.revision, replayed: true };
      }
      if (!openLot(lot)) return refuse("stock_unavailable");
      if (lot.revision !== expectedRevision) return refuse("revision_conflict");
      const returnPath = "fieldStockReturnControls/" + distributionReference;
      const proofPath = "fieldStockReturnProofUses/" + lot.projectId + "/proofs/" + proofRef;
      const digestPath = "fieldStockReturnProofUses/" + lot.projectId + "/digests/" + proof.digest;
      const [distribution, movement, total, used, duplicateDigest] = await Promise.all([
        read("fieldDistributionReceipts/" + distributionReference), read("fieldStockMovements/" + distributionReference),
        read(returnPath), read(proofPath), read(digestPath)
      ]);
      if (!distribution || distribution.lotId !== lotId || !count(distribution.units) || distribution.units === 0 ||
          movement?.type !== "distribution" || movement.projectId !== lot.projectId || movement.lotId !== lotId ||
          movement.units !== distribution.units || movement.revision !== distribution.revision) {
        return refuse("distribution_unavailable");
      }
      if (used || duplicateDigest) return refuse("proof_already_used");
      const returned = total?.units ?? 0;
      if ((total && total.lotId !== lotId) || !count(returned) || returned > distribution.units ||
          units > distribution.units - returned || units > lot.received - lot.remaining) {
        return refuse("return_exceeds_distribution");
      }
      const remaining = lot.remaining + units;
      const revision = lot.revision + 1;
      const at = serverTimestamp();
      transaction.update(db.doc(lotPath), { remaining, revision, updatedAt: at });
      transaction.set(db.doc(returnPath), { lotId, units: returned + units, at });
      transaction.create(db.doc(proofPath), { receiptReference: identity.receiptId, distributionReference, units, proofRevision, at });
      transaction.create(db.doc(digestPath), { receiptReference: identity.receiptId, at });
      transaction.create(db.doc(receiptPath), { lotId, distributionReference, units, remaining, revision,
        fingerprint: identity.fingerprint, proofRevision, at });
      transaction.create(db.doc("fieldStockMovements/" + identity.receiptId), {
        type: "return", projectId: lot.projectId, lotId, distributionReference, units, remaining, revision, actorUid, at
      });
      return { ok: true, receiptReference: identity.receiptId, units, remaining, revision, replayed: false };
    });
  }

  async function report({ actorUid, projectId, lotId, expectedRevision } = {}) {
    if (typeof authorizeReport !== "function") return refuse("report_unavailable");
    if (![actorUid, projectId, lotId].every(id) || !count(expectedRevision)) return refuse("invalid_report");
    return db.runTransaction(async transaction => {
      const read = path => transaction.get(db.doc(path)).then(snapshot => snapshot.exists ? snapshot.data() : null);
      const [project, lot] = await Promise.all([read("projects/" + projectId), read("fieldStockLots/" + lotId)]);
      if (!id(project?.programId) || lot?.projectId !== projectId ||
          await authorizeReport({ actorUid, projectId, programId: project.programId, lotId, read }) !== true) {
        return refuse("permission_denied");
      }
      if (lot.revision !== expectedRevision) return refuse("revision_conflict");
      if (!count(lot.openingRevision) || lot.openingRevision > lot.revision || !count(lot.received) || !count(lot.remaining)) {
        return refuse("opening_balance_unavailable");
      }
      if (lot.revision - lot.openingRevision > reportMovementLimit) return refuse("report_limit_exceeded");
      const rows = await transaction.get(db.collection("fieldStockMovements").where("lotId", "==", lotId).limit(reportMovementLimit + 1));
      if (rows.size > reportMovementLimit) return refuse("report_limit_exceeded");
      if (rows.size !== lot.revision - lot.openingRevision) return refuse("stock_mismatch");
      const movements = rows.docs.map(doc => ({ reference: doc.id, entry: doc.data() }));
      movements.sort((a, b) => a.entry.revision - b.entry.revision);
      const returnable = new Map();
      let remaining = lot.received;
      let distributed = 0;
      let returned = 0;
      let revision = lot.openingRevision;
      for (const { reference, entry } of movements) {
        revision += 1;
        if (!receiptId(reference) || entry.projectId !== projectId || entry.revision !== revision ||
            !count(entry.units) || entry.units === 0) return refuse("stock_mismatch");
        if (entry.type === "distribution" && entry.units <= remaining) {
          returnable.set(reference, entry.units);
          distributed += entry.units;
          remaining -= entry.units;
        } else if (entry.type === "return" && returnable.has(entry.distributionReference) &&
            entry.units <= returnable.get(entry.distributionReference)) {
          returnable.set(entry.distributionReference, returnable.get(entry.distributionReference) - entry.units);
          returned += entry.units;
          remaining += entry.units;
        } else {
          return refuse("stock_mismatch");
        }
        if (!count(distributed) || !count(returned) || remaining !== entry.remaining) return refuse("stock_mismatch");
      }
      if (remaining !== lot.remaining) return refuse("stock_mismatch");
      return { ok: true, projectId, programId: project.programId, lotId, revision,
        initial: lot.received, distributed, returned, remaining, movementCount: rows.size };
    }, { readOnly: true });
  }

  async function financeReconciliation({ actorUid, projectId, movementReference } = {}, proposal) {
    if (typeof authorizeReport !== "function" || typeof authorizeFinanceReconciliation !== "function") {
      return refuse("reconciliation_unavailable");
    }
    if (![actorUid, projectId].every(id) || !receiptId(movementReference)) return refuse("invalid_reconciliation");
    return db.runTransaction(async transaction => {
      const read = path => transaction.get(db.doc(path)).then(snapshot => snapshot.exists ? snapshot.data() : null);
      const project = await read("projects/" + projectId);
      if (!id(project?.programId) ||
          await authorizeFinanceReconciliation({ actorUid, projectId, programId: project.programId, read }) !== true) {
        return refuse("permission_denied");
      }
      const movement = await read("fieldStockMovements/" + movementReference);
      if (movement?.projectId !== projectId || !id(movement.lotId) ||
          await authorizeReport({ actorUid, projectId, programId: project.programId, lotId: movement.lotId, read }) !== true) {
        return refuse("permission_denied");
      }
      if (!count(movement.revision) ||
          !count(movement.units) || movement.units === 0 || !["distribution", "return"].includes(movement.type)) {
        return refuse("movement_unavailable");
      }
      const linkPath = "fieldFinanceReconciliationLinks/" + movementReference;
      const existing = await read(linkPath);
      const reviewedRevision = existing?.reviewedFinanceRevision;
      let review;
      if (reviewedRevision !== undefined) {
        if (!count(existing.financeRevision) || !count(reviewedRevision) || reviewedRevision <= existing.financeRevision) {
          return refuse("reconciliation_mismatch");
        }
        review = await read(linkPath + "/reviews/" + reviewedRevision);
        if (review?.financeRevision !== reviewedRevision || !id(review.reviewedBy) ||
            !count(review.amountXof) || review.amountXof === 0) return refuse("reconciliation_mismatch");
      }
      const proposedEntry = proposal ? await read("financeTransactions/" + proposal.financeId) : null;
      const link = proposal ? {
        projectId, stockRevision: proposal.stockRevision, financeId: proposal.financeId,
        fiscalYear: proposedEntry?.fiscalYear, evidenceRef: proposedEntry?.evidenceRef, financeRevision: proposal.financeRevision
      } : existing && { ...existing, financeRevision: reviewedRevision ?? existing.financeRevision };
      if (!link) return { ok: true, status: "unlinked", movementReference, stockRevision: movement.revision };
      if (link.projectId !== projectId || link.stockRevision !== movement.revision || !id(link.financeId) ||
          typeof link.evidenceRef !== "string" || !link.evidenceRef.trim() ||
          typeof link.fiscalYear !== "string" || !/^\d{4}$/.test(link.fiscalYear) ||
          !count(link.financeRevision)) return refuse("reconciliation_mismatch");
      const [entry, control] = await Promise.all([
        proposal ? proposedEntry : read("financeTransactions/" + link.financeId),
        read("financeClosureControls/period_" + link.fiscalYear)
      ]);
      if (entry?.projectId !== projectId || entry.fiscalYear !== link.fiscalYear || entry.evidenceRef !== link.evidenceRef ||
          entry.status !== "validee" || !count(entry.amount) || entry.amount === 0 ||
          control?.kind !== "period" || control.id !== link.fiscalYear) return refuse("reconciliation_mismatch");
      if (control.revision !== link.financeRevision) return refuse("finance_revision_changed");
      if (review?.financeRevision === link.financeRevision && review.amountXof !== entry.amount) {
        return refuse("reconciliation_mismatch");
      }
      const evidenceInput = { actorUid, projectId, movementReference, financeId: link.financeId,
        financeRevision: control.revision, evidenceRef: entry.evidenceRef, amountXof: entry.amount, read };
      // Une pièce remplacée, même requalifiée, exige une nouvelle révision financière.
      const checkEvidence = async () => {
        const proof = await verifyFinancialEvidence(evidenceInput);
        if (!count(proof?.revision) || !proof.revision || !receiptId(proof.digest)) return false;
        const path = linkPath + "/evidence/" + control.revision;
        const saved = await read(path);
        if (saved) return saved.digest === proof.digest && saved.revision === proof.revision;
        if (!proposal || (existing && (reviewedRevision ?? existing.financeRevision) === control.revision)) return false;
        return { path, proof };
      };
      if (!proposal && verifyFinancialEvidence && await checkEvidence() !== true) return refuse("evidence_changed");
      let replayed = false;
      if (proposal) {
        if (await authorizeFinanceLink({ actorUid, projectId, programId: project.programId, movementReference,
          lotId: movement.lotId, ...proposal, fiscalYear: link.fiscalYear,
          amountXof: entry.amount, evidenceRef: link.evidenceRef, read }) !== true) {
          return refuse("permission_denied");
        }
        const pin = verifyFinancialEvidence ? await checkEvidence() : true;
        if (!pin) return refuse("evidence_changed");
        if (existing) {
          const { financeRevision, ...binding } = link;
          const previousRevision = reviewedRevision ?? existing.financeRevision;
          if (Object.entries(binding).some(([key, value]) => existing[key] !== value) ||
              !count(previousRevision) || financeRevision < previousRevision) {
            return refuse("reconciliation_already_linked");
          }
          replayed = financeRevision === previousRevision;
          if (!replayed) {
            const at = serverTimestamp();
            transaction.create(db.doc(linkPath + "/reviews/" + financeRevision), {
              financeRevision, amountXof: entry.amount, reviewedBy: actorUid, reviewedAt: at
            });
            transaction.update(db.doc(linkPath), { reviewedFinanceRevision: financeRevision });
          }
        } else {
          transaction.create(db.doc(linkPath), { ...link, linkedBy: actorUid, linkedAt: serverTimestamp() });
        }
        if (pin !== true) transaction.create(db.doc(pin.path), { revision: pin.proof.revision, digest: pin.proof.digest });
      }
      return { ok: true, status: "matched", movementReference, stockRevision: movement.revision,
        movementType: movement.type, units: movement.units, fiscalYear: link.fiscalYear,
        financeRevision: control.revision, financeId: link.financeId, amountXof: entry.amount,
        ...(proposal ? { replayed } : {}) };
    }, proposal ? {} : { readOnly: true });
  }

  function linkFinance(input = {}) {
    if (typeof authorizeFinanceLink !== "function") return refuse("reconciliation_unavailable");
    const { financeId, stockRevision, financeRevision } = input;
    if (!id(financeId) || !count(stockRevision) || !count(financeRevision)) return refuse("invalid_reconciliation");
    return financeReconciliation(input, { financeId, stockRevision, financeRevision });
  }

  return Object.assign(distribute, { returnUnits, report, verifyReturnProof,
    reconcileFinance: input => financeReconciliation(input), linkFinance });
}
