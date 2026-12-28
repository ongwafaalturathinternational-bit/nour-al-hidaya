import shutil
from playwright.sync_api import sync_playwright
from pathlib import Path
from urllib.parse import urlparse
base='https://wat-connect-staging.ongwafaalturathinternational.workers.dev'
def route(r):
 u=urlparse(r.request.url)
 if 'https://'+u.netloc!=base:return r.abort()
 if u.path=='/firebase-init.js':
  return r.fulfill(content_type='application/javascript',body="""window.WATFirebase={ready:true,environment:'staging',projectId:'wat-connect-staging',auth:{currentUser:null,onAuthStateChanged(f){window.fire=u=>{this.currentUser=u;return f(u)};fire(null)}},db:{collection(c){return {doc(){return {onSnapshot(){return ()=>{}},get:async()=>({metadata:{fromCache:false,hasPendingWrites:false},exists:c==='staffAccess',data:()=>({active:true,role:'responsable_administratif',scopes:[]})})}}}}},probeWebAppCheck:async()=>({status:'denied'})};""")
 p=Path(__file__).resolve().parents[1]/(u.path.strip('/') or 'index.html')
 if p.is_file():return r.fulfill(path=str(p))
 return r.fulfill(body='')
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=shutil.which('chromium') or shutil.which('google-chrome'),args=['--no-sandbox','--disable-dev-shm-usage'])
 page=b.new_page(service_workers='block',viewport={'width':1366,'height':768})
 page.on('pageerror',lambda err:print(str(err)[:115]))
 page.route('**/*',route)
 page.goto(base+'/')
 page.set_default_timeout(4000)
 page.on("dialog",lambda d:d.accept())
 def login(uid):
  page.evaluate("id=>fire({uid:id,emailVerified:true})",uid)
  page.evaluate("""document.querySelector('[data-action="s18:new:mail"]').click()""")
  page.locator(".draft-local-tools summary").click()
 login("actor1")
 shelf=page.locator("[data-draft-shelf]")
 secret=page.locator(".draft-local-tools input[type=password]")
 body=page.locator("#writing textarea[name=body]")
 def operate(slot,save):
  shelf.select_option(str(slot))
  secret.fill("fictive-passphrase-local")
  page.locator("[data-draft-save]" if save else ".draft-local-actions button:first-child").click()
  page.wait_for_function("!document.querySelector('[data-draft-shelf]').disabled")
 for slot in [0,1]:
  body.fill("Fictif "+str(slot))
  operate(slot,True)
  assert "Occupé" in shelf.locator("option:checked").inner_text()
 assert page.evaluate("""localStorage.getItem(JSON.stringify(['wat-draft','wat-connect-staging','actor1','responsable_administratif']))!==null""")
 assert "Fictif" not in page.evaluate("JSON.stringify(localStorage)")
 for slot in [0,1]:
  operate(slot,False)
  assert body.input_value()=="Fictif "+str(slot)
 query=page.locator(".draft-local-tools input[type=search]")
 results=page.locator("[data-draft-results]")
 def search(phrase):
  query.fill("FÍCTIF 0")
  secret.fill(phrase)
  query.press("Enter")
  page.wait_for_function("!document.querySelector('[data-draft-shelf]').disabled")
 search("incorrect-passphrase")
 assert "non lues · 2" in results.inner_text() and results.locator("button").count()==0
 search("fictive-passphrase-local")
 assert results.locator("button").count()==2 and not query.input_value() and not secret.input_value()
 reader=page.locator("[data-draft-reader]")
 body.fill("Modification non enregistrée")
 results.locator("button").first.click()
 reader.wait_for(state="visible")
 assert "Fictif 0" in reader.inner_text() and body.input_value()=="Modification non enregistrée"
 assert shelf.input_value()=="1" and not secret.input_value()
 reader.locator("button").click()
 assert not reader.inner_text()
 body.fill("Fictif 1")
 results.locator("button").last.click()
 assert shelf.input_value()=="0" and body.input_value()=="Fictif 1" and not results.inner_text()
 search("fictive-passphrase-local")
 page.evaluate("""localStorage.removeItem(JSON.stringify(['wat-draft','wat-connect-staging','actor1','responsable_administratif']))""")
 results.locator("button").first.click()
 page.wait_for_function("!document.querySelector('[data-draft-results]').innerText")
 assert not reader.inner_text() and body.input_value()=="Fictif 1"
 page.evaluate("fire(null)")
 login("actor2")
 assert "Occupé" not in shelf.inner_text()
 print("PASS deux copies chiffrées distinctes, emplacement historique et isolation du second compte")
 b.close()
