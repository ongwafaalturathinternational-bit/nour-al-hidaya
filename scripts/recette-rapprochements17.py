from pathlib import Path
from playwright.sync_api import sync_playwright
import shutil
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=shutil.which("chromium"))
 p=b.new_page(viewport={"width":360,"height":780})
 p.route("**/*",lambda r:r.abort())
 p.set_content('<html lang="fr"><section id="suivi"></section></html>')
 p.add_script_tag(path=str(Path(__file__).parents[1]/"lib/wat-pilotage.js"))
 p.set_default_timeout(5000)
 p.evaluate("""()=>{
 const t={projectId:"P",date:"2026-01-02",type:"depense",paymentMethod:"especes",amount:150,accountId:"test",status:"validee"};
 const v={activityId:"A",participantType:"benevole",participantRef:"private",status:"present"};
 const tables={activities:[{id:"A",projectId:"P",status:"realisee"},{id:"B",projectId:"Q",status:"realisee"}],
 volunteers:[{id:"private",volunteerId:"private",status:"confirme"}],
 attendance:[v,v,{...v,activityId:"B",participantRef:"foreign"},{...v,participantType:"beneficiaire"},
 {...v,participantRef:"mixed"},{...v,participantRef:"mixed",status:"absent"}],
 financeTransactions:[t,{...t,type:"recette",amount:400},{...t,projectId:"Q"},{...t,status:"soumise"}],
 financeReconciliations:[{status:"validee",accountId:"test",date:"2026-02-01",difference:10}]};
 window.openProject=scopes=>{
 const user={uid:"actor"},grant={exists:true,metadata:{},data:()=>({active:true,scopes})};window.calls=[];
 function collection(name){
 const q={doc:()=>q,collection,get:async()=>grant,onSnapshot:()=>()=>{},
 where:(k,op,value)=>{if(name==="attendance"&&(op!=="in"||String(value)!=="A"))throw Error();return q},
 limit:()=>({get:async()=>{calls.push(name);const items=tables[name]||[];return {metadata:{},size:items.length,docs:items.map(x=>({id:x.id,data:()=>x}))}}})};return q}
 window.WATFirebase={auth:{currentUser:user},db:{collection}};
 WATPilotage.project({id:"P",code:"P",name:"Ramadan"},user,scopes);
 };
 openProject(["projects.read","finance.read","attendance.read","activities.read","volunteers.read"]);
 }""")
 p.get_by_text("Rapprocher les registres du projet").click()
 p.get_by_text("250 / 0 / 1",exact=False).wait_for()
 with p.expect_download() as download:p.get_by_text("Exporter le suivi interne").click()
 data=download.value.path().read_text()
 for text in ["réalisée · 1 / 0","actuelle · 0","distribution · 1","exclues · 1","(FCFA) · 150","pièce · 1 / 1"]:
  assert text in data,text
 assert not any(x in data for x in ["private","foreign","mixed"])
 p.evaluate('openProject(["projects.read","activities.read","volunteers.read"])')
 p.get_by_text("Exporter le suivi interne").wait_for()
 assert not p.get_by_text("Rapprocher les registres du projet").count()
 assert "attendance" not in p.evaluate("calls")
 print("PASS périmètre, doublons, conflits, export sans noms, droits réduits")
 b.close()
