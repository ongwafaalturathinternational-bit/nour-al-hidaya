export function createCalendarDownload({ currentSession, fetchCalendar = fetch, saveFile }) {
  let pending;
  return async function downloadCalendar(eventId) {
    if (typeof eventId !== "string" || !/^[A-Za-z0-9_-]{1,100}$/.test(eventId)) return "invalid";
    const session = currentSession();
    if (!session) return "sign-in";
    pending?.abort();
    const controller = new AbortController();
    pending = controller;
    const stillCurrent = () => pending === controller && currentSession() === session;
    try {
      const token = await session.getIdToken();
      if (!stillCurrent()) return "session-changed";
      if (!token) return "sign-in";
      const response = await fetchCalendar("/api/agenda/" + eventId + "/calendar.ics", {
        method: "GET", headers: { Authorization: "Bearer " + token },
        cache: "no-store", credentials: "omit", redirect: "error", signal: controller.signal
      });
      if (!stillCurrent()) return "session-changed";
      if (response.status === 401) return "sign-in";
      if (response.status === 404 || response.status === 403) return "unavailable";
      if (!response.ok || response.headers.get("Content-Type")?.split(";")[0].trim() !== "text/calendar") return "unavailable";
      const file = await response.blob();
      if (!stillCurrent()) return "session-changed";
      saveFile(file, "wat-agenda.ics");
      return "downloaded";
    } catch {
      return stillCurrent() ? "unavailable" : "session-changed";
    } finally {
      if (pending === controller) pending = null;
    }
  };
}
