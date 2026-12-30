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
        if "--citations" in __import__("sys").argv or "--partners" in __import__("sys").argv:
            if request.method!="GET" or request.post_data or request.url!=origin+"/api/institutional/workspace":raise ValueError()
            return route.fulfill(json={"areas":["decisions"],"decisions":[
                dict(reference="ESSAI-1",minutes="signed",minutesRevision=3,decisionRevision=4,adoption="verified",authorization="expired",execution="recorded",dueOn=due_on),
                dict(reference="NON-CITEE",minutes="signed",minutesRevision=1,adoption="verified",authorization="recorded",execution="pending")]})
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
        p.locator("#decisionRows a").first.wait_for()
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
    if "--partners" in __import__("sys").argv:
        p=visit(1366)
        p.evaluate("""()=>{
          window.reads=[];const old=WATFirebase.db.collection;
          WATFirebase.db.collection=key=>({doc:id=>({get:async options=>{
            if(options?.source!=="server")throw Error();
            if(key==="staffAccess"){
              const data=(await old(key).doc(id).get()).data();
              return {metadata:{fromCache:false,hasPendingWrites:false},data:()=>({...data,scopes:window.revoked?[]:[...data.scopes,"projects.read"]})};
            }
            if(key!=="projects")throw Error();
            reads.push(id);
            return {id,exists:true,metadata:{fromCache:id==="B",hasPendingWrites:false},data:()=>({name:id==="A"?"Projet autorisé":"HORS PERIMETRE"})};
          }})});
        }""")
        p.locator("#closeDraft").click()
        p.locator("#writing .wat24-more summary").click()
        p.get_by_role("button",name="Convention de partenariat",exact=True).click()
        p.fill('#writing [name=external]',"Association fictive")
        p.fill('#writing [name=name]',"Convention fictive")
        p.fill('#writing [name=ref]',"CONV-98")
        p.fill('#writing textarea',"[PROJET:A] [PROJET:A] [PROJET:B] [DEC:ESSAI-1]")
        run(p,"Enregistrer sur cet appareil","enregistré sur cet appareil")
        before=p.evaluate("Object.entries(localStorage).filter(([k])=>k.includes('wat-draft'))")
        p.fill('#writing input[type=search]',"CONV-98")
        p.fill("#writing input[type=password]","phrase de test uniquement")
        p.get_by_text("Rechercher avec la phrase de reprise",exact=True).click()
        p.get_by_text("Consulter la copie 1",exact=True).click()
        check=p.get_by_text("Vérifier les projets cités",exact=True)
        check.click()
        link=p.get_by_text("A · Projet autorisé",exact=True)
        assert link.get_attribute("href")=="projets.html#fiche=A"
        assert "HORS PERIMETRE" not in p.inner_text("#writing")
        p.get_by_text("Consulter les décisions citées",exact=True).click()
        p.locator("#writing").get_by_text("Autorisation expirée",exact=False).wait_for()
        p.evaluate("window.revoked=true")
        check.click()
        link.wait_for(state="detached")
        assert p.evaluate("reads")==["A","B"]
        assert before==p.evaluate("Object.entries(localStorage).filter(([k])=>k.includes('wat-draft'))")
        assert not errors and store["revision"]==0,errors
        print("PASS convention chiffrée, référence unique, refus cache, décision expirée, retrait du droit projet")
        b.close()
        raise SystemExit(0)
    if "--convention" in __import__("sys").argv:
        p=visit(1366)
        p.locator("#closeDraft").click()
        p.locator("#writing .wat24-more summary").click()
        p.get_by_role("button",name="Convention de partenariat",exact=True).click()
        p.select_option("#writing .wat24-template","convention")
        p.click('#writing [data-wat24="insert"]')
        assert "pièces budgétaires" in p.input_value('#writing textarea')
        p.fill('#writing [name=external]',"Association fictive")
        p.fill('#writing [name=name]',"Projet fictif")
        run(p,"Enregistrer sur cet appareil","enregistré sur cet appareil")
        p.fill('#writing textarea',"")
        p.on("dialog",lambda d:d.accept())
        run(p,"Reprendre le brouillon","Brouillon")
        p.wait_for_function("document.querySelector('#writing textarea').value.length>0")
        assert "mandat de leurs représentants" in p.input_value('#writing textarea')
        assert not errors and store["revision"]==0,errors
        print("PASS convention, modèle et reprise chiffrée")
        b.close()
        raise SystemExit(0)
    if "--citations" in __import__("sys").argv:
        p=visit(360)
        p.locator("#closeDraft").click()
        p.locator("#writing .wat24-more summary").click()
        p.click('[data-action="s18:new:pv"]')
        p.fill('#writing [name=external]',"Bureau fictif")
        p.fill('#writing [name=name]',"Réunion")
        p.fill('#writing [name=ref]',"PV-91")
        p.fill('#writing textarea',"[DEC:ESSAI-1] [DEC:ESSAI-1] [DEC:ESSAI-12]")
        run(p,"Enregistrer sur cet appareil","enregistré sur cet appareil")
        before=p.evaluate("Object.entries(localStorage).filter(([k])=>k.includes('wat-draft'))")
        p.fill('#writing input[type=search]',"PV-91")
        p.fill("#writing input[type=password]","phrase de test uniquement")
        p.get_by_text("Rechercher avec la phrase de reprise",exact=True).click()
        p.get_by_text("Consulter la copie 1",exact=True).click()
        button=p.get_by_text("Consulter les décisions citées",exact=True)
        button.click()
        reader=p.locator("#writing")
        reader.get_by_text("PV signé du registre, révision 3",exact=False).wait_for()
        display=reader.inner_text()
        assert display.count("Autorisation expirée")==1 and "Exécution enregistrée" in display
        assert "Non confirmé dans votre périmètre" in display and "NON-CITEE" not in display
        p.evaluate("window.denied=true")
        button.click()
        reader.get_by_text("Décisions indisponibles pour cette session.",exact=True).wait_for()
        assert "Autorisation expirée" not in reader.inner_text()
        assert before==p.evaluate("Object.entries(localStorage).filter(([k])=>k.includes('wat-draft'))")
        assert not errors and store["revision"]==0,errors
        print("PASS références exactes, expiration, exécution distincte, révocation App Check, copie intacte")
        b.close()
        raise SystemExit(0)
    if "--versions" in __import__("sys").argv:
        p=visit(360)
        p.locator("#closeDraft").click()
        p.locator("#writing .wat24-more summary").click()
        p.click('[data-action="s18:new:pv"]')
        p.fill('#writing [name=external]',"Partenaire fictif")
        p.fill('#writing [name=name]',"Convention fictive")
        p.fill('#writing [name=ref]',"PV-90")
        p.fill('#writing textarea',"PV fictif")
        p.locator("#writing .draft-local-tools summary").click()
        def bind(label,parts,expected):
            with p.expect_file_chooser() as event:
                p.get_by_text(label,exact=True).click()
            event.value.set_files([{"name":str(i)+".pdf","mimeType":"application/pdf","buffer":data} for i,data in enumerate(parts)])
            p.get_by_text(expected,exact=False).wait_for()
        create="Associer ou vérifier un dossier de pièces"
        verify="Vérifier cette version et ses pièces"
        bind(create,[b"A",b"A"],"Même pièce")
        bind(create,[b"A",b"B"],"Version liée")
        ref=p.input_value('#writing [name=ref]')
        assert ref.startswith("PV-90 · WAT-V1-2:")
        p.fill('#writing textarea',"Changement")
        bind(create,[b"B",b"A"],"Dossier différent")
        p.fill('#writing textarea',"PV fictif")
        run(p,"Enregistrer sur cet appareil","enregistré sur cet appareil")
        before=p.evaluate("Object.entries(localStorage).filter(([k])=>k.includes('wat-draft'))")
        p.fill('#writing input[type=search]',"PV-90")
        p.fill("#writing input[type=password]","phrase de test uniquement")
        p.get_by_text("Rechercher avec la phrase de reprise",exact=True).click()
        p.get_by_text("Consulter la copie 1",exact=True).click()
        bind(verify,[b"A"],"Dossier différent")
        assert p.get_by_text("Préparer la version suivante").count()==0
        bind(verify,[b"B",b"A"],"Version et pièces concordantes")
        p.get_by_text("Préparer la version suivante").click()
        p.wait_for_function("document.querySelector('#writing [data-draft-shelf]').value==='1'")
        assert p.input_value('#writing [name=ref]')=="PV-90 · WAT-V2"
        p.fill('#writing textarea',"PV rectifié")
        bind(create,[b"A",b"C"],"Version liée")
        assert p.input_value('#writing [name=ref]').startswith("PV-90 · WAT-V2-2:")
        run(p,"Enregistrer sur cet appareil","enregistré sur cet appareil")
        after=p.evaluate("Object.entries(localStorage).filter(([k])=>k.includes('wat-draft'))")
        assert len(after)==2 and before[0] in after and "PV-90" not in str(after)
        assert not errors and store["revision"]==0,errors
        print("PASS PV et convention, doublon, texte changé, ordre, pièce absente, version chiffrée indépendante")
        b.close()
        raise SystemExit(0)
    original="--original" in __import__("sys").argv
    if original or "--reponse" in __import__("sys").argv:
        p=visit(360)
        p.fill('#writing [name=external]',"Service fictif")
        p.fill('#writing [name=name]',"Demande de matériel")
        p.fill('#writing [name=ref]',"RECETTE-79")
        p.select_option('#writing [name=direction]',"in")
        p.fill('#writing textarea',"Texte privé à ne pas recopier")
        def compare(label,data,expected):
            with p.expect_file_chooser() as choice:
                p.get_by_text(label,exact=True).click()
            choice.value.set_files({"name":"dossier-fictif.pdf","mimeType":"application/pdf","buffer":data})
            p.get_by_text(expected,exact=False).wait_for()
        if original:
            p.locator("#writing .draft-local-tools summary").click()
            compare("Associer ou vérifier l’original",b"piece","Empreinte ajoutée")
            import hashlib
            encoded="RECETTE-79 · SHA256:"+hashlib.sha256(b"piece").hexdigest()
            assert p.input_value('#writing [name=ref]')==encoded
        run(p,"Enregistrer sur cet appareil","enregistré sur cet appareil")
        before=p.evaluate("Object.entries(localStorage).filter(([k])=>k.includes('wat-draft'))")
        assert len(before)==1
        p.fill('#writing input[type=search]',"RECETTE-79")
        p.fill("#writing input[type=password]","phrase de test uniquement")
        p.get_by_text("Rechercher avec la phrase de reprise",exact=True).click()
        p.get_by_text("Consulter la copie 1",exact=True).click()
        if original:
            compare("Vérifier l’original de la copie",b"autre","Original différent")
            compare("Vérifier l’original de la copie",b"piece","Empreinte conforme")
            assert encoded not in str(before)
        p.get_by_text("Préparer une réponse",exact=True).click()
        p.wait_for_function("document.querySelector('#writing [name=direction]').value==='out'")
        assert p.input_value('#writing [name=external]')=="Service fictif"
        assert p.input_value('#writing [name=ref]')==""
        assert p.input_value('#writing [data-draft-shelf]')=="1"
        reply=p.input_value('#writing textarea')
        assert "RECETTE-79" in reply and "privé" not in reply and "SHA256" not in reply
        p.fill('#writing textarea',reply+"Réponse de test")
        run(p,"Enregistrer sur cet appareil","enregistré sur cet appareil")
        after=p.evaluate("Object.entries(localStorage).filter(([k])=>k.includes('wat-draft'))")
        assert len(after)==2 and before[0] in after and "RECETTE-79" not in str(after)
        assert store["revision"]==0 and not errors, errors
        print("PASS courrier entrant vers réponse chiffrée séparée, original intact et aucun envoi")
        b.close()
        raise SystemExit(0)
    if "--comparaison" in __import__("sys").argv:
        a=visit(1366)
        a.fill("#writing textarea","TEST-PRIVE document initial")
        run(a,"Enregistrer le brouillon en GED","GED · 1")
        mobile=visit(360)
        run(mobile,"Reprendre depuis la GED","Brouillon")
        mobile.fill("#writing textarea","TEST-PRIVE mobile")
        a.fill('#writing input[name="name"]',"Nouvel objet")
        run(a,"Enregistrer le brouillon en GED","GED · 2")
        run(mobile,"Comparer avec la GED","Comparaison disponible")
        assert mobile.locator("[data-draft-field]").count()==2
        mobile.locator('[data-draft-field="name"]').check()
        mobile.once("dialog",lambda d:d.accept())
        mobile.get_by_text("Préparer la version retenue",exact=True).click()
        mobile.get_by_text("Sélection appliquée. GED inchangée.",exact=True).wait_for()
        assert mobile.locator('#writing input[name="name"]').input_value()=="Nouvel objet"
        assert mobile.locator("#writing textarea").input_value()=="TEST-PRIVE mobile"
        assert store["revision"]==2
        run(mobile,"Enregistrer le brouillon en GED","GED · 3")
        run(a,"Comparer avec la GED","Comparaison disponible")
        a.fill("#writing textarea","TEST-PRIVE modifié")
        assert a.locator("[data-draft-reader]").is_hidden()
        run(a,"Enregistrer le brouillon en GED","autre version")
        assert store["revision"]==3 and not errors, errors
        print("PASS comparaison GED, sélection, effacement et concurrence")
        b.close()
        raise SystemExit(0)
    a=visit(1366)
    a.fill("#writing textarea","TEST-PRIVE")
    a.evaluate("window.denied=true")
    run(a,"Enregistrer le brouillon en GED","Opération impossible")
    assert store["revision"]==0
    a.evaluate("window.denied=false")
    run(a,"Enregistrer le brouillon en GED","GED · 1")
    mobile=visit(360)
    run(mobile,"Reprendre depuis la GED","Brouillon")
    assert mobile.locator("#writing textarea").input_value()=="TEST-PRIVE"
    mobile.fill("#writing textarea","TEST-PRIVE-2")
    run(mobile,"Enregistrer le brouillon en GED","GED · 2")
    run(a,"Enregistrer le brouillon en GED","autre version")
    assert store["revision"]==2 and not errors, errors
    print("GED : refus App Check, reprise mobile, écriture, conflit, décision et alerte vérifiés")
    b.close()
