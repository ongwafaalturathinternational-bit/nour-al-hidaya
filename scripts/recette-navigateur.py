"""Contrôle de l'artefact Web uniquement. Aucun identifiant ni accès distant."""
import hashlib
import functools, json, shutil, sys, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

sha=sys.argv[1]
out=Path("preuves")
out.mkdir(exist_ok=True)
(out/"empreintes.json").write_text(json.dumps({str(f.relative_to("web-dist")):hashlib.sha256(f.read_bytes()).hexdigest() for f in Path("web-dist").rglob("*") if f.is_file()},indent=2))
assert 'data-wat-staging-revision="'+sha+'"' in Path("web-dist/index.html").read_text()
assert Path("web-dist/firebase-init.js").read_text().startswith('window.WAT_FIREBASE_ENV = "staging";')
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Quiet,directory="web-dist"))
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f"http://127.0.0.1:{server.server_port}/"
site=base+"site-institutionnel.html"
routes={"portal":"index.html#connexion","nour":"nour-al-hidaya.html","club":"club-khuddam-inscription.html",
        "member":"club-khuddam-espace.html","admin":"administration.html","finance":"finance.html",
        "activities":"activites.html","projects":"projets.html","institution":"institutionnel.html"}
rows=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which("google-chrome") or shutil.which("chromium"),
                              args=["--disable-background-networking","--disable-quic","--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"])
    for width,height in [(1366,768),(360,800)]:
        ctx=browser.new_context(viewport={"width":width,"height":height},service_workers="block",reduced_motion="reduce")
        ctx.route("**/*",lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
        page=ctx.new_page()
        page.set_default_timeout(4000)
        for language in ("fr","en","ar"):
            for key,dest in routes.items():
                row=dict(width=width,language=language,module=key,ok=False)
                rows.append(row)
                try:
                    page.goto(site+"#/services")
                    page.locator("#wat9-language").select_option(language,force=True)
                    page.wait_for_function("l=>document.documentElement.lang===l",arg=language)
                    check=page.locator("[data-wat211-check]:visible").first
                    check.click()
                    button=page.locator("[data-wat211-module="+key+"]:visible").first
                    button.click()
                    page.wait_for_url(base+dest)
                    page.wait_for_load_state("domcontentloaded")
                    assert page.evaluate("document.body.innerText.trim().length")>0
                    assert page.evaluate("document.documentElement.lang")==language
                    assert page.evaluate("getComputedStyle(document.documentElement).direction")==("rtl" if language=="ar" else "ltr")
                    if key=="portal":
                        panel=page.locator("#connexion")
                        assert page.evaluate("Math.abs(document.body.offsetWidth-document.documentElement.clientWidth)<=1"),"Marges d’impression appliquées au portail"
                        assert panel.get_by_text({"fr":"Quel compte utiliser ?","en":"Which account should I use?","ar":"أيّ حساب أستخدم؟"}[language],exact=True).count()==1
                        if language!="fr":
                            for phrase in ["Les espaces privés","Un accès centralisé","Quel compte utiliser","Candidats au Club","Se connecter","Les candidats au Club"]:
                                assert phrase not in panel.inner_text(),phrase
                        page.locator("#forgotButton").click()
                        page.get_by_text({"fr":"Saisissez d’abord","en":"Enter your email","ar":"أدخل بريدك"}[language]).first.wait_for(timeout=2000)
                    row["overflow"]=page.evaluate("Math.max(0,document.documentElement.scrollWidth-innerWidth)")
                    row["ok"]=True
                    if key=="portal": page.screenshot(path=str(out/f"portail-{width}-{language}.png"))
                except Exception as error:
                    row["error"]=str(error)[:250]
                    print(row,flush=True)
                    page.screenshot(path=str(out/f"refus-{width}-{language}-{key}.png"))
                    if len([r for r in rows if not r["ok"]])>=6: break
                finally:
                    (out/"navigation.json").write_text(json.dumps(rows,ensure_ascii=False,indent=2))
        # Simulate the interface of the authorized agent, not a Firebase login:
        # exercise the existing link renderer in the real DOM with no server call.
        page.goto(base+"index.html#connexion")
        page.wait_for_function("!!window.WATSpace")
        page.evaluate("""() => {
          document.querySelector('#workspace').hidden=false;
          const shortcuts=document.querySelector('#roleShortcuts');
          shortcuts.hidden=false;delete shortcuts.dataset.learnerV25;
          shortcuts.querySelector('.quick5').replaceChildren();
          document.querySelector('#modules').replaceChildren();
          WATSpace.link('Admissions Nour','Ouvrir les admissions','nour-admissions.html');
        }""")
        for scope in ("#modules","#roleShortcuts"):
            link=page.locator(scope+' a[href="nour-admissions.html"]')
            assert link.count()==1,scope
            img=link.locator('img[src="wat-nour.png"]')
            assert img.count()==1,scope
            img.wait_for(state="attached")
            page.wait_for_function("(scope)=>document.querySelector(scope+' a[href=\"nour-admissions.html\"] img').naturalWidth>0",arg=scope)
        assert page.locator('#roleShortcuts a[href="nour-admissions.html"] span').inner_text().strip()
        print(f"Logo officiel Nour dans menu et raccourci : {width}x{height}",flush=True)
        # Simulate a stale JS file in an otherwise fresh page; ensure the logout
        # handler refuses to call even the stub, not an actual Firebase service.
        page.evaluate("""() => {
          window.watLogoutCalls=0;
          window.WATFirebase.revision='ancienne-revision';
          window.WATFirebase.signOutSafely=async()=>{window.watLogoutCalls++};
          const b=document.querySelector('#logoutButton');
          b.disabled=false;b.click();
        }""")
        assert page.evaluate("window.watLogoutCalls") == 0
        assert page.locator("#logoutStatus").inner_text().strip()
        assert page.evaluate("document.querySelector('#logoutButton').disabled") is False
        print(f"Protection contre une révision de déconnexion obsolète : {width}x{height}",flush=True)
        ctx.close()
    browser.close()
server.shutdown()
print("Navigation",sum(r["ok"] for r in rows),"/ 54",flush=True)
assert len(rows)==54 and all(r["ok"] for r in rows)

