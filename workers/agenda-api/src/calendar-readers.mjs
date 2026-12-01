const database = "projects/wat-connect-staging/databases/(default)";
const root = database + "/documents/";
const validId = value => typeof value === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(value);

export function createAgendaFirestore({ getAccessToken, fetchDocument = fetch }) {
  return {
    async getCalendarDocuments(uid, eventId) {
      if (!validId(uid) || !validId(eventId)) return null;
      const names = [root + "agendaRecipients/" + uid, root + "agendaEvents/" + eventId];
      const token = await getAccessToken();
      if (typeof token !== "string" || !token.trim()) throw new Error("Accès Firestore indisponible.");
      const response = await fetchDocument(
        "https://firestore.googleapis.com/v1/" + database + "/documents:batchGet",
        {
          method: "POST",
          headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
          redirect: "error",
          body: JSON.stringify({
            documents: names,
            mask: { fieldPaths: ["active", "audience", "status", "revision", "startsAt", "endsAt", "updatedAt"] }
          })
        }
      );
      if (!response.ok) throw new Error("Lecture Firestore Agenda indisponible.");
      const rows = await response.json();
      if (!Array.isArray(rows) || rows.length !== names.length) return null;
      const documents = new Map();
      for (const row of rows) {
        const name = row?.found?.name ?? row?.missing;
        if (!names.includes(name) || documents.has(name) || (row.found && row.missing)) return null;
        documents.set(name, row.found ?? null);
      }
      return names.map(name => documents.get(name));
    }
  };
}

export function createCalendarReaders(firestore) {
  return {
    async readCalendarSnapshot(uid, id) {
      if (!validId(uid) || !validId(id)) return null;
      const documents = await firestore.getCalendarDocuments(uid, id);
      const [recipient, event] = documents ?? [];
      if (recipient?.name !== root + "agendaRecipients/" + uid || event?.name !== root + "agendaEvents/" + id ||
          recipient.fields?.active?.booleanValue !== true || !event.fields) return null;
      const fields = event.fields;
      const audience = fields.audience?.arrayValue?.values;
      if (!Array.isArray(audience) || audience.some(item => typeof item?.stringValue !== "string")) {
        return null;
      }
      const updatedAt = fields.updatedAt?.timestampValue;
      return {
        recipient: { uid, active: true },
        event: {
          id,
          audience: audience.map(item => item.stringValue),
          status: fields.status?.stringValue,
          revision: Number(fields.revision?.integerValue ?? NaN),
          startsAt: fields.startsAt?.timestampValue,
          endsAt: fields.endsAt?.timestampValue,
          updatedAt: typeof updatedAt === "string" ? updatedAt.replace(/\.\d{1,9}Z$/, "Z") : undefined
        }
      };
    }
  };
}
