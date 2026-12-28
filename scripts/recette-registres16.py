"""Transport intégralement intercepté. Les deux appareils sont des contextes isolés."""
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright
basecode=Path(__file__).with_name("recette-classement.py").read_text()
exec(basecode[:basecode.index("with sync_playwright()")])
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=shutil.which('chromium') or shutil.which('google-chrome'))
 def openpage(uid):
  p=b.new_page(service_workers="block",viewport={"width":390,"height":844})
  p.route("**/*",route);p.set_default_timeout(8000)
  p.on("dialog",lambda d:d.accept())
  p.goto(base+'/')
  p.evaluate("id=>fire({uid:id,emailVerified:true})",uid)
  p.evaluate("""document.querySelector('[data-action="s18:new:mail"]').click()""")
  p.locator(".draft-local-tools summary").click()
  return p
 def key(p):
  p.locator(".draft-local-tools input[type=password]").fill("synthetic-passphrase-16")
 def ready(p):
  p.wait_for_function("!document.querySelector('[data-draft-shelf]').disabled",timeout=8000)
 def save(p,i,text):
  p.locator("[data-draft-shelf]").select_option(str(i))
  p.locator("#writing textarea[name=body]").fill(text)
  key(p);p.locator("[data-draft-save]").click();ready(p)
 a=openpage("actor1")
 save(a,0,"Document A");save(a,1,"Document B")
 key(a)
 with a.expect_download() as dl:a.get_by_text("Exporter les copies de cette phrase").click()
 path=dl.value.path()
 assert "Document A" not in path.read_text()
 for uid in ["actor2","actor1"]:
  p=openpage(uid)
  save(p,0,"Document C")
  for _ in range(2):
   key(p);p.locator("[data-bundle]").set_input_files(path);ready(p)
   assert p.locator("[data-draft-shelf]").inner_text().count("Occupé")== (3 if uid=="actor1" else 1)
   assert p.locator("#writing textarea[name=body]").input_value()=="Document C"
  if uid=="actor1":
   p.locator("[data-draft-shelf]").select_option("2");key(p)
   p.locator(".draft-local-actions button:first-child").click();ready(p)
   assert p.locator("#writing textarea[name=body]").input_value()=="Document B"
 print("PASS copies chiffrées entre deux contextes, autre compte refusé, rejeu et reprise")
 p=b.new_page()
 p.set_content('<html lang="fr"><section id="pilotage"></section></html>')
 p.add_script_tag(path=str(Path(__file__).parents[1]/"lib/wat-pilotage.js"))
 p.evaluate("""()=>{
 const user={uid:"agent"};
 const t={date:"2026-02-10",paymentMethod:"especes",status:"validee",accountId:"a",type:"recette",amount:100};
 const data={financeTransactions:[t,{...t,amount:40,type:"depense"},{...t,paymentMethod:"nature",amount:15},{...t,status:"soumise"}],
 financeReconciliations:[{accountId:"a",date:"2026-02-11",status:"validee",difference:4}],financeBudgets:[],
 volunteers:[{status:"actif"}],volunteerApplications:[{status:"acceptee"}],
 attendance:Array(2).fill({participantRef:"0",participantType:"benevole",status:"present"})};
 window.go=scopes=>{
 window.calls=[];
 const grant={metadata:{},exists:true,data:()=>({active:true,scopes})};
 window.WATFirebase={auth:{currentUser:user},db:{collection:name=>name==="staffAccess"?{doc:()=>({get:async()=>grant,onSnapshot:()=>()=>{}})}:
 {limit:()=>({get:async()=>{calls.push(name);return {metadata:{},size:data[name].length,docs:data[name].map((x,i)=>({id:String(i),data:()=>x}))}}})}}};
 WATPilotage.open(user,{scopes});
 document.querySelector("input").value="2026";document.querySelector("button").click();
 };
 go(["finance.read"])
 }""")
 out=p.locator("#pilotage")
 assert "100 / 40 / 60" in out.inner_text() and "0 / 1" in out.inner_text()
 assert set(p.evaluate("calls"))=={"financeBudgets","financeTransactions","financeReconciliations"}
 p.evaluate('go(["volunteers.read","attendance.read"])')
 assert "1 / 1" in out.inner_text() and not any(x.startswith("finance") for x in p.evaluate("calls"))
 print("PASS montants validés, nature séparée, écarts et bénévoles distincts, lectures par rôle")
 b.close()
