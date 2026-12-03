// Le traitement appelle cette fonction avec les états relus au moment de l’envoi.
export function prepareReminder({ event, scheduled, recipient } = {}) {
  if (!event || !scheduled || !recipient ||
      ![scheduled.eventId, scheduled.recipientUid, scheduled.channel].every(value =>
        typeof value === "string" && value.trim().length > 0
      ) || !Number.isSafeInteger(scheduled.revision) || scheduled.revision < 0) {
    return null;
  }
  if (event.status !== "published" || event.id !== scheduled.eventId ||
      event.revision !== scheduled.revision || recipient.uid !== scheduled.recipientUid ||
      recipient.active !== true ||
      !Array.isArray(event.audience) || !event.audience.includes(recipient.uid) ||
      !Array.isArray(recipient.optInChannels) || !recipient.optInChannels.includes(scheduled.channel)) {
    return null;
  }

  return {
    key: JSON.stringify([event.id, event.revision, recipient.uid, scheduled.channel]),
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

    const receiptId = encodeURIComponent(reminder.key);
    if (receiptId.length > 1500) throw new RangeError("Identifiant de réservation trop long.");
    const receiptRef = receipts.doc(receiptId);
    const receipt = await transaction.get(receiptRef);
    if (receipt.exists) return { status: "already-reserved" };

    transaction.create(receiptRef, { status: "reserved" });
    return { status: "reserved", reminder, receiptRef };
  });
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
  const status = response?.accepted === true ? "accepted" : "uncertain";
  try {
    await receiptRef.update({ status });
  } catch {
    return { status: "receipt-unconfirmed", transportStatus: status };
  }
  return { status };
}
