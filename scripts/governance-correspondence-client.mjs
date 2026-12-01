const $ = id => document.getElementById(id);
const states = { received: "Reçu", assigned: "Affecté", qualified: "Qualifié", archived: "Archivé", returned: "Retourné pour correction" };
const messages = {
  permission_denied: "Accès refusé pour ce profil.",
  revision_conflict: "Le dossier a changé. Rechargez sa version courante.",
  original_changed: "La pièce originale a changé. Reprenez le contrôle de la version courante.",
  invalid_request: "Vérifiez le contenu fictif et la classification."
};
let state;
let generation = 0;

async function request(profile, command) {
  const response = await fetch("/api/courrier?" + new URLSearchParams({ profile }), command ? {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(command)
  } : undefined);
  const result = await response.json();
  if (!response.ok) throw new Error(messages[result.reason] ?? "Le dossier de recette est indisponible.");
  return result;
}

function button(text, operation, revision) {
  const control = document.createElement("button");
  control.type = "button";
  control.textContent = text;
  control.addEventListener("click", () => submit({ operation, revision }, control));
  return control;
}

function render() {
  $("file").hidden = !state?.dossier;
  $("actions").replaceChildren();
  $("versions").replaceChildren();
  $("summary").textContent = "";
  $("proof").textContent = "";
  if (!state?.dossier) return;
  const { dossier, versions } = state;
  const profile = $("profile").value;
  $("summary").textContent = [dossier.reference, dossier.series, "Version " + dossier.version, dossier.classification, states[dossier.status]].join(" · ");
  $("proof").textContent = dossier.originalChecked ? "Original de cette version contrôlé." : "Original à contrôler.";
  if (profile === "secretary" && dossier.status === "received") $("actions").append(button("Affecter au contrôle", "assign", dossier.revision));
  if (profile === "secretary" && dossier.status === "qualified") $("actions").append(button("Archiver la version", "archive", dossier.revision));
  if (profile === "verifier" && dossier.status === "assigned") {
    $("actions").append(button("Vérifier l’original", "verify", dossier.revision), button("Retourner pour correction", "return", dossier.revision));
  }
  $("replacement").hidden = profile !== "secretary";
  $("versions").replaceChildren(...versions.map(version => {
    const item = document.createElement("li");
    item.textContent = "Version " + version.version + " · " + version.classification + " · " + states[version.status];
    return item;
  }));
}

async function refresh() {
  const current = ++generation;
  const profile = $("profile").value;
  state = null;
  render();
  $("status").textContent = "Chargement du dossier…";
  try {
    const result = await request(profile);
    if (current !== generation) return;
    state = result;
    $("status").textContent = result.dossier ? "Dossier de recette chargé." : "Aucun dossier affecté.";
    render();
  } catch (error) {
    if (current === generation) $("status").textContent = error.message;
  }
}

async function submit(command, control) {
  if (!state?.dossier || control.disabled) return;
  const current = generation;
  control.disabled = true;
  try {
    await request($("profile").value, command);
    if (current === generation) {
      if (command.operation === "replace") $("replacement").reset();
      await refresh();
    }
  } catch (error) {
    if (current === generation) $("status").textContent = error.message;
  } finally {
    control.disabled = false;
  }
}

$("replacement").addEventListener("submit", event => {
  event.preventDefault();
  if (!state?.dossier) return;
  submit({ ...Object.fromEntries(new FormData(event.currentTarget)), operation: "replace", revision: state.dossier.revision }, event.submitter);
});
$("profile").addEventListener("change", () => { $("replacement").reset(); refresh(); });
refresh();
