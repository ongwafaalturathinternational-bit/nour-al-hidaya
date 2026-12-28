"""Première inscription simulée dans Chromium, sans requête externe."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import shutil
from urllib.parse import urlsplit
root=Path(__file__).resolve().parents[1]
base='https://wat-connect-staging.ongwafaalturathinternational.workers.dev'
mock="""
const calls=window.calls=[];
const user={uid:'test67',emailVerified:false,reload:async()=>{},delete:async()=>calls.push('deleteAuth'),sendEmailVerification:async()=>{
 calls.push('mail');if(window.failure==='mail')throw Error('mail')
}};
const auth={currentUser:null,onAuthStateChanged(fn){this.listen=fn;fn(null)},
 async createUserWithEmailAndPassword(){calls.push('create');this.currentUser=user;this.listen(user);return {user}},
 async signOut(){calls.push('out');this.currentUser=null;this.listen(null)}};
window.firebase={firestore:{FieldValue:{serverTimestamp:()=>42}}};
window.WATFirebase={environment:'staging',projectId:'wat-connect-staging',ready:true,auth,
 db:{collection:name=>({doc:id=>({async set(data){
  await new Promise(resolve=>setTimeout(resolve,100));
  calls.push([name,id,data.role,data.learningMode,!!auth.currentUser]);
 },delete:async()=>calls.push('deleteProfile')})})}};
"""
def route(r):
 if not r.request.url.startswith(base+'/'):return r.abort()
 path=urlsplit(r.request.url).path
 if path=='/firebase-init.js':return r.fulfill(content_type='application/javascript',body=mock)
 p=root/path.lstrip('/')
 if p.is_file() and root in p.resolve().parents:return r.fulfill(path=str(p))
 return r.fulfill(body="")
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=shutil.which("chromium") or shutil.which("google-chrome"),args=["--no-sandbox"])
 for failure in ["none","mail"]:
  page=b.new_page(service_workers="block",viewport={"width":360,"height":780})
  page.route("**/*",route)
  page.set_default_timeout(4000)
  page.goto(base+"/nour-al-hidaya.html#nowelcome")
  page.evaluate("f=>window.failure=f",failure)
  page.click("[data-a=signupo]")
  for sel,value in [("#sn","Recette"),("#se","test67@example.invalid"),("#spw","mot-fictif-67")]:page.fill(sel,value)
  page.select_option("#sm","seul")
  page.click("[data-a=signup]")
  page.wait_for_function("calls.includes('out')&&calls.some(Array.isArray)")
  results=page.evaluate("calls")
  print(failure,results)
  assert results==["create",["users","test67","apprenant","seul",True],"mail","out"]
  assert not page.evaluate("WATFirebase.auth.currentUser||S.role")
  page.close()
 b.close()
