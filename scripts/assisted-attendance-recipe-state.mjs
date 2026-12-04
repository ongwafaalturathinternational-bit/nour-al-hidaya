const id = /^[A-Za-z0-9_-]{1,100}$/;
const statuses = new Set(["present", "absent", "excuse"]);

export function createAttendanceAttempt({ storage, session, send, online, newId = () => crypto.randomUUID() }) {
  const key = profile => "wat-attendance-recipe:" + profile;
  const read = profile => JSON.parse(storage.getItem(key(profile)) ?? "null");
  const sameSession = ({ profile, revision }) => {
    const current = session();
    return current.profile === profile && current.revision === revision;
  };
  let inFlight;

  return {
    pending() {
      return read(session().profile);
    },
    prepare({ activityId, enrollmentId, status, expectedRevision }) {
      if (![activityId, enrollmentId].every(value => typeof value === "string" && id.test(value)) ||
          !statuses.has(status) || !Number.isSafeInteger(expectedRevision) || expectedRevision < 0 ||
          expectedRevision >= Number.MAX_SAFE_INTEGER) return false;
      const { profile } = session();
      if (!profile || read(profile)) return false;
      const attempt = { activityId, enrollmentId, status, expectedRevision, operationId: newId() };
      storage.setItem(key(profile), JSON.stringify(attempt));
      return true;
    },
    async resume() {
      const started = session();
      const { profile } = started;
      const attempt = profile && read(profile);
      if (!attempt) return { state: "empty" };
      if (inFlight) return { state: "busy" };
      if (!online()) return { state: "offline" };
      inFlight = attempt.operationId;
      try {
        const response = await send(profile, attempt, () => sameSession(started));
        const receipt = await response.json();
        if (!sameSession(started)) return { state: "session_changed" };
        if (!response.ok) return { state: "refused", reason: receipt.reason };
        if (!/^assisted-[a-f0-9]{64}$/.test(receipt.reference) || receipt.status !== attempt.status ||
            receipt.revision !== attempt.expectedRevision + 1 || typeof receipt.replayed !== "boolean") {
          return { state: "unconfirmed" };
        }
        if (read(profile)?.operationId === attempt.operationId) storage.removeItem(key(profile));
        return { state: "confirmed", receipt };
      } catch {
        return { state: sameSession(started) ? "unconfirmed" : "session_changed" };
      } finally {
        inFlight = null;
      }
    }
  };
}
