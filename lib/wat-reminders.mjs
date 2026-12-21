function reminderKey(scheduled) {
  if (!scheduled || ![scheduled.eventId, scheduled.recipientUid, scheduled.channel].every(value =>
        typeof value === "string" && value.trim().length > 0
      ) || !Number.isSafeInteger(scheduled.revision) || scheduled.revision < 0) {
    return null;
  }
  return JSON.stringify([scheduled.eventId, scheduled.revision, scheduled.recipientUid, scheduled.channel]);
}

function reminderReceiptRef(receipts, key) {
  const receiptId = encodeURIComponent(key);
  if (receiptId.length > 1500) throw new RangeError("Identifiant de réservation trop long.");
  return receipts.doc(receiptId);
}

// Le traitement appelle cette fonction avec les états relus au moment de l’envoi.
export function prepareReminder({ event, scheduled, recipient } = {}) {
  const key = reminderKey(scheduled);
  if (!event || !recipient || !key) return null;
  if (event.status !== "published" || event.id !== scheduled.eventId ||
      event.revision !== scheduled.revision || recipient.uid !== scheduled.recipientUid ||
      recipient.active !== true ||
      !Array.isArray(event.audience) || !event.audience.includes(recipient.uid) ||
      !Array.isArray(recipient.optInChannels) || !recipient.optInChannels.includes(scheduled.channel)) {
    return null;
  }

  return {
    key,
    channel: scheduled.channel,
    message: "Vous avez un rappel WAT Connect."
  };
}

async function readCurrentReminder(transaction, { eventRef, recipientRef, scheduled }) {
  const [event, recipient] = await Promise.all([transaction.get(eventRef), transaction.get(recipientRef)]);
  if (!event.exists || !recipient.exists) return null;
  return prepareReminder({
    event: { ...event.data(), id: event.id },
    recipient: { ...recipient.data(), uid: recipient.id },
    scheduled
  });
}

// Les références Firestore sont résolues côté serveur depuis le rappel enregistré.
export async function reserveReminder({ db, eventRef, recipientRef, receipts, scheduled }) {
  return db.runTransaction(async transaction => {
    const reminder = await readCurrentReminder(transaction, { eventRef, recipientRef, scheduled });
    if (!reminder) return { status: "ineligible" };

    const receiptRef = reminderReceiptRef(receipts, reminder.key);
    const receipt = await transaction.get(receiptRef);
    if (receipt.exists) return { status: "already-reserved" };

    transaction.create(receiptRef, { status: "reserved" });
    return { status: "reserved", reminder, receiptRef };
  });
}

async function recordTransportStatus(db, receiptRef, status) {
  return db.runTransaction(async transaction => {
    const current = (await transaction.get(receiptRef)).data()?.status;
    if (current === "accepted") return { status: "accepted" };
    if (current !== "reserved" && current !== "uncertain") return { status: "not-reconcilable" };
    transaction.update(receiptRef, { status });
    return { status };
  });
}

// Le serveur lit l’accusé du transport pour ce rappel précis. Une réponse
// absente ou indéterminée ne permet jamais de réessayer l’envoi.
export async function reconcileReminderReceipt({ db, receipts, scheduled, readTransportReceipt }) {
  if (typeof readTransportReceipt !== "function") throw new TypeError("Lecteur d’accusé du transport requis.");
  const key = reminderKey(scheduled);
  if (!key) return { status: "not-reconcilable" };
  const receiptRef = reminderReceiptRef(receipts, key);
  const current = (await receiptRef.get()).data()?.status;
  if (current === "accepted") return { status: "accepted" };
  if (current !== "reserved" && current !== "uncertain") return { status: "not-reconcilable" };
  let evidence;
  try {
    evidence = await readTransportReceipt({ idempotencyKey: key });
  } catch {
    return { status: "unconfirmed" };
  }
  if (evidence?.idempotencyKey !== key || evidence.accepted !== true) return { status: "unconfirmed" };
  try {
    return await recordTransportStatus(db, receiptRef, "accepted");
  } catch {
    return { status: "receipt-unconfirmed", transportStatus: "accepted" };
  }
}

// Le transport est injecté par le serveur. Seule une réservation nouvelle autorise un appel.
export async function distributeReminder({ send, ...input }) {
  if (typeof send !== "function") throw new TypeError("Transport de rappel requis.");
  const reservation = await reserveReminder(input);
  if (reservation.status !== "reserved") return reservation;

  const { reminder, receiptRef } = reservation;
  const confirmation = await input.db.runTransaction(async transaction => {
    const receipt = await transaction.get(receiptRef);
    if (receipt.data()?.status !== "reserved") return "already-reserved";
    const current = await readCurrentReminder(transaction, input);
    if (current?.key === reminder.key) return "eligible";
    transaction.update(receiptRef, { status: "ineligible" });
    return "ineligible";
  });
  if (confirmation !== "eligible") return { status: confirmation };
  let response;
  try {
    response = await send({
      idempotencyKey: reminder.key,
      recipientUid: input.scheduled.recipientUid,
      channel: reminder.channel,
      message: reminder.message
    });
  } catch {
    // Le transport peut avoir accepté le message avant une perte de réponse.
  }
  const status = response?.accepted === true &&
    (response.idempotencyKey === undefined || response.idempotencyKey === reminder.key) ? "accepted" : "uncertain";
  try {
    return await recordTransportStatus(input.db, receiptRef, status);
  } catch {
    return { status: "receipt-unconfirmed", transportStatus: status };
  }
}
