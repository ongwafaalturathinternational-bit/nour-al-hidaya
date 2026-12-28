"""Parcours du client sur deux profils temporaires. Service simulé, aucune sortie réseau."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,shutil,mimetypes
from datetime import datetime, timedelta, timezone
origin="https://recette.invalid"
store={"revision":0,"record":None}
errors=[]
due_on=datetime.now(timezone(timedelta(hours=1))).date().isoformat()
def respond(route):
    request=route.request
    if not request.url.startswith(origin+"/"):return route.abort()
    path=request.url[len(origin)+1:]
    if path=="firebase-init.js":
        return route.fulfill(content_type="application/javascript",body="""
        window.WAT_ENABLE_DRAFTS=window.WAT_ENABLE_INSTITUTIONAL_READ=true;
        const person={uid:"staff-test",emailVerified:true,getIdToken:async()=>"session-test"};
        const staff={active:true,role:"president",scopes:["governance.correspondence.read","governance.correspondence.draft"]};
        window.firebase={appCheck:()=>({getToken:async()=>({token:"attestation-test"})})};
        window.WATFirebase={environment:"staging",projectId:"wat-connect-staging",ready:false,
          probeWebAppCheck:async()=>({status:window.denied?"denied":"verified"}),
          auth:{currentUser:person,onAuthStateChanged(cb){cb(person);return ()=>{}}},
          db:{collection(){return {doc(){return {onSnapshot(){return ()=>{}},get:async()=>({metadata:{},data:()=>staff})}}}}}};
        window.enter=()=>show(person,{},staff,null);
        """)
    if path=="api/institutional/workspace":
        return route.fulfill(json={"areas":["decisions"],"decisions":[{"reference":"ESSAI-1","adoption":"verified","authorization":"expired","execution":"recorded","dueOn":due_on}]})
    if path=="api/institutional/draft":
        assert request.headers["authorization"]=="Bearer session-test"
        assert request.headers["x-firebase-appcheck"]=="attestation-test"
        if request.method=="POST":
            data=request.post_data_json
            assert "TEST-PRIVE" not in request.post_data
            if data["expected"]!=store["revision"]:return route.fulfill(status=409,json={})
            store.update(revision=store["revision"]+1,record=data["record"])
        return route.fulfill(json=store)
    file=Path(path)
    if file.is_file() and file.resolve().is_relative_to(Path.cwd()) and file.suffix in [".html",".mjs",".js",".css",".png",".webp"]:
        return route.fulfill(path=file,content_type="application/javascript" if file.suffix in [".mjs",".js"] else mimetypes.guess_type(path)[0])
    return route.abort()

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which("google-chrome") or shutil.which("chromium") or shutil.which("chrome"))
    def visit(width):
        p=b.new_page(service_workers="block",reduced_motion="reduce",viewport={"width":width,"height":800})
        p.set_default_timeout(5000)
        p.on("pageerror",lambda e:errors.append(str(e)))
        p.route("**/*",respond)
        p.goto(origin+"/index.html")
        p.evaluate("enter()")
        p.locator("#decisionRows a").wait_for()
        assert "Expirée" in p.locator("#decisionRows").inner_text()
        assert "ESSAI-1" in p.locator("#warnings").inner_text()
        assert due_on in p.locator("#dates").inner_text()
        p.click('[data-action="s18:new:mail"]')
        return p
    def run(p,button,expected):
        tools=p.locator("#writing .draft-local-tools")
        if tools.get_attribute("open") is None:
            tools.locator("summary").click()
        p.fill("#writing input[type=password]","phrase de test uniquement")
        p.get_by_text(button,exact=True).click()
        p.wait_for_function("s=>document.querySelector('#writing [role=status]').textContent.includes(s)",arg=expected)
    def enable(p):
        p.locator(".draft-local-tools summary").click()
        p.locator(".draft-local-tools input[type=checkbox]").check()
    a=visit(1366)
    enable(a)
    a.fill("#writing textarea","TEST-PRIVE")
    run(a,"Enregistrer le brouillon en GED","GED · 1")
    mobile=visit(360)
    enable(mobile)
    run(mobile,"Reprendre depuis la GED","Brouillon")
    mobile.fill("#writing textarea","TEST-PRIVE-2")
    mobile.wait_for_function("document.querySelector('#writing [role=status]').textContent.includes('· 2')",timeout=9000)
    a.evaluate("window.dispatchEvent(new Event('focus'))")
    a.wait_for_function("document.querySelector('#writing textarea').value==='TEST-PRIVE-2'",timeout=8000)
    a.fill("#writing textarea","TEST-PRIVE-3")
    a.wait_for_function("document.querySelector('#writing [role=status]').textContent.includes('· 3')",timeout=8000)
    mobile.fill("#writing textarea","TEST-PRIVE-conflit")
    mobile.wait_for_function("document.querySelector('#writing [role=status]').textContent.includes('Conflit')",timeout=8000)
    assert mobile.locator("#writing textarea").input_value()=="TEST-PRIVE-conflit"
    assert not mobile.locator(".draft-local-tools input[type=checkbox]").is_checked()
    a.evaluate("window.denied=true")
    a.fill("#writing textarea","TEST-PRIVE-4")
    a.wait_for_function("document.querySelector('#writing [role=status]').textContent.includes('suspendue')",timeout=8000)
    assert store["revision"]==3 and not errors,errors
    print("PASS GED deux appareils, lecture au retour, conflit sans écrasement, arrêt App Check")
    b.close()
