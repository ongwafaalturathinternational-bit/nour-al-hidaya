import { createCalendarDownload } from "/lib/wat-calendar-download.mjs";

const profile = document.getElementById("profile");
const button = document.getElementById("download");
const result = document.getElementById("result");
const eventId = document.querySelector('meta[name="agenda-reference"]').content;
let current;

function selectSession() {
  const selected = profile.value;
  current = {
    async getIdToken() {
      const response = await fetch("/api/session/" + encodeURIComponent(selected), { method: "POST" });
      return response.ok ? (await response.json()).token : null;
    }
  };
  button.disabled = false;
  result.textContent = "";
}
const download = createCalendarDownload({
  currentSession: () => current,
  saveFile(file, name) {
    const url = URL.createObjectURL(file);
    const anchor = document.createElement("a");
    anchor.download = name;
    anchor.href = url;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
});
profile.addEventListener("change", selectSession);
button.addEventListener("click", async () => {
  const session = current;
  button.disabled = true;
  const status = await download(eventId);
  if (session !== current) return;
  result.textContent = status === "downloaded" ? "Calendrier téléchargé. Ouvrez-le dans votre application Agenda."
    : status === "sign-in" ? "Session de recette indisponible."
    : "Calendrier indisponible pour ce profil.";
  button.disabled = false;
});
selectSession();
