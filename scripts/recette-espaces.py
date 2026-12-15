"""V2.5 — simulation hors réseau sur la vraie page, sans compte Firebase."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import shutil

profiles = """president secretaire_general responsable_financier controleur_financier
responsable_projet agent agent_social formateur apprenant administrateur_pedagogique
volontaire documentation responsable_stock responsable_partenariats
responsable_formation_islamique administrateur_systeme responsable_administratif
responsable_programme bureau commissaire_aux_comptes coordonnateur""".split()

mock = """
window.WATFirebase={ready:false,projectId:'local',auth:{currentUser:{uid:'test'}},
  db:{collection(name){return {
    doc(){return {onSnapshot(options,cb){window.watchers.add(cb);return ()=>window.watchers.delete(cb)},
      get:async()=>({metadata:{},data:()=>window.staff})}},
    limit(){return {get:async()=>{
      if(window.mode==='denied')throw Error();
      return {size:window.mode==='large'?201:1,metadata:{fromCache:window.mode==='cache'},
        docs:[{id:'t',data:()=>({status:name==='projects'?'en_cours':'planifiee',name:'Essai',activityDate:'2026-12-01',endDate:'2026-01-01'})}]}
    }}}
  }}}
};
window.watchers=new Set();window.revoke=()=>[...watchers].forEach(cb=>cb({metadata:{},data:()=>({active:false})}));
window.visitRole=(role,mode='ok')=>{
  clearWorkspace(); window.mode=mode;
  window.staff={active:true,role,scopes:mode==='none'?[]:['projects.read','activities.read','members.read','finance.read','volunteers.read']};
  show({uid:WATFirebase.auth.currentUser.uid,displayName:'Test'},{},staff,null)
};
"""
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=shutil.which('chromium') or shutil.which('google-chrome'))
    p=b.new_page(reduced_motion='reduce',service_workers='block')
    p.set_default_timeout(3500)
    errors=[]
    p.on('pageerror',lambda err: errors.append(str(err)))
    p.route('**/*',lambda r:r.fulfill(body=mock,content_type='application/javascript') if r.request.url.endswith('/firebase-init.js') else r.continue_() if r.request.url.startswith('file:') else r.abort())
    p.goto(Path('index.html').resolve().as_uri())
    for language in ['fr','en','ar']:
        p.evaluate("l=>localStorage.setItem('wat-v9-language',l)",language)
        p.reload()
        for width in [360,820,1366]:
            p.set_viewport_size(dict(width=width,height=800))
            for role in profiles:
                p.evaluate('r=>visitRole(r)',role)
                assert p.locator('.wat-entry-langs button').all_text_contents()==['FR','EN','AR']
                assert p.locator('#heading').inner_text()
                assert p.locator('#presBoard .pilot5').is_visible()==(role=='president')
                assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'), (width,role,language)
                assert (p.locator('#writing form').count()==1)==(role in ['president','responsable_administratif','secretaire_general'])
                if role=='responsable_formation_islamique':
                    assert p.locator('#education .kpi').count()==4
                if role=='president':
                    assert p.locator('.pilot5 .knum').first.inner_text() in ['1','١']
                    p.select_option('#chartPeriod5','2026-12')
        assert not errors, errors
    print('189 affichages de responsabilités',flush=True)
    for mode in ['denied','large','cache','none']:
        p.evaluate("m=>visitRole('president',m)",mode)
        assert p.locator('.pilot5 .knum').first.inner_text()=='—'
        assert not p.locator('#dates a').count()
    def letter():
        p.evaluate("visitRole('secretaire_general')")
        p.click('[data-action="s18:new:mail"]')
        p.click('#writing .draft-local-tools summary')
        p.fill('#writing input[type=password]','phrase fictive de test')
    letter()
    p.fill('#writing textarea','CONTENU TEST')
    p.locator('#writing [data-draft-save]').click()
    p.wait_for_function("()=>Object.keys(localStorage).some(k=>k.includes('wat-draft'))")
    assert 'CONTENU TEST' not in p.evaluate("JSON.stringify(localStorage)")
    p.evaluate("clearWorkspace();localStorage.setItem('wat-v9-language','en')")
    p.reload()
    p.evaluate("WATFirebase.auth.currentUser.uid='other'")
    letter()
    p.get_by_text('Resume draft',exact=True).click()
    p.get_by_text('No copy on this device.',exact=True).wait_for()
    p.evaluate("WATFirebase.auth.currentUser.uid='test'")
    letter()
    p.get_by_text('Resume draft',exact=True).click()
    p.wait_for_function("()=>document.querySelector('#writing textarea').value==='CONTENU TEST'")
    p.fill('#writing input[type=password]','phrase fictive de test')
    with p.expect_download() as exported:
        p.get_by_text('Export encrypted copy',exact=True).click()
    copy=exported.value.path()
    assert 'CONTENU TEST' not in copy.read_text()
    first=p
    p=b.new_page(reduced_motion='reduce',service_workers='block')
    p.route('**/*',lambda r:r.fulfill(body=mock,content_type='application/javascript') if r.request.url.endswith('/firebase-init.js') else r.continue_() if r.request.url.startswith('file:') else r.abort())
    p.goto(Path('index.html').resolve().as_uri())
    for uid in ['other','test']:
        p.evaluate('uid=>WATFirebase.auth.currentUser.uid=uid',uid)
        letter()
        p.locator('#writing input[type=file]').set_input_files(copy)
        if uid=='other':
            p.get_by_text('Opération impossible.',exact=False).wait_for(timeout=5000)
            assert 'CONTENU TEST' not in p.locator('#writing textarea').input_value()
        else:
            p.wait_for_function("()=>document.querySelector('#writing textarea').value==='CONTENU TEST'")
    assert not p.evaluate("Object.keys(localStorage).some(k=>k.includes('wat-draft'))")
    first.close()
    p.evaluate('revoke()')
    assert not p.locator('#writing textarea').count()
    assert not errors, errors
    print('Lectures refusées, limites, cache, brouillon, isolation et retrait vérifiés')
    b.close()
