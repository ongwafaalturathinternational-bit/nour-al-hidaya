import { createAttendanceAttempt } from "./assisted-attendance-recipe-state.mjs";

const profile = document.querySelector("#profile");
const result = document.querySelector("#result");
const form = document.querySelector("form");
profile.value = sessionStorage.getItem("wat-attendance-recipe-profile") ?? "agent-a";
let sessionRevision = 0;
const attempts = createAttendanceAttempt({
  storage: sessionStorage,
  session: () => ({ profile: profile.value, revision: sessionRevision }),
  online: () => navigator.onLine,
  async send(selectedProfile, attempt, isCurrentSession) {
    const login = await fetch("/api/session/" + encodeURIComponent(selectedProfile), { method: "POST" });
    if (!login.ok) return Response.json({ reason: "authentication_required" }, { status: login.status });
    const { token } = await login.json();
    if (!isCurrentSession()) throw new Error("La session de recette a changé.");
    return fetch("/api/field/assisted-attendance", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
      body: JSON.stringify(attempt)
    });
  }
});

function showPending() {
  result.textContent = attempts.pending() ? "Tentative conservée pour cette session." : "Aucune tentative à reprendre.";
}
profile.addEventListener("change", () => {
  sessionRevision += 1;
  sessionStorage.setItem("wat-attendance-recipe-profile", profile.value);
  showPending();
});
form.addEventListener("submit", event => {
  event.preventDefault();
  const fields = new FormData(form);
  if (attempts.prepare({ activityId: "activite-fictive", enrollmentId: fields.get("enrollmentId"),
    status: fields.get("status"), expectedRevision: Number(fields.get("revision")) })) showPending();
  else result.textContent = "La saisie est invalide ou une tentative attend déjà son reçu.";
});
document.querySelector("#resume").addEventListener("click", async () => {
  const startedRevision = sessionRevision;
  const outcome = await attempts.resume();
  if (startedRevision !== sessionRevision || outcome.state === "session_changed") return;
  const messages = {
    empty: "Aucune tentative à reprendre.", busy: "Transmission en cours.",
    offline: "Hors connexion. La tentative est conservée.",
    unconfirmed: "Reçu indisponible. Reprenez la même tentative.",
    refused: outcome.reason === "revision_conflict" ? "La révision a changé. La tentative est conservée." : "Écriture refusée. La tentative est conservée."
  };
  result.textContent = outcome.state === "confirmed"
    ? `Reçu ${outcome.receipt.reference} · révision ${outcome.receipt.revision}${outcome.receipt.replayed ? " · restitué" : ""}`
    : messages[outcome.state];
});
showPending();
