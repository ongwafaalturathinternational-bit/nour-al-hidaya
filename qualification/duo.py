"""Android WebView et Chrome sur émulateurs de boucle locale, jamais sur une base partagée."""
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
import json,time,websocket,urllib.request
class Android:
    def __init__(self):
        app="org.wafaalturath.watconnect.staging.pilote"
        adb=lambda *args:subprocess.check_output(["adb",*args],text=True).strip()
        adb("shell","am","start","-W","-n",app+".lab49/"+app+".MainActivity")
        pid=adb("shell","pidof",app+".lab49")
        adb("forward","tcp:9222","localabstract:webview_devtools_remote_"+pid)
        for _ in range(35):
            try:
                targets=json.load(urllib.request.urlopen("http://127.0.0.1:9222/json",timeout=2))
                target=next(t for t in targets if "localhost" in t["url"])
                self.ws=websocket.create_connection(target["webSocketDebuggerUrl"],suppress_origin=True,timeout=35)
                break
            except Exception:time.sleep(1)
        else:raise RuntimeError("WebView Nour absente")
        self.i=0
        self.call("Network.enable",{})
    def call(self,method,params):
        self.i+=1
        self.ws.send(json.dumps(dict(id=self.i,method=method,params=params)))
        while True:
            msg=json.loads(self.ws.recv())
            if msg.get("id")==self.i:
                assert "error" not in msg,method
                return msg["result"]
    def evaluate(self,expr):
        result=self.call("Runtime.evaluate",dict(expression=expr,awaitPromise=True,returnByValue=True))
        if "exceptionDetails" in result:raise RuntimeError(result["exceptionDetails"].get("exception",{}).get("className","exception WebView"))
        return result["result"].get("value")
    def offline(self,flag):
        self.call("Network.emulateNetworkConditions",dict(offline=flag,latency=0,downloadThroughput=-1,uploadThroughput=-1))
def wait(p,expr):
    for _ in range(120):
        if p.evaluate(expr):return
        time.sleep(.25)
    raise AssertionError(expr)
def net(p,flag):
    if isinstance(p,Android):p.offline(flag)
    else:p.context.set_offline(flag)
    wait(p,"!navigator.onLine" if flag else "navigator.onLine")
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which("google-chrome"))
    desktop=browser.new_page(service_workers="block")
    desktop.route("**/*",lambda r:r.continue_() if r.request.url.startswith((base,"http://127.0.0.1:8080/","http://127.0.0.1:9099/")) else r.abort())
    desktop.goto(base)
    mobile=Android()
    for p in (desktop,mobile):
        print("Client",type(p).__name__,flush=True)
        wait(p,"window.WATFirebase?.ready===true")
        assert p.evaluate("WATFirebase.projectId")== "demo-wat-connect"
        wait(p,"document.readyState==='complete' && document.querySelector('#splash')?.hidden")
        p.evaluate("""document.querySelector('[data-action="go:login"]').click()""")
        time.sleep(1)
        print("Portail",p.evaluate("[typeof WATSpace,typeof Object.hasOwn,location.hash==='#connexion',document.querySelector('#loginMain').hidden,document.querySelector('#loginButton').disabled,typeof document.querySelector('#loginForm').requestSubmit]"),flush=True)
        wait(p,"document.querySelector('#loginButton')?.disabled===false && !document.querySelector('#loginMain').hidden")
        p.evaluate("document.querySelector('#email').value='eleve9@example.invalid';document.querySelector('#password').value="+json.dumps(password)+";document.querySelector('#loginButton').click()")
        wait(p,"!document.querySelector('#workspace').hidden && document.querySelector('#links a[href*=nour-al-hidaya]')!==null")
        assert p.evaluate("document.querySelector('#checkWeb').hidden && document.querySelector('#skipContent').hash==='#main'")
        print("PASS connexion portail et lien apprenant",flush=True)
        if p is desktop:
            with desktop.expect_navigation(url="**/nour-al-hidaya.html*",wait_until="load"):
                desktop.locator("#links a[href*=nour-al-hidaya]").evaluate("(link)=>link.click()")
        else:
            p.evaluate("setTimeout(()=>document.querySelector('#links a[href*=nour-al-hidaya]').click(),150);true")
            time.sleep(3)
            wait(p,"location.pathname.endsWith('nour-al-hidaya.html') && document.readyState==='complete'")
        wait(p,"typeof S!=='undefined' && S.role==='apprenant' && WATFirebase.auth.currentUser.emailVerified && S.cur===WATFirebase.auth.currentUser.uid")
    assert mobile.evaluate("S.cur")==desktop.evaluate("S.cur")
    print("PASS Auth apprenant vérifié Android et Chrome",flush=True)
    for n,(sender,reader) in enumerate(((mobile,desktop),(desktop,mobile)),1):
        net(sender,True)
        sender.evaluate(f"""(async()=>{{
          await queueAndSyncProgress(S.cur,1,{n},3);
          await queueAndSyncLearning(S.cur,'reflection-1',{{kind:'reflection',itemId:'1',value:'Duo {n}',date:'2026-12-28'}});
        }})()""")
        assert sender.evaluate("readProgressQueue(S.cur,true).length===1 && readLearningQueue(S.cur,true).length===1")
        assert reader.evaluate("readProgressQueue(S.cur,true).length===0 && readLearningQueue(S.cur,true).length===0")
        net(sender,False)
        wait(sender,"!readProgressQueue(S.cur,true).length && !readLearningQueue(S.cur,true).length")
        net(reader,True)
        net(reader,False)
        wait(reader,f"S.done[S.cur]?.[1]?.s==={n} && S.reflect[S.cur+':1']==='Duo {n}'")
        print("PASS trajet",n,"progression et réflexion après reconnexion sans rechargement",flush=True)
    for p in (mobile,desktop):
        p.evaluate("WATFirebase.auth.signOut()")
        wait(p,"!S.cur && !S.role")
    print("PASS déconnexion des deux clients",flush=True)
    browser.close()
server.shutdown()
