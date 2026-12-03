const element = id => document.getElementById(id);
const buttons = [...document.querySelectorAll("button[data-step]")];
const errors = {
  original_unverified: "Vérifiez les pièces originales avant de préparer le PV.",
  minutes_required: "Préparez le procès-verbal.",
  signature_required: "Les signatures du PV doivent être qualifiées.",
  adoption_required: "L’acte d’adoption doit être contrôlé avant l’autorisation.",
  decision_not_executable: "L’acte distinct d’autorisation doit être contrôlé avant l’exécution.",
  minutes_changed: "La pièce a changé. Préparez une nouvelle révision du procès-verbal.",
  step_pending: "Un contrôle est déjà en cours."
};
let state;

function render() {
  if (!state) return;
  const { meeting, pieces, minutesRevision, minutesObsolete, qualified, adopted, authorized, executed } = state;
  element("agenda").textContent = meeting.date + " · " + state.subject;
  element("attendance").textContent = meeting.present + " présents, " + meeting.proxies + " procuration. Vote : " +
    meeting.votes.for + " pour, " + meeting.votes.against + " contre, " + meeting.votes.abstain + " abstention.";
  element("pieces").replaceChildren(...pieces.map(piece => {
    const item = document.createElement("li");
    item.textContent = piece.label + " · " + (piece.verified ? "Vérifiée" : "À vérifier");
    return item;
  }));
  element("minutes").textContent = minutesRevision
    ? "Révision " + minutesRevision + (minutesObsolete ? " · Pièce remplacée, nouvelle instruction requise" :
      qualified ? " · Signatures qualifiées" : " · Signatures à contrôler")
    : "À préparer";
  element("decision").textContent = minutesObsolete && adopted ? "Adoption liée à l’ancienne version" :
    adopted ? "Adoption fictive contrôlée" : "Adoption à contrôler";
  element("authorization").textContent = minutesObsolete && authorized ? "Autorisation liée à l’ancienne version" :
    authorized ? "Autorisation fictive contrôlée" : "Autorisation à contrôler";
  element("execution").textContent = executed ? "Exécution fictive enregistrée" : "En attente";
  const unavailable = {
    pieces: pieces.every(piece => piece.verified),
    minutes: !pieces.every(piece => piece.verified) || Boolean(minutesRevision && !minutesObsolete),
    signatures: !minutesRevision || qualified || minutesObsolete,
    adoption: !qualified || adopted || minutesObsolete,
    authorization: !adopted || authorized || minutesObsolete,
    execution: !authorized || executed || minutesObsolete
  };
  for (const button of buttons) {
    button.disabled = unavailable[button.dataset.step];
    if (button.dataset.step === "minutes") button.textContent = minutesObsolete
      ? "Préparer une nouvelle révision du procès-verbal" : "Préparer le procès-verbal";
  }
}

async function request(url, method = "GET") {
  const response = await fetch(url, { method, cache: "no-store" });
  const result = await response.json();
  if (result.state) state = result.state;
  if (!response.ok) throw new Error(errors[result.reason] ?? "Le contrôle est indisponible.");
}

element("actions").addEventListener("click", async event => {
  const button = event.target.closest("button[data-step]");
  if (!button || button.disabled) return;
  buttons.forEach(item => { item.disabled = true; });
  element("status").textContent = "Contrôle en cours…";
  try {
    await request("/api/" + button.dataset.step, "POST");
    element("status").textContent = "Étape confirmée.";
  } catch (error) {
    element("status").textContent = error.message;
  } finally {
    render();
  }
});

try {
  await request("/api/state");
  render();
  element("status").textContent = "Réunion fictive chargée.";
} catch {
  element("status").textContent = "Recette locale indisponible.";
}
