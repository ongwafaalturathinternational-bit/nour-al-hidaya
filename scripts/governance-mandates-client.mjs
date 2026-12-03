const $ = id => document.getElementById(id);
const statusNames = { draft: "Brouillon", reviewed: "Instruit", active: "Actif", expired: "Expiré", revoked: "Révoqué" };
const scopeNames = { "meeting.minutes.sign": "Signature du PV", "meeting.notice.issue": "Émission de convocation" };
const roleNames = { presidence: "Présidence", secretariat_general: "Secrétariat général" };
const messages = {
  permission_denied: "Accès refusé pour ce profil.",
  invalid_request: "Vérifiez les dates, le titulaire et le périmètre du pouvoir.",
  operation_conflict: "Cette tentative est déjà liée à un autre brouillon.",
  mandate_evidence_changed: "Pièce originale non vérifiée ou version devenue obsolète.",
  revision_conflict: "Le dossier a changé. Actualisez la liste avant de reprendre.",
  mandate_date_invalid: "Les dates du mandat ne permettent pas cette action.",
  invalid_transition: "Cette action est indisponible pour l’état actuel du dossier."
};
const actions = {
  authority: { draft: ["review", "Instruire le dossier"], active: ["revoke", "Révoquer le pouvoir"] },
  administrator: { reviewed: ["activate", "Appliquer le mandat fictif"] },
  holder: { active: ["recuse", "Se récuser pour le dossier de réunion"] }
};
let generation = 0;
let records = [];
const pendingDrafts = new Map();

async function reserveDraftAttempt(draft) {
  const fields = Object.entries(draft).sort(([left], [right]) => left.localeCompare(right));
  const bytes = new TextEncoder().encode(JSON.stringify(fields));
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  const key = "wat:mandate-draft:v1:" + Array.from(digest, byte => byte.toString(16).padStart(2, "0")).join("");
  let stored;
  try { stored = sessionStorage.getItem(key); } catch {}
  const existing = pendingDrafts.get(key) ?? stored;
  const operationId = typeof existing === "string" && /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i.test(existing)
    ? existing : crypto.randomUUID();
  pendingDrafts.set(key, operationId);
  try { sessionStorage.setItem(key, operationId); } catch {}
  return { key, operationId };
}

function acknowledgeDraftAttempt({ key, operationId }) {
  if (pendingDrafts.get(key) === operationId) pendingDrafts.delete(key);
  try { if (sessionStorage.getItem(key) === operationId) sessionStorage.removeItem(key); } catch {}
}

function render() {
  const filter = $("filter").value;
  const profile = $("profile").value;
  $("dossiers").replaceChildren(...records.filter(record => !filter ||
    (filter === "due" ? record.expiryNotice : record.status === filter)).map(record => {
    const row = document.createElement("li");
    const title = document.createElement("h2");
    title.textContent = record.holder + " · " + (record.type === "delegated" ? "Délégation" : "Mandat");
    const details = document.createElement("p");
    details.textContent = record.authority + " · " + roleNames[record.function] + " · " + statusNames[record.status] +
      " · Révision " + record.revision + " · Du " + record.startsOn + " au " + record.endsOn;
    const scope = document.createElement("p");
    scope.textContent = "Périmètre : " + scopeNames[record.scope] + " · Exclusion : " + (scopeNames[record.exclusion] ?? "Aucune");
    const power = document.createElement("p");
    power.textContent = record.recused ? "Récusé pour ce dossier de réunion." : record.revokedOn ? "Révoqué le " + record.revokedOn :
      record.usable ? "Pouvoir utilisable pour le dossier fictif." : "Pouvoir indisponible pour le dossier fictif.";
    row.append(title, details, scope, power);
    if (record.expiryNotice) {
      const reminder = document.createElement("p");
      reminder.textContent = "Échéance le " + record.expiryNotice.dueOn + " · Réf. " + record.expiryNotice.reference;
      row.append(reminder);
    }
    const action = actions[profile]?.[record.status];
    if (action && !(action[0] === "recuse" && record.recused)) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = action[1];
      button.addEventListener("click", () => submit({ operation: action[0], id: record.id, revision: record.revision }, button));
      row.append(button);
    }
    return row;
  }));
}

async function request(profile, command) {
  const url = "/api/mandats?" + new URLSearchParams({ profile });
  const response = await fetch(url, command ? {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(command)
  } : undefined);
  const result = await response.json();
  if (!response.ok) throw new Error(messages[result.reason] ?? "Registre de recette indisponible.");
  return result;
}

async function refresh() {
  const active = ++generation;
  const profile = $("profile").value;
  records = [];
  $("prepare").hidden = profile !== "secretary";
  $("status").textContent = "Chargement du périmètre…";
  render();
  try {
    const result = await request(profile);
    if (active !== generation) return;
    records = result.dossiers;
    $("status").textContent = records.length + " dossier(s) dans ce périmètre.";
    render();
  } catch (error) {
    if (active === generation) $("status").textContent = error.message;
  }
}

async function submit(command, button) {
  if (button.disabled) return;
  const active = generation;
  const profile = $("profile").value;
  button.disabled = true;
  try {
    const attempt = command.operation === "prepare" ? await reserveDraftAttempt(command.draft) : null;
    if (active !== generation) return;
    if (attempt) command = { ...command, operationId: attempt.operationId };
    await request(profile, command);
    if (attempt) acknowledgeDraftAttempt(attempt);
    if (active === generation) await refresh();
  } catch (error) {
    if (active === generation) $("status").textContent = error.message;
  } finally {
    button.disabled = false;
  }
}

$("prepare").addEventListener("submit", event => {
  event.preventDefault();
  const draft = Object.fromEntries(new FormData(event.currentTarget));
  draft.exclusion ||= null;
  submit({ operation: "prepare", draft }, event.submitter);
});
$("profile").addEventListener("change", () => {
  $("prepare").reset();
  $("filter").selectedIndex = 0;
  refresh();
});
$("filter").addEventListener("change", render);
$("refresh").addEventListener("click", refresh);
refresh();
