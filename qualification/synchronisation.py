"""Deux navigateurs distincts sur émulateurs de boucle locale, jamais sur une base partagée."""
from pathlib import Path
import functools, http.server, os, secrets, shutil, subprocess, threading
from playwright.sync_api import sync_playwright

if (os.environ.get("FIRESTORE_EMULATOR_HOST"),os.environ.get("FIREBASE_AUTH_EMULATOR_HOST")) != ("127.0.0.1:8080","127.0.0.1:9099"):
    raise RuntimeError("Émulateurs locaux obligatoires")
password=secrets.token_urlsafe(22)
subprocess.run(["node","--input-type=module","-e","""
import {initializeApp} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
import {getFirestore} from 'firebase-admin/firestore';
const app=initializeApp({projectId:'demo-wat-connect'});
const user=await getAuth(app).createUser({email:'eleve9@example.invalid',emailVerified:true,password:process.env.TEST_PASS});
await getFirestore(app).doc('users/'+user.uid).set({role:'apprenant',displayName:'Essai',learningMode:'seul'});
"""],env={**os.environ,"TEST_PASS":password},check=True)
server=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(http.server.SimpleHTTPRequestHandler,directory="web-dist"))
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f"http://127.0.0.1:{server.server_port}/"
init=Path("web-dist/firebase-init.js").read_text()
marker="const db = window.firebase.firestore();"
assert init.count(marker)==1 and 'projectId: "wat-connect-staging"' in init
init=init.replace('projectId: "wat-connect-staging"','projectId: "demo-wat-connect"').replace(marker,marker+"""
db.useEmulator("127.0.0.1",8080);
window.firebase.auth().useEmulator("http://127.0.0.1:9099",{disableWarnings:true});
""")
def local(route):
    url=route.request.url
    if url.split("?")[0]==base+"firebase-init.js":
        return route.fulfill(content_type="application/javascript",body=init)
    if url.startswith((base,"http://127.0.0.1:8080/","http://127.0.0.1:9099/")):
        return route.continue_()
    route.abort()
with sync_playwright() as pw:
    def client(width):
        b=pw.chromium.launch(executable_path=shutil.which("google-chrome"),args=["--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"])
        ctx=b.new_context(viewport={"width":width,"height":800},service_workers="block")
        ctx.route("**/*",local)
        p=ctx.new_page()
        p.set_default_timeout(20000)
        p.goto(base+"nour-al-hidaya.html#nowelcome")
        assert p.evaluate("WATFirebase.projectId")== "demo-wat-connect"
        p.evaluate("async pwd=>{await WATFirebase.auth.signInWithEmailAndPassword('eleve9@example.invalid',pwd)}",password)
        p.wait_for_function("S.role==='apprenant' && WATFirebase.auth.currentUser.emailVerified && S.cur===WATFirebase.auth.currentUser.uid")
        return p
    a,b=client(360),client(1366)
    assert a.evaluate("S.cur")==b.evaluate("S.cur")
    print("PASS Auth, même apprenant vérifié, deux processus et stockages séparés",flush=True)
    for score,(sender,reader) in enumerate(((a,b),(b,a)),1):
        sender.context.set_offline(True)
        sender.wait_for_function("!navigator.onLine")
        sender.evaluate("""async n=>{
          await queueAndSyncProgress(S.cur,1,n,3);
          await queueAndSyncLearning(S.cur,'reflection-1',{kind:'reflection',itemId:'1',value:'Essai '+n,date:'2026-12-27'});
        }""",score)
        assert sender.evaluate("readProgressQueue(S.cur,true).length===1 && readLearningQueue(S.cur,true).length===1")
        assert reader.evaluate("readProgressQueue(S.cur,true).length===0 && readLearningQueue(S.cur,true).length===0")
        sender.context.set_offline(False)
        sender.wait_for_function("navigator.onLine && !readProgressQueue(S.cur,true).length && !readLearningQueue(S.cur,true).length")
        reader.reload()
        reader.wait_for_function("n=>S.role==='apprenant' && S.done[S.cur]?.[1]?.s===n && S.reflect[S.cur+':1']==='Essai '+n",arg=score)
        print("PASS",score,"progression et réflexion relues sur le second client après retour réseau",flush=True)
    for p in [a,b]:
        p.evaluate("async()=>{await WATFirebase.auth.signOut()}")
        p.wait_for_function("!S.cur && !S.role")
    print("PASS déconnexion des deux clients",flush=True)
server.shutdown()
