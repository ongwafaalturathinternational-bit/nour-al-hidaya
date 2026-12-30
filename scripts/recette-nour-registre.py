"""Recette navigateur du registre Nour. Toutes les requêtes sont interceptées:
aucun appel Firebase, Cloudflare ou WAT Connect réel, aucun compte réel.
"""
import json
import shutil, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
ORIGIN = "https://wat-connect-staging.ongwafaalturathinternational.workers.dev"
GROUP = "NOUR-REC-20261218-01-GROUPE"
LEARNER = "740ad1a0-6c22-4cc0-8966-0c28ae00c7bf"
SESSION = "a" * 64
SCOPES = ["learning.sessions.manage", "learning.attendance.manage", "learning.enrollments.read"]
RESPONSE = {"records": [{"sessionId": SESSION, "lesson": "RECETTE NOUR Coran",
                         "sessionDate": "2026-12-18", "status": "scheduled"}],
            "after": None, "attendanceLearners": [{"enrollmentId": LEARNER, "status": "active"}]}
MOCK = """
const a2={uid:"mock-agent-02",emailVerified:true,getIdToken:async()=>"synthetic-token"};
const a1={uid:"mock-agent-01",emailVerified:true,getIdToken:async()=>"synthetic-token"};
let listener;
const auth={currentUser:a2,onAuthStateChanged(fn){listener=fn;void fn(this.currentUser);}};
window.WATFirebase={
  environment:"staging",projectId:"wat-connect-staging",auth,
  webAppCheck:{getToken:async()=>({token:"synthetic-app-check"})},
  db:{collection(){return {doc(uid){return {get:async()=>({
    data:()=>({active:true,scopes:uid===a2.uid?SCOPES:["learning.enrollments.read"]}),
    metadata:{fromCache:false,hasPendingWrites:false}
  })};}};}}
};
window.__switchAgent=n=>{auth.currentUser=n===1?a1:a2;return listener(auth.currentUser);};
""".replace("SCOPES", json.dumps(SCOPES))

def exercise(pw, profile, width, height, links=False, monthly=False):
    from urllib.parse import urlsplit
    def launch():
        ctx=pw.chromium.launch_persistent_context(profile, executable_path=shutil.which("google-chrome") or shutil.which("chromium"),
            viewport={"width":width,"height":height}, service_workers="block", is_mobile=width<500,has_touch=width<500,
            args=["--disable-background-networking","--disable-quic","--host-resolver-rules=MAP * ~NOTFOUND"])
        ctx.route("**/*",intercept)
        return ctx
    writes, unexpected, errors = [], [], []
    grouped="--grouped" in __import__("sys").argv
    followup=grouped or "--followup" in __import__("sys").argv
    cursors=[]
    missed=dict(sessionId=SESSION,sessionDate="2026-12-18",status="absent")
    other=dict(missed,sessionId="2"*64,status="excused")
    lookup=["normal"]
    available=SCOPES+(["learning.enrollments.review","learning.enrollments.decide"] if links else [])
    receipts="--receipt" in __import__("sys").argv
    if receipts: available=available+["learning.beneficiaries.create"]
    mock=MOCK.replace(json.dumps(SCOPES),json.dumps(available))
    denied = [True]
    def intercept(route):
        request = route.request
        url = urlsplit(request.url)
        if request.url.startswith("https://www.gstatic.com/firebasejs/"):
            return route.fulfill(status=200,content_type="application/javascript",body="")
        if f"{url.scheme}://{url.netloc}" != ORIGIN:
            return route.abort()
        p = url.path
        if receipts and p=="/api/learning/registrations/assisted-intake" and request.method=="POST":
            writes.append(request.post_data_json)
            if len(writes)==1:return route.abort("internetdisconnected")
            return route.fulfill(json=dict(enrollmentId=LEARNER,status="pending"))
        if receipts and p=="/api/learning/groups/"+GROUP+"/enrollments" and request.method=="GET":
            cursors.append(url.query)
            if denied[0]:return route.fulfill(status=403,json={})
            if not url.query:return route.fulfill(json=dict(enrollments=[],after="next"))
            assert url.query=="after=next"
            return route.fulfill(json=dict(enrollments=RESPONSE["attendanceLearners"],after=None))
        if monthly and p=="/api/learning/enrollments/"+LEARNER+"/attendance":
            if followup:
                return route.fulfill(json={"records":[missed,other,dict(missed,sessionId="3"*64,status="present",sessionDate="2027-01-02")],"after":"a"*64})
            if not url.query:return route.fulfill(json={"records":[missed,dict(missed,sessionId="1"*64,sessionDate="2026-11-02")],"after":"f"*64})
            cursors.append(url.query)
            if len(cursors)==1:return route.abort("internetdisconnected")
            if len(cursors)==2:return route.fulfill(json={"records":[missed,other],"after":"b"*64})
            return route.fulfill(status=403,json={"error":"permission_denied"})
        if monthly and p=="/api/learning/groups/"+GROUP+"/sessions":
            if followup:
                def lesson(s,title):return dict(s,status="scheduled",lesson="RECETTE NOUR WAT-NH-V1-L"+title)
                if not url.query:return route.fulfill(json={**RESPONSE,"records":[lesson(missed,"2"),lesson(other,"2" if grouped else "1")],"after":"c"*64})
                assert url.query=="after="+"c"*64
                if grouped:
                    return route.fulfill(json={**RESPONSE,"records":[lesson(dict(missed,sessionId="3"*64,sessionDate="2027-01-02"),"1"),lesson(dict(missed,sessionId="4"*64,sessionDate="2099-01-10"),"2")]})
                return route.fulfill(json={**RESPONSE,"records":[lesson(dict(missed,sessionId="3"*64,sessionDate="2027-01-02"),"2")]})
            return route.fulfill(json={**RESPONSE,"records":[dict(missed,status="scheduled",lesson=writes[0]["lesson"]),dict(other,status="scheduled",lesson="RECETTE NOUR Le Tawhid")]})
        if links and p=="/api/learning/registrations/waiting/decision" and request.method=="POST":
            return route.fulfill(json={"enrollmentId":"waiting","status":"active"})
        if links and p == "/api/learning/registrations/review" and request.method=="GET":
            return route.fulfill(json={"enrollmentId":"waiting","groupId":GROUP,"status":"pending"})
        if links and p == "/api/learning/groups/"+GROUP+"/enrollments" and request.method=="GET":
            return route.fulfill(json={"enrollments":RESPONSE["attendanceLearners"]+[{"enrollmentId":"waiting","status":"pending"}],"after":None})
        if p == "/api/learning/office-config.js":
            return route.fulfill(content_type="application/javascript",
                body="window.WAT_ENABLE_NOUR_OFFICE=true;window.WAT_NOUR_AVAILABLE_SCOPES="+json.dumps(available)+";")
        if p == "/firebase-init.js":
            return route.fulfill(content_type="application/javascript",body=mock)
        if p == "/api/learning/groups/"+GROUP+"/enrollments" and request.method == "GET":
            return route.fulfill(json={"enrollments":RESPONSE["attendanceLearners"],"after":"suite"})
        if p == "/api/learning/groups/"+GROUP+"/sessions" and request.method == "GET":
            if links and lookup[0]!="normal" and not denied[0] and not url.query:
                wrong={**RESPONSE["records"][0],"lesson":"RECETTE NOUR OTHER","sessionDate":"2026-12-19"}
                return route.fulfill(json={**RESPONSE,"records":[wrong],"after":None if lookup[0]=="missing" else "e"*64})
            return route.fulfill(status=403,json={"error":"permission_denied"}) if denied[0] else route.fulfill(json=RESPONSE)
        if p == "/api/learning/enrollments/"+LEARNER+"/attendance" and request.method == "GET":
            return route.fulfill(json={"records":[{"sessionId":SESSION,"sessionDate":"2026-12-18","status":"present"}],"after":None})
        if p == "/api/learning/sessions" and request.method == "POST":
            writes.append(request.post_data_json)
            return route.fulfill(json={"id":"d"*64,"replayed":True})
        if p == "/api/learning/sessions/"+SESSION+"/attendance" and request.method == "POST":
            writes.append(request.post_data_json)
            return route.fulfill(json={"id":"c"*64,"replayed":False})
        if p in ("/nour-admissions","/nour-admissions.html"):
            return route.fulfill(content_type="text/html",body=(ROOT/"nour-admissions.html").read_text())
        if p in ("/lib/wat-nour-office.mjs","/lib/wat-nour-office-queue.mjs","/lib/espace.css"):
            return route.fulfill(content_type="text/css" if p.endswith(".css") else "application/javascript",
                                 body=(ROOT/p.lstrip("/")).read_text())
        if p.endswith((".png",".ico")):
            return route.fulfill(status=404,body="")
        unexpected.append(p)
        return route.fulfill(status=404,body="")
    context=launch()
    def new_page():
        p=context.new_page()
        p.on("pageerror",lambda error:errors.append(str(error)))
        p.set_default_timeout(10000)
        p.goto(ORIGIN+"/nour-admissions")
        p.locator("#office-session-register").wait_for(state="visible")
        return p
    try:
        if receipts:
            page=new_page()
            page.set_default_timeout(4000)
            intake=page.locator("[data-action=intake]")
            for name,value in dict(displayName="RECETTE NOUR",operationId=LEARNER,groupId=GROUP,consentRef="b"*64).items():
                intake.locator("[name="+name+"]").fill(value)
            intake.locator("[data-copy=submit]").click()
            intake.locator("[data-copy=retryIntake]").wait_for()
            assert len(writes)==1 and not intake.locator("[name=groupId]").is_editable()
            intake.locator("[data-copy=retryIntake]").click()
            page.wait_for_selector("#office-status:text('Reçu enregistré')")
            assert len(writes)==2 and writes[0]==writes[1]
            assert not page.input_value("[data-action=attendance] [name=enrollmentId]")
            assert page.input_value("#office-receipt [name=enrollmentId]")==LEARNER
            assert page.input_value("#office-receipt [name=groupId]")==GROUP
            def compare(expected):
                page.click("#office-receipt button")
                page.wait_for_selector("#office-receipt p:text('"+expected+"')")
            denied[0]=False
            compare("Admis")
            assert cursors==["","after=next"]
            page.fill("#office-receipt [name=enrollmentId]","other")
            compare("Aucune correspondance")
            denied[0]=True
            compare("Accès refusé")
            page.evaluate("window.__switchAgent(1)")
            assert not page.input_value("#office-receipt [name=groupId]")
            assert not page.inner_text("#office-receipt p")
            assert len(writes)==2 and not errors and not unexpected,(errors,unexpected)
            print("PASS reprise identique, reçu distinct de la présence, pagination, absence, refus, changement de session")
            return
        if monthly:
            denied[0]=False
            page=new_page()
            page.set_default_timeout(4000)
            schedule=page.locator("[data-action=schedule]")
            schedule.locator("[name=groupId]").fill(GROUP)
            schedule.locator("[name=sessionDate]").fill("2026-12-18")
            page.select_option("#office-lesson-ref","RECETTE NOUR WAT-NH-V1-L2")
            schedule.locator("button").click()
            page.wait_for_function("!document.querySelector('#office-lesson-ref').value")
            assert writes[0]["lesson"]=="RECETTE NOUR WAT-NH-V1-L2"
            page.fill("[data-action=directory] input",GROUP)
            page.click("[data-action=directory] button")
            page.click("[data-register-action=history]")
            page.select_option("#office-period","2026-12")
            if followup:
                page.get_by_text("Retrouver les cours manqués",exact=True).click()
                summary=page.locator("#office-history-summary")
                if grouped:
                    summary.get_by_text("Séance de cette leçon déjà programmée",exact=False).wait_for()
                    assert "2099-01-10" in summary.inner_text() and "Présence ultérieure" not in summary.inner_text()
                    assert "Absences ou excuses pour cette leçon · 2" in summary.inner_text()
                    assert summary.get_by_text("Préparer une séance de reprise",exact=True).count()==1
                    assert page.locator("#office-history-items li").count()==2 and len(writes)==1 and not errors
                    print("PASS une action par leçon, dates conservées, prochaine séance du groupe et aucune écriture supplémentaire")
                    return
                later=summary.get_by_text("Présence ultérieure",exact=False)
                later.wait_for()
                assert later.count()==1 and "2027-01-02" in later.inner_text() and "Tawhid" in later.inner_text()
                assert "Suivi partiel" in summary.inner_text() and page.input_value("#office-period")=="2026-12"
                assert len(writes)==1 and not errors
                print("PASS suivi inter-mois, deuxième page de séances, correspondance stricte et historique incomplet")
                return
            nxt=page.locator("#office-history-next")
            nxt.click()
            page.get_by_text("Reprendre la page interrompue",exact=True).wait_for()
            assert "Cumul partiel" in page.inner_text("#office-history-summary")
            assert page.input_value("#office-period")=="2026-12"
            nxt.click()
            page.wait_for_function("document.querySelectorAll('#office-history-items li').length===2")
            assert cursors==["after="+"f"*64]*2
            assert page.input_value("#office-period")=="2026-12"
            assert "statut de remise est inconnu" in page.inner_text("#office-history-summary")
            page.get_by_text("Retrouver les cours manqués",exact=True).click()
            link=page.get_by_text("Ouvrir la leçon",exact=True)
            link.click()
            assert "Le Tawhid" in page.locator("dialog[open]").inner_text()
            page.get_by_text("Revenir au bilan",exact=True).click()
            assert link.count()==1 and link.evaluate("el=>el===document.activeElement")
            assert page.input_value("#office-period")=="2026-12"
            assert page.input_value("[data-action=history] input")==LEARNER
            prepare=page.get_by_text("Préparer une séance de reprise",exact=True)
            assert prepare.count()==1
            title=schedule.locator("[name=lesson]")
            title.fill("RECETTE NOUR Brouillon")
            prepare.click()
            assert title.input_value()=="RECETTE NOUR Brouillon"
            title.fill("")
            prepare.click()
            assert title.input_value()==writes[0]["lesson"]
            assert schedule.locator("[name=groupId]").input_value()==GROUP
            assert schedule.locator("[name=sessionDate]").evaluate("e=>e===document.activeElement&&!e.value")
            assert len(writes)==1 and not schedule.locator("[name=operationId]").input_value()
            nxt.click()
            page.wait_for_function("!document.querySelector('#office-history-summary').textContent")
            assert nxt.is_hidden() and not page.inner_text("#office-history-items")
            assert not errors,errors
            print("PASS séance liée, cumul partiel, reprise sans doublon, retour au mois et purge sur refus")
            return
        if links:
            denied[0]=False
            page=new_page()
            group=page.locator("[data-action=directory] input")
            group.fill(GROUP)
            page.locator("[data-action=directory] button").click()
            page.locator("[data-register-action=review]").click()
            page.locator("#office-dossier dd").first.wait_for()
            assert "waiting" in page.inner_text("#office-dossier")
            page.locator("[data-register-action=history]").click()
            page.wait_for_function("document.querySelector('#office-history-summary').textContent.includes('100%')")
            lookup[0]="second"
            draft=page.locator("[data-action=attendance] input[name=sessionId]")
            draft.fill("b"*64)
            assert LEARNER not in page.inner_text("#office-directory-items")
            for lang in ("ar","en","fr"):
                page.locator("[data-lang="+lang+"]").click()
                assert page.locator("html").get_attribute("dir")==("rtl" if lang=="ar" else "ltr")
                link=page.locator("[data-register-action=history]")
                assert LEARNER[-8:] in link.get_attribute("aria-label")
                link.press("Enter")
                page.wait_for_function("document.activeElement.id==='office-history-summary'")
                view=page.locator("#office-history-items button")
                view.press("Enter")
                result=page.locator("#office-history-items [role=status]")
                result.filter(has_text="RECETTE NOUR Coran").wait_for()
                assert "OTHER" not in result.inner_text() and draft.input_value()=="b"*64
                assert result.evaluate("el=>el===document.activeElement")
                page.locator("#office-history-summary button").first.press("Enter")
                page.locator("#office-history-summary [role=status]").filter(has_text="Coran").wait_for()
                assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+2")
                page.locator("#office-history-summary button").last.press("Enter")
                assert link.evaluate("el=>el===document.activeElement")
            lookup[0]="missing"
            view.press("Enter")
            result.filter(has_text="introuvable").wait_for()
            denied[0]=True
            view.press("Enter")
            page.locator("#office-status").filter(has_text="refusé").wait_for()
            assert not page.inner_text("#office-history-items") and not page.inner_text("#office-history-summary")
            denied[0]=False
            lookup[0]="normal"
            page.locator("[data-register-action=sessionRegister]").click()
            page.locator("#office-session-items li").first.wait_for()
            assert page.locator("#office-directory-items li").last.locator("[data-register-action=history]").count()==0
            page.locator("[data-action=decision] [value=admit]").click()
            page.locator("[data-action=decision]").wait_for(state="hidden")
            assert not page.locator("[data-register-action=review]").count()
            page.locator("#office-directory-count button").click()
            page.locator("[data-register-action=history]").wait_for()
            page.locator("[data-register-action=history]").click()
            held=[]
            page.route("**/sessions",lambda route:held.append(route))
            with page.expect_request("**/sessions"):
                page.locator("#office-history-items button").click()
            group.fill("other")
            with page.expect_response("**/sessions"):
                held[0].fulfill(json=RESPONSE)
            for selector in ("#office-dossier","#office-history-items","#office-session-items"):
                assert not page.inner_text(selector)
            page.evaluate("__switchAgent(1)")
            group.fill(GROUP)
            page.locator("[data-action=directory] button").click()
            page.locator("#office-directory-items li").first.wait_for()
            assert not page.locator("[data-register-action]").count()
            assert not writes and not errors and not unexpected,(errors,unexpected)
            print("PASS registre vers admission, historique et séances, changement de groupe et accès restreint")
            return
        page=new_page()
        page.locator("#office-select-group").click()
        page.wait_for_function("document.querySelector('#office-status').textContent.includes('Accès')")
        assert page.locator("[data-action=sessionRegister] input[name=groupId]").input_value()==""
        assert not writes
        denied[0]=False
        page.locator("#office-select-group").click()
        page.wait_for_function("document.querySelector('#office-status').textContent.includes('Groupe sélectionné')")
        assert page.locator("[data-action=sessionRegister] input[name=groupId]").input_value()==GROUP
        assert page.locator("[data-action=schedule] input[name=groupId]").input_value()==GROUP
        assert page.locator("[data-action=directory] input[name=groupId]").input_value()==GROUP
        assert not writes
        page.locator("#office-day").fill("2026-12-17")
        assert page.locator("#office-session-items li").count()==0
        page.locator("#office-day").fill("2026-12-18")
        assert page.locator("#office-session-items li").count()==1
        assert not writes
        page.get_by_role("button",name="Choisir cette séance",exact=True).click()
        page.get_by_role("button",name="Choisir ce dossier",exact=True).click()
        sess=page.locator("[data-action=attendance] input[name=sessionId]")
        learner=page.locator("[data-action=attendance] input[name=enrollmentId]")
        assert sess.input_value()==SESSION and learner.input_value()==LEARNER
        page.get_by_role("button",name="Consulter ses présences",exact=True).click()
        page.locator("#office-history-summary").filter(has_text="100%").wait_for()
        assert sess.input_value()==SESSION and learner.input_value()==LEARNER and not writes
        assert page.locator("[data-action=history] input[name=enrollmentId]").input_value()==LEARNER
        for lang,direction,title in [("en","ltr","Class session register"),("ar","rtl","سجل الحصص"),("fr","ltr","Registre des séances")]:
            page.locator("[data-lang="+lang+"]").click()
            assert page.locator("html").get_attribute("lang")==lang
            assert page.locator("html").get_attribute("dir")==direction
            assert page.locator("#office-session-register h2").text_content()==title
            assert sess.input_value()==SESSION and learner.input_value()==LEARNER
            assert page.evaluate("document.documentElement.scrollWidth<=window.innerWidth+2"), f"overflow {width} {lang}"
        register_group=page.locator("[data-action=sessionRegister] input[name=groupId]")
        await_history=page.locator("#office-history-summary")
        page.locator("[data-action=directory] button").click()
        page.locator("#office-directory-export").wait_for()
        assert LEARNER[-8:] in page.locator("#office-directory-items").inner_text()
        register_group.fill("GROUPE-B-TEST")
        assert not page.locator("#office-directory-items").inner_text()
        assert page.locator("#office-directory-export").is_hidden()
        assert page.locator("#office-directory-next").is_hidden()
        assert sess.input_value()==learner.input_value()==""
        assert page.locator("[data-action=history] input[name=enrollmentId]").input_value()==""
        assert not await_history.inner_text() and not writes
        page.locator("#office-select-group").click()
        page.get_by_role("button",name="Choisir cette séance",exact=True).click()
        page.get_by_role("button",name="Choisir ce dossier",exact=True).click()
        assert sess.input_value()==SESSION and learner.input_value()==LEARNER
        page.locator("[data-action=attendance] select[name=status]").select_option("excused")
        context.set_offline(True)
        page.locator("[data-action=attendance] button").click()
        page.locator("#office-retry").wait_for(state="visible")
        assert not writes and not register_group.is_editable()
        assert not page.locator("[data-action=directory] input").is_editable()
        page.locator("#office-queue-tools summary").click()
        page.locator("#office-queue-phrase").fill("Synthetic test passphrase 123")
        page.locator("#office-queue-save").click()
        page.wait_for_function("document.querySelector('#office-status').textContent.includes('chiffrée conservée')")
        operation=page.locator("[data-action=attendance] input[name=operationId]").input_value()
        assert len(operation)==36
        context.close()
        context=launch()
        page=new_page()
        page.evaluate("async()=>{await window.__switchAgent(1)}")
        assert page.locator("#office-retry").is_hidden() and not writes
        assert LEARNER not in page.locator("body").inner_text()
        page.evaluate("async()=>{await window.__switchAgent(2)}")
        page.locator("#office-session-register").wait_for(state="visible")
        page.locator("#office-queue-tools summary").click()
        page.locator("#office-queue-phrase").fill("Wrong synthetic passphrase 123")
        page.locator("#office-queue-open").click()
        page.wait_for_function("document.querySelector('#office-status').textContent.includes('Impossible de conserver')")
        assert page.locator("#office-retry").is_hidden() and not writes
        # Un nouveau brouillon du même agent ne doit pas être écrasé par un reçu ancien.
        page.locator("[data-action=sessionRegister] input[name=groupId]").fill("GROUPE-B-TEST")
        draft=page.locator("[data-action=attendance]")
        draft.locator("input[name=sessionId]").fill("b"*64)
        draft.locator("input[name=enrollmentId]").fill("DOSSIER-B")
        draft.locator("select[name=status]").select_option("absent")
        page.locator("[data-action=history] input[name=enrollmentId]").fill("DOSSIER-B")
        page.locator("#office-queue-phrase").fill("Synthetic test passphrase 123")
        page.locator("#office-queue-open").click()
        page.locator("#office-retry").wait_for(state="visible")
        assert draft.evaluate("el=>el.inert")
        assert "brouillon" in page.locator("#office-status").inner_text()
        page.locator("#office-retry").click()
        page.wait_for_function("document.querySelector('#office-status').textContent.includes('Présence enregistrée')")
        assert writes==[{"operationId":operation,"enrollmentId":LEARNER,"status":"excused"}]
        assert not draft.evaluate("el=>el.inert")
        assert draft.locator("input[name=sessionId]").input_value()=="b"*64, "Séance B perdue"
        assert draft.locator("input[name=enrollmentId]").input_value()=="DOSSIER-B"
        assert draft.locator("select[name=status]").input_value()=="absent"
        assert page.locator("[data-action=history] input[name=enrollmentId]").input_value()=="DOSSIER-B"
        page.evaluate("async()=>{await window.__switchAgent(1)}")
        page.locator("#office-session-register").wait_for(state="hidden")
        assert page.locator("#office-attendance").is_hidden()
        assert page.locator("#office-select-group").is_hidden()
        assert page.locator("[data-action=attendance] input[name=sessionId]").input_value()==""
        assert page.locator("[data-action=attendance] input[name=enrollmentId]").input_value()==""
        assert page.locator("#office-session-items li").count()==0
        page.evaluate("async()=>{await window.__switchAgent(2)}")
        page.locator("#office-session-register").wait_for(state="visible")
        if page.locator("#office-queue-tools").get_attribute("open") is None:
            page.locator("#office-queue-tools summary").click()
        page.locator("#office-queue-phrase").fill("Synthetic test passphrase 123")
        page.locator("#office-queue-open").click()
        page.wait_for_function("document.querySelector('#office-status').textContent.includes('Aucune saisie')")
        # Même isolation pour une séance récupérée et une nouvelle planification.
        schedule=page.locator("[data-action=schedule]")
        schedule.locator("[name=groupId]").fill(GROUP)
        schedule.locator("[name=lesson]").fill("RECETTE NOUR A")
        schedule.locator("[name=sessionDate]").fill("2026-12-27")
        context.set_offline(True)
        schedule.locator("button").click()
        page.locator("#office-retry").wait_for(state="visible")
        op=schedule.locator("[name=operationId]").input_value()
        assert len(op)==36 and schedule.evaluate("el=>el.inert")
        page.locator("#office-queue-phrase").fill("Synthetic test passphrase 123")
        page.locator("#office-queue-save").click()
        page.wait_for_function("document.querySelector('#office-status').textContent.includes('chiffrée conservée')")
        context.close()
        context=launch()
        page=new_page()
        schedule=page.locator("[data-action=schedule]")
        schedule.locator("[name=groupId]").fill("GROUPE-B-TEST")
        schedule.locator("[name=lesson]").fill("RECETTE NOUR B")
        schedule.locator("[name=sessionDate]").fill("2026-12-28")
        page.locator("#office-queue-tools summary").click()
        page.locator("#office-queue-phrase").fill("Synthetic test passphrase 123")
        page.locator("#office-queue-open").click()
        page.locator("#office-retry").click()
        page.wait_for_function("document.querySelector('#office-status').textContent.includes('Séance enregistrée')")
        assert len(writes)==2 and writes[1]==dict(operationId=op,groupId=GROUP,lesson="RECETTE NOUR A",sessionDate="2026-12-27")
        assert schedule.locator("[name=groupId]").input_value()=="GROUPE-B-TEST"
        assert schedule.locator("[name=lesson]").input_value()=="RECETTE NOUR B"
        assert schedule.locator("[name=sessionDate]").input_value()=="2026-12-28"
        assert not schedule.evaluate("el=>el.inert")
        assert not page.locator("[data-action=attendance] [name=sessionId]").input_value()
        assert not unexpected, unexpected
        assert not errors, errors
        print(f"PASS {width}x{height} - FR/EN/AR, sélection, reprise chiffrée, changement de compte et nettoyage",flush=True)
    finally:
        context.close()

def campaign_ui(pw,width,height):
    # Route intégralement interceptée, aucun accès au Worker ou à Firebase.
    with pw.chromium.launch(executable_path=shutil.which("google-chrome") or shutil.which("chromium"),
        args=["--disable-background-networking","--host-resolver-rules=MAP * ~NOTFOUND"]) as browser:
        ctx=browser.new_context(viewport={"width":width,"height":height},service_workers="block",
            is_mobile=width<500,has_touch=width<500)
        attempts,errors=[],[]
        access_calls=[]
        def intercept(route):
            req=route.request
            if req.url==ORIGIN+"/projets":
                return route.fulfill(content_type="text/html",body='<meta name="viewport" content="width=device-width"><div id="suivi"></div>')
            if req.url!=ORIGIN+"/api/field/campaign":return route.abort()
            data=req.post_data_json
            assert req.method=="POST" and data["projectId"]=="project-1" and "actorUid" not in data
            assert req.headers["authorization"]=="Bearer synthetic-token"
            assert req.headers["x-firebase-appcheck"]=="synthetic-app-check"
            if data["action"]=="access":
                access_calls.append(data)
                if len(access_calls)%2:return route.fulfill(status=503,json={"ok":False})
                return route.fulfill(json={"ok":True,"actions":["report","distribute","receive","returnUnits"]})
            if data["action"]=="receive":
                assert data["expectedRevision"]==1
                return route.fulfill(json={"ok":True,"lotId":"LOT-TEST","units":12,"replayed":data["purchaseId"]=="ACHAT-T"})
            attempts.append(data)
            if len(attempts)%3==1:return route.fulfill(status=503,json={"ok":False})
            if len(attempts)%3==2:return route.fulfill(json={"ok":True,"receiptReference":"incomplet"})
            return route.fulfill(json={"ok":True,"remaining":7,"receiptReference":"a"*64,"revision":2,"units":3,"replayed":True})
        ctx.route("**/*",intercept)
        page=ctx.new_page()
        page.on("pageerror",lambda err:errors.append(str(err)))
        page.set_default_timeout(6000)
        page.goto(ORIGIN+"/projets")
        page.add_script_tag(content=MOCK)
        page.add_script_tag(content=(ROOT/"lib/wat-pilotage.js").read_text())
        for lang in ["fr","en","ar"]:
            page.evaluate("""lang=>{
              document.documentElement.lang=lang;
              document.documentElement.dir=lang==="ar"?"rtl":"ltr";
              const grant={exists:true,metadata:{},data:()=>({active:true,scopes:["projects.read"]})};
              const ref={doc:()=>ref,collection:()=>ref,onSnapshot:()=>()=>{},limit:()=>({get:async()=>({metadata:{},size:0,docs:[]})}),get:async()=>grant};
              WATFirebase.db=ref;
              WATPilotage.project({id:"project-1",code:"P",name:"TEST"},WATFirebase.auth.currentUser,["projects.read"]);
            }""",lang)
            page.locator("summary").click()
            page.wait_for_function("document.querySelector('details p').textContent.length>0")
            assert page.locator("details form").count()==0
            page.locator("summary").click()
            page.wait_for_timeout(100)
            page.locator("summary").click()
            page.locator("select").select_option("receive")
            assert page.locator("option").count()==4
            for purchase in ["ACHAT-1","ACHAT-T"]:
                page.locator('input[name="purchaseId"]').fill(purchase)
                page.locator('input[name="expectedRevision"]').fill("1")
                page.locator("details form button").click()
                page.wait_for_function("p=>document.querySelector('details p').textContent.includes(p)",arg=purchase)
                response=page.locator("details p").inner_text()
                assert "LOT-TEST" in response and "12" in response
                marker={"fr":"Aucun ajout","en":"No stock added","ar":"لم تُضف"}[lang]
                assert (marker in response)==(purchase=="ACHAT-T"),response
            page.locator("details form + div button").click()
            assert page.locator("[name=lotId]").input_value()=="LOT-TEST"
            page.locator("select").select_option("distribute")
            for name,value in dict(lotId="lot",trackingRef="req",units="3",expectedRevision="1",expectedRequestRevision="1").items():
                page.locator(f"input[name={name}]").fill(value)
            page.locator("details form button").click()
            page.wait_for_function("document.querySelector('details p').textContent.length>0")
            page.locator("details form button").click()
            page.wait_for_function("!document.querySelector('details button').disabled")
            assert page.locator("details select").is_disabled()
            page.locator("details form button").click()
            page.wait_for_function("document.querySelector('details p').textContent.includes('a'.repeat(64))")
            page.locator("details form + div button").last.click()
            assert page.locator("[name=distributionReference]").input_value()=="a"*64
            assert page.locator("[name=expectedRevision]").input_value()=="2"
            assert page.locator("[name=units]").get_attribute("max")=="3"
            assert not page.locator("[name=proofRef]").input_value()
            assert attempts[-3]==attempts[-2]
            assert attempts[-2]==attempts[-1] and len(attempts[-1]["operationId"])==36
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+2")
            page.evaluate("WATPilotage.clear()")
            assert page.locator("details").count()==0
        assert not errors,errors
        assert len(attempts)==9
        print(f"PASS {width}x{height} - campagnes FR/EN/AR, droits affichés, rejeu et nettoyage",flush=True)
        ctx.close()

def nh29(pw,width,height):
    with pw.chromium.launch(executable_path=shutil.which("google-chrome") or shutil.which("chromium"),
            args=["--disable-background-networking","--host-resolver-rules=MAP * ~NOTFOUND"]) as browser:
        ctx=browser.new_context(service_workers="block",viewport={"width":width,"height":height},
            is_mobile=width<500,has_touch=width<500)
        posts,errors=[],[]
        def intercept(route):
            if route.request.method!="GET":posts.append(route.request.method)
            if route.request.url.split("#")[0]==ORIGIN+"/nour-al-hidaya":
                return route.fulfill(content_type="text/html; charset=utf-8",body=(ROOT/"nour-al-hidaya.html").read_text())
            return route.abort()
        ctx.route("**/*",intercept)
        page=ctx.new_page()
        page.set_default_timeout(6000)
        page.on("pageerror",lambda err:errors.append(str(err)))
        page.add_init_script("window.WATFirebase={ready:true,auth:{currentUser:null,onAuthStateChanged:fn=>{window.fixtureAuth=fn}}}")
        page.goto(ORIGIN+"/nour-al-hidaya#nowelcome")
        page.locator('[data-a="signupo"]').click()
        entries={"sn":"Fictif آمنة","se":"signup@example.invalid","spw":"Fixture-nh29!","liemail":"login@example.invalid","lipass":"Second-nh29!"}
        for field,value in entries.items():page.locator("#"+field).fill(value)
        for field in ["sc","sx","sa","sv","sq","sm"]:
            select=page.locator("#"+field)
            entries[field]=select.select_option(index=select.locator("option").count()-1)[0]
        page.locator("#sn").focus()
        page.locator("#sn").evaluate("el=>el.setSelectionRange(1,4)")
        page.evaluate("""() => {
          window.fixtureAuth(null);
          window.dispatchEvent(new Event("offline"));
          window.dispatchEvent(new Event("online"));
        }""")
        for field,value in entries.items():assert page.locator("#"+field).input_value()==value,field
        def focus_ok():
            assert page.evaluate("document.activeElement===document.querySelector('#sn') && document.activeElement.selectionStart===1 && document.activeElement.selectionEnd===4")
        focus_ok()
        for lang in ["en","ar","fr","ar","en","fr"]:
            button=page.locator('[data-a="lang"][data-v="'+lang+'"]')
            button.tap() if width<500 else button.click()
            focus_ok()
            assert page.locator("html").get_attribute("lang")==lang
            assert page.locator("html").get_attribute("dir")==("rtl" if lang=="ar" else "ltr")
            for field,value in entries.items():assert page.locator("#"+field).input_value()==value,(lang,field)
            assert not page.evaluate("JSON.stringify([localStorage,sessionStorage]).includes('nh29!')")
        page.locator('[data-a="signupx"]').click()
        page.locator('[data-a="signupo"]').click()
        assert page.locator("#spw").input_value()=="" and page.locator("#sn").input_value()==""
        page.locator("#sn").fill("ne pas réafficher")
        page.evaluate("window.fixtureAuth(null)")
        assert page.locator("#sn").input_value()==""
        assert not posts and not errors,errors
        print(f"PASS NH-29 {width}x{height} 11 champs, six changements, annulation, aucun envoi",flush=True)
        ctx.close()

if __name__=="__main__":
    with sync_playwright() as pw:
        if "--receipt" in __import__("sys").argv or "--monthly" in __import__("sys").argv:
            with tempfile.TemporaryDirectory() as profile:
                exercise(pw,profile,360,800,links=True,monthly=True)
            raise SystemExit(0)
        with tempfile.TemporaryDirectory() as profile:
            exercise(pw,profile,360,800,links=True)
        for viewport in [(360,800),(1366,768)]:
            with tempfile.TemporaryDirectory() as profile:
                exercise(pw,profile,*viewport)
            campaign_ui(pw,*viewport)
            nh29(pw,*viewport)
