import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import vm from "node:vm";

const html = readFileSync("site-institutionnel.html", "utf8");
const core = html.split('<script id="wat211-core">')[1].split("</script>")[0];
const origin = "https://wat-connect-staging.ongwafaalturathinternational.workers.dev";
const revision = "b".repeat(40);
function setup({ host = origin, sha = revision, env = "staging", config = true } = {}) {
  const calls = [], routes = [];
  let listener;
  const location = {
    origin:host, pathname:"/site-institutionnel.html", href:host+"/site-institutionnel.html",
    assign:url=>routes.push(url.pathname+url.hash)
  };
  const document = {
    documentElement:{lang:"ar"},
    getElementById:()=>({textContent:JSON.stringify(config ? {origin,revision,environment:"staging"} : null)}),
    querySelectorAll:()=>[], addEventListener:(_,fn)=>{ listener=fn; }
  };
  vm.runInNewContext(core, {
    document, location, window:{addEventListener(){}}, MutationObserver:class{observe(){}},
    URL, AbortController, setTimeout, clearTimeout,
    fetch:async (url,opts)=>{
      calls.push([url.origin,opts.credentials,opts.redirect,opts.cache]);
      return new Response(url.pathname==="/index.html" ? '<small data-wat-staging-revision="'+sha+'">' : 'window.WAT_FIREBASE_ENV = "'+env+'";\n');
    }
  });
  return {calls,routes,click:key=>listener({preventDefault(){},stopImmediatePropagation(){},
    target:{closest:s=>key ? s==="[data-wat211-module]" && {dataset:{wat211Module:key}} : s===".portal-open"}})};
}
test("V22 sans portail embarqué, ouverture du vrai formulaire", async()=>{
  assert.ok(!html.includes('id="portal-frame"'));
  assert.ok(readFileSync("index.html","utf8").includes('id="connexion"'));
  const t=setup();
  await t.click();
  assert.deepEqual(t.routes,["/index.html#connexion"]);
  assert.deepEqual(t.calls,Array(2).fill([origin,"omit","error","no-store"]));
});
for(const key of ["portal","nour","club","member","admin","finance","activities","projects","institution"]) {
  test("Route de recette vers un module présent : "+key, async()=>{
    const t=setup();
    await t.click(key);
    assert.equal(t.routes.length,1);
    assert.ok(existsSync(t.routes[0].slice(1).split("#")[0]));
  });
}
for(const options of [{config:false},{host:"https://example.org"},{sha:"a".repeat(40)},{env:"production"}]){
  test("Refus du portail et des modules "+JSON.stringify(options),async()=>{
    const t=setup(options);
    await t.click(); await t.click("finance");
    assert.deepEqual(t.routes,[]);
  });
}
