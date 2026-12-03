import assert from "node:assert/strict";
import test from "node:test";
import { createCalendarDownload } from "../lib/wat-calendar-download.mjs";

test("le téléchargement Agenda ignore un fichier arrivé après changement de session", async () => {
  const invited = { async getIdToken() { return "invitation-fictive"; } };
  let session = invited;
  let respond;
  const saved = [];
  const download = createCalendarDownload({
    currentSession: () => session,
    fetchCalendar(url, options) {
      assert.equal(url, "/api/agenda/reunion/calendar.ics");
      assert.equal(options.cache, "no-store");
      assert.equal(options.credentials, "omit");
      assert.equal(options.redirect, "error");
      assert.equal(options.headers.Authorization, "Bearer invitation-fictive");
      return new Promise(resolve => { respond = resolve; });
    },
    saveFile: (blob, name) => saved.push({ blob, name })
  });
  assert.equal(await download("../reunion"), "invalid");
  const pending = download("reunion");
  await Promise.resolve();
  session = { async getIdToken() { return "compte-externe"; } };
  respond(new Response("BEGIN:VCALENDAR", { headers: { "Content-Type": "text/calendar; charset=utf-8" } }));
  assert.equal(await pending, "session-changed");
  assert.equal(saved.length, 0);

  session = invited;
  const denied = download("reunion");
  await Promise.resolve();
  respond(new Response(null, { status: 404 }));
  assert.equal(await denied, "unavailable");
  assert.equal(saved.length, 0);
  const allowed = download("reunion");
  await Promise.resolve();
  respond(new Response("BEGIN:VCALENDAR", { headers: { "Content-Type": "text/calendar; charset=utf-8" } }));
  assert.equal(await allowed, "downloaded");
  assert.equal(saved[0].name, "wat-agenda.ics");
  assert.equal(await saved[0].blob.text(), "BEGIN:VCALENDAR");
});
