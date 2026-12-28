from pathlib import Path
from playwright.sync_api import sync_playwright
import shutil,tempfile
from urllib.parse import urlsplit
root=Path(__file__).resolve().parents[1]
base='https://wat-connect-staging.ongwafaalturathinternational.workers.dev'
mock="""const u={uid:'fictif',emailVerified:true,reload:async()=>{}};
window.firebase={firestore:{FieldValue:{serverTimestamp:()=>42}}};
window.writes=[];
const ref={doc:id=>({...ref,set:async data=>writes.push({id,data})}),collection:()=>ref,get:async()=>({exists:true,metadata:{},data:()=>({role:"apprenant",displayName:"Test",active:true,scopes:[]}),forEach:fn=>writes.forEach(fn0=>fn({id:fn0.id,data:()=>fn0.data}))}),onSnapshot:()=>()=>{}};
window.WATFirebase={environment:"staging",projectId:"wat-connect-staging",ready:true,auth:{currentUser:u,onAuthStateChanged:fn=>{window.fire=fn;fn(u)}},db:{collection:()=>ref}};"""
def route(r):
 u=urlsplit(r.request.url)
 if not r.request.url.startswith(base+'/'):return r.abort()
 if u.path=='/firebase-init.js':return r.fulfill(content_type='application/javascript',body=mock)
 p=root/(u.path.strip('/') or 'index.html')
 if p.is_file():return r.fulfill(path=str(p))
 return r.fulfill(body="")
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=shutil.which("chromium") or shutil.which("google-chrome"),args=["--no-sandbox"])
 page=b.new_page(service_workers="block",viewport={"width":360,"height":780})
 page.route("**/*",route)
 page.set_default_timeout(4500)
 page.on("pageerror",lambda e:print(str(e)[:140]))
 page.goto(base+'/nour-al-hidaya.html#devoirs')
 page.locator("#rok").wait_for()
 page.evaluate("document.getElementById('splash')?.remove()")
 page.locator("#rok").check();page.locator("[data-a=accept]").click()
 page.context.set_offline(True)
 page.locator("[data-personal-work]").click()
 page.locator("#personal-work textarea").fill("Premier exercice")
 page.locator("#personal-work button").first.click()
 page.wait_for_function("localStorage.getItem('nh_learning_queue_fictif')?.includes('Premier exercice')",timeout=4500)
 assert not page.evaluate('writes.length')
 page.context.set_offline(False)
 page.wait_for_function("writes.length===1",timeout=4500)
 page.locator("[data-personal-work]").click()
 page.locator("#personal-work textarea").fill("Nouvelle version")
 page.locator("#personal-work button").first.click()
 page.wait_for_function("writes.length===2",timeout=4500)
 assert page.evaluate("writes[0].id!==writes[1].id && writes.every(x=>x.data.kind==='submission')")
 page.locator("[data-refresh-learner]").click()
 page.wait_for_function("document.querySelectorAll('#app details').length>=2",timeout=4500)
 print("PASS travaux hors connexion, reprise, deux versions et actualisation")
 for role in ['parrain','marraine']:
  mock=mock.replace('role:"apprenant"',f'role:"{role}"').replace('role:"parrain"',f'role:"{role}"')
  page.goto(base+'/?r='+role)
  page.locator("#mentor-calendar input").fill("2028-01-31")
  assert page.locator("#mentor-calendar li").count()==9
  with page.expect_download() as dl:page.locator("#mentor-calendar button").click()
  data=dl.value.path().read_text()
  assert "20280229" in data and "20280430" in data and "20280131" not in data and data.count("BEGIN:VEVENT")==9 and "fictif" not in data
  page.evaluate('WATSpace.reset()')
  assert not page.locator("#mentor-calendar").count()
  print("PASS",role)
 b.close()
