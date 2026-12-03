const manager = location.pathname !== "/titulaire";
const role = manager ? "gestionnaire" : "titulaire";
const panel = document.getElementById(role);
panel.hidden = false;
const status = document.getElementById("status");
const key = "wat-staff-recipe-" + role;
const data = JSON.parse(sessionStorage.getItem(key) ?? "{}");
const persist = () => sessionStorage.setItem(key, JSON.stringify(data));

async function send(operation, body) {
  const login = await fetch("/api/session/" + role, { method: "POST" });
  if (!login.ok) return { reason: "authentication_required" };
  const { token, email } = await login.json();
  const response = await fetch("/api/staff/accounts/" + operation, {
    method: "POST",
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: JSON.stringify(body(email))
  });
  return response.json();
}

const messages = {
  pending_verification: "Compte en attente de vérification. Accès d’équipe inactif.",
  delivered: "Invitation déposée dans la boîte fictive du titulaire.",
  address_verified: "Adresse vérifiée. Vous pouvez accepter l’invitation.",
  active: "Accès d’équipe activé.",
  suspended: "Accès d’équipe suspendu.",
  accepted: "Invitation acceptée. L’activation relève du gestionnaire.",
  authentication_required: "Session indisponible. Vérifiez que l’invitation a été remise.",
  permission_denied: "Commande refusée pour ce profil.",
  verification_required: "Vérification de l’adresse requise.",
  invitation_acceptance_required: "Acceptation du titulaire requise avant activation.",
  invitation_unavailable: "Invitation indisponible.",
  revision_conflict: "Le compte a changé. Retrouvez son état avec le bouton de préparation."
};
const buttons = [...panel.querySelectorAll("button")];
function refresh() {
  for (const button of buttons) {
    const command = button.dataset.command;
    button.disabled = manager ? command !== "create" && !data.uid : command === "accept" && !data.deliveryId;
  }
}
async function execute(command) {
  switch (command) {
    case "create":
      data.createId ??= crypto.randomUUID();
      persist();
      return send("create", email => ({ email, operationId: data.createId,
        displayName: "Titulaire fictif", role: "agent", scopes: ["attendance.read"] }));
    case "deliver":
      data.deliverId ??= crypto.randomUUID();
      persist();
      return send("deliver", () => ({ uid: data.uid, revision: data.revision,
        operationId: data.deliverId, purpose: "invitation" }));
    case "inbox":
      return send("inbox", () => ({}));
    case "accept":
      return send("accept", () => ({ deliveryId: data.deliveryId }));
    default:
      return send("change", () => ({ uid: data.uid, revision: data.revision, operation: command }));
  }
}
for (const button of buttons) {
  button.addEventListener("click", async () => {
    for (const item of buttons) item.disabled = true;
    status.textContent = "Commande en cours.";
    try {
      const result = await execute(button.dataset.command);
      if (result.uid) data.uid = result.uid;
      if (Number.isSafeInteger(result.revision)) data.revision = result.revision;
      if (result.deliveryId) data.deliveryId = result.deliveryId;
      if (result.reason === "delivery_expired") delete data.deliverId;
      persist();
      const state = result.reason ?? result.status ?? result.state ?? (result.ok && "accepted");
      status.textContent = messages[state] ?? "Commande non confirmée. La tentative reste disponible.";
    } catch {
      status.textContent = "Réponse indisponible. Vous pouvez reprendre la même tentative.";
    } finally {
      refresh();
    }
  });
}
refresh();
