from pathlib import Path
from playwright.sync_api import sync_playwright
html=Path("nour-al-hidaya.html").read_text()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path="/usr/bin/chromium",args=["--no-sandbox"])
 p=b.new_page()
 p.set_content('<main id="app"></main>')
 p.add_script_tag(content="""
 const AVAIL=[1,2], DEMO_MODE=false,firebaseAuthGeneration=1,uid="fictif";
 const original="personal_1_11111111-1111-1111-1111-111111111111";
 const S={set:{lang:'fr'},cur:uid,role:'apprenant',done:{fictif:{1:{s:1,t:2},2:{s:2,t:2}}},subs:[{u:uid,hw:original,text:'A',date:'1'},{u:'autre',hw:original,text:'invisible'}]};
 window.WATFirebase={auth:{currentUser:{uid,emailVerified:true}}};
 const me=()=>({id:uid,by:'firebase'}),Lx=n=>({title:'Leçon '+n}),esc=x=>x,isCurrentFirebaseSession=()=>true;
 const learningQueueKey=()=>1,dayISO=()=>'2',mutateLocalQueue=async(k,f)=>f(),enqueueLearning=()=>true,syncPendingLearning=async()=>{};
 crypto.randomUUID=()=>'22222222-2222-2222-2222-222222222222';
 function render(){document.querySelector('#app').innerHTML=vDevoirsL()}
 """+html[html.index('function workLabel'):html.index('function hwDetail')]+html[html.index('function applyLearningRecord'):html.index('function enqueueLearning')]+';render()')
 p.set_default_timeout(2500)
 assert 'invisible' not in p.inner_html('#app')
 p.click('[data-work-lesson="2"]')
 assert p.locator('select').input_value()=='2' and p.locator('select').is_disabled()
 p.keyboard.press("Escape")
 p.click('summary')
 p.click('[data-personal-work^=personal]')
 assert p.input_value('textarea')=='A'
 p.click('[type=submit]')
 assert p.inner_text('[role=alert]')
 p.fill('textarea','B')
 p.click('[type=submit]')
 assert p.locator('details').count()==2 and p.evaluate('S.subs.filter(x=>x.u===uid).map(x=>x.text)')==['A','B']
 labels=p.locator('summary').all_text_contents()
 p.evaluate("S.done.fictif[1]={s:2,t:2};render()")
 assert labels==p.locator('summary').all_text_contents() and all("Quiz" not in x for x in labels)
 p.evaluate("S.cur='autre';workEditor(original)")
 assert not p.locator('dialog').count()
 print('OK quiz, leçon verrouillée, conservation A+B, refus doublon et changement de compte')
 b.close()
