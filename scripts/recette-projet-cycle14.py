"""Contrôles ciblés du suivi projet, collections fictives et aucune sortie réseau."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import shutil
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which("chromium") or shutil.which("google-chrome"))
    page=browser.new_page(viewport=dict(width=360,height=740),service_workers="block")
    out=[]
    page.route("**/*",lambda route:(out.append(route.request.url),route.abort()))
    page.set_content('<html lang="fr"><section id="suivi"></section></html>')
    page.add_script_tag(path=str(Path(__file__).parents[1]/"lib/wat-pilotage.js"))
    page.evaluate("""() => {
      const actor={uid:"fake"};
      const data={
        financeTransactions:[
          {amount:150,type:"recette",status:"validee",paymentMethod:"nature"},
          ...[["2026",300,"validee"],["2026",500,"soumise"],["2025",450,"validee"]].map(([year,amount,status])=>
            ({amount,status,type:"depense",date:year+"-01-01",category:"transport"}))],
        financeBudgets:[{name:"Budget A",category:"fonctionnement",year:2026,status:"actif",amount:800}],
        volunteers:[{status:"propose"},{status:"confirme"}],
        activities:[{activityDate:"2001-01-01",status:"planifiee"}]
      };
      window.show=(name,scopes)=>{
        window.reads=[];
        const grant={exists:true,metadata:{},data:()=>({active:true,scopes})};
        function collection(k){
          const ref={doc:()=>ref,collection,onSnapshot:()=>()=>{},get:async()=>grant,
            where:(key,op,id)=>{if(key!=="projectId"||op!=="=="||id!=="P")throw Error("projet");return ref},
            limit:()=>({get:async()=>{reads.push(k);return {size:1,metadata:{},docs:(data[k]||[]).map(row=>({data:()=>row}))}}})};
          return ref;
        }
        window.WATFirebase={auth:{currentUser:actor},db:{collection}};
        WATPilotage.project({id:"P",name,code:"TEST"},actor,scopes);
      }
    }""")
    page.set_default_timeout(3500)
    for name in ["Ramadan","Tabaski"]:
        page.evaluate("(n)=>show(n,['projects.read','volunteers.read','activities.read','finance.read'])",name)
        page.locator("[data-preparation] summary").click()
        report=page.inner_text("#suivi")
        for item in ["800 / 300 / 500","valorisées (FCFA) · 150","dépassée · 1","proposés / retirés · 1 / 0"]:
            assert item in report,report
        inputs=page.locator("[data-preparation] input")
        for i,n in enumerate([12,5,1,5,2]): inputs.nth(i).fill(str(n))
        line=page.locator("[data-preparation] [role=status]")
        assert "4 / 5" in line.inner_text() and "manquantes · 2" in line.inner_text()
        inputs.nth(2).fill("6")
        assert "Vérifiez" in line.inner_text()
        page.locator("[data-preparation] button").click()
        assert not line.inner_text()
    page.evaluate("show('Éducation',['projects.read'])")
    page.get_by_text("Exporter le suivi interne").wait_for()
    assert not page.locator("[data-preparation]").count()
    assert page.evaluate("reads")==["milestones"]
    assert not out
    print("PASS deux campagnes, soldes annuels, nature, activité en retard, volontaires et lecture limitée")
    browser.close()
