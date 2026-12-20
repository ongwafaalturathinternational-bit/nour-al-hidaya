"""Exercice local du parcours projet, sans jeton de production et sans service distant."""
import functools,http.server,threading,os,secrets,subprocess,shutil,re
from pathlib import Path
from playwright.sync_api import sync_playwright
if os.environ.get("FIRESTORE_EMULATOR_HOST")!="127.0.0.1:8080" or os.environ.get("FIREBASE_AUTH_EMULATOR_HOST")!="127.0.0.1:9099":
    raise RuntimeError("Émulateurs locaux obligatoires")
password=secrets.token_urlsafe(20)
subprocess.run(["node","--input-type=module","-e", """
import {initializeApp} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
import {getFirestore} from 'firebase-admin/firestore';
const app=initializeApp({projectId:'demo-wat-connect'});
const user=await getAuth(app).createUser({email:'pilotage@example.invalid',emailVerified:true,password:process.env.TEST_PASS});
await getFirestore(app).doc('staffAccess/'+user.uid).set({active:true,role:'president',scopes:['projects.manage','activities.manage','volunteers.read','finance.control.read']});
"""],check=True,env={**os.environ,"TEST_PASS":password})
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(http.server.SimpleHTTPRequestHandler,directory="web-dist"))
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f"http://127.0.0.1:{server.server_port}/"
init=Path("web-dist/firebase-init.js").read_text().replace('projectId: "wat-connect-staging"','projectId: "demo-wat-connect"')
marker="const db = window.firebase.firestore();"
assert init.count(marker)==1 and 'projectId: "demo-wat-connect"' in init
init=init.replace(marker,marker+"""
db.useEmulator("127.0.0.1",8080);
window.firebase.auth().useEmulator("http://127.0.0.1:9099",{disableWarnings:true});
""")
revision=re.search(r'data-wat-staging-revision="([a-f0-9]{40})"',Path("web-dist/index.html").read_text())
assert revision, "Révision staging manquante"
init_urls={base+"firebase-init.js",base+"firebase-init.js?watrev="+revision.group(1)}
def local(route):
    url=route.request.url
    if url in init_urls:
        route.fulfill(content_type="application/javascript",body=init)
    elif url.startswith(base+"firebase-init.js?"):
        route.abort() # Une autre révision ne doit jamais charger Firebase réel.
    elif url.startswith((base,"http://127.0.0.1:8080/","http://127.0.0.1:9099/")):
        route.continue_()
    else: route.abort()
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which("google-chrome"),args=["--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"])
    ctx=b.new_context(service_workers="block",accept_downloads=True)
    ctx.route("**/*",local)
    page=ctx.new_page()
    page.set_default_timeout(12000)
    page.on("pageerror",lambda err:print(err.name,flush=True))
    page.goto(base+"index.html#connexion")
    page.fill("#email","pilotage@example.invalid")
    page.fill("#password",password)
    page.click("#loginButton")
    page.click('#modules a[href="projets.html"]')
    page.fill("#name","Distribution fictive")
    page.fill("#code","WAT-ESSAI")
    page.fill("#description","Fournitures pour la recette")
    page.click("#saveButton")
    page.get_by_text("Projet enregistré.",exact=True).wait_for()
    page.goto(base+"index.html")
    page.click("#pilotage button")
    page.click('#pilotage a[href*="fiche="]')
    for k,v in dict(date="2027-02-01",code="J1",objective="Distribuer les kits",indicator="Kits",target="30",actual="12",source="PV-ESSAI").items():
        page.fill("#suivi [name="+k+"]",v)
    page.click("#suivi form button")
    page.get_by_text("Relevé enregistré",exact=True).wait_for()
    page.reload()
    page.get_by_text("Kits : 12 / 30",exact=False).wait_for()
    with page.expect_download() as got:
        page.get_by_text("Exporter le suivi interne").click()
    report=got.value.path().read_text()
    assert "PV-ESSAI" in report and "12 / 30" in report and "WAT-ESSAI" in report
    page.click('#suivi a[href*="projet="]')
    page.wait_for_function("()=>document.querySelector('#projectId')?.value && document.querySelector('#projectId').value===document.querySelector('#projectFilter').value")
    print("OK : connexion, projet, portefeuille, jalon, relecture, export, activité liée")
    b.close()
server.shutdown()
