const $ = id => document.getElementById(id);
const projectId = document.querySelector('meta[name="recipe-project"]').content;
const profile = $("profile");
const movement = $("movement");
const status = $("status");
const result = $("result");
const fields = ["units", "amount", "year", "stock-revision", "finance-revision"];
const format = new Intl.NumberFormat("fr", { maximumFractionDigits: 0 });
let generation = 0;
let request;

function reset() {
  generation++;
  request?.abort();
  result.hidden = true;
  for (const id of fields) $(id).textContent = "";
  status.textContent = "";
  return generation;
}
for (const select of [profile, movement]) select.addEventListener("change", reset);

document.querySelector("form").addEventListener("submit", async event => {
  event.preventDefault();
  const current = reset();
  const pending = new AbortController();
  request = pending;
  const selected = { profile: profile.value, movementReference: movement.value };
  status.textContent = "Consultation en cours.";
  try {
    const login = await fetch("/api/session/" + encodeURIComponent(selected.profile), { method: "POST", signal: pending.signal });
    if (!login.ok) throw new Error("Session indisponible");
    const { token } = await login.json();
    if (generation !== current) return;
    const response = await fetch("/api/field/finance-reconciliation", {
      method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
      body: JSON.stringify({ projectId, movementReference: selected.movementReference }),
      signal: pending.signal, credentials: "omit", cache: "no-store", redirect: "error"
    });
    const data = await response.json();
    if (generation !== current) return;
    if (response.ok && data.status === "matched") {
      const values = [format.format(data.units) + " unités", format.format(data.amountXof) + " XOF",
        data.fiscalYear, data.stockRevision, data.financeRevision];
      fields.forEach((id, index) => { $(id).textContent = values[index]; });
      result.hidden = false;
      status.textContent = "Rapprochement vérifié.";
    } else if (response.ok && data.status === "unlinked") {
      status.textContent = "Aucun rapprochement pour ce mouvement.";
    } else {
      status.textContent = {
        permission_denied: "Consultation refusée pour ce profil.",
        finance_revision_changed: "La révision Finance a changé. Le rapprochement doit être revu."
      }[data.reason] ?? "Consultation indisponible.";
    }
  } catch {
    if (generation === current) status.textContent = "Consultation indisponible.";
  }
});
