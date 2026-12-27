"""Deux onglets Chromium, stockage réel du navigateur, transport fictif."""
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

source = (Path(__file__).resolve().parents[1] / "nour-al-hidaya.html").read_text()
queue = source[source.index("const queueFlushes ="):source.index("const progressQueueKey")]
harness = """
window.start = (key, slow) => {
  const read=()=>JSON.parse(localStorage.getItem(key));
  const save=items=>localStorage.setItem(key,JSON.stringify(items));
  window.done=flushQueuedWrites({
    key, read, save, isActive:()=>true,
    async send(item){
      if(slow)await new Promise(resolve=>window.release=resolve);
      localStorage.setItem("acks",localStorage.acks+item.value);
    },
    onError(error){throw error}
  });
};
"""
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium") or shutil.which("google-chrome"))
    for locks in (True, False):
        ctx = browser.new_context(service_workers="block")
        ctx.route("**/*", lambda route: route.fulfill(content_type="text/html", body="<title>Nour</title>"))
        a, b = ctx.new_page(), ctx.new_page()
        for page in (a, b):
            page.goto("https://nour.invalid/")
            if not locks:
                page.evaluate("Object.defineProperty(navigator,'locks',{value:undefined})")
            assert page.evaluate("!!navigator.locks") == locks
            page.add_script_tag(content=queue+harness)
            page.set_default_timeout(8000)
        for key in ("nh_progress_queue_test", "nh_learning_queue_test"):
            a.evaluate("""key=>{
              localStorage.acks='';
              localStorage[key]=JSON.stringify([{value:'A'}]);
              delete window.release;
              start(key,true);
            }""",key)
            a.wait_for_function("!!window.release")
            b.evaluate("""async key=>{
              await mutateLocalQueue(key,()=>localStorage[key]=JSON.stringify([{value:'B'}]));
              start(key,false);
            }""",key)
            a.evaluate("release()")
            assert a.evaluate("done")==1
            assert b.evaluate("done")==1
            a.reload()
            assert a.evaluate("key=>[localStorage.acks,localStorage[key]]",key)==["AB","[]"]
            if not locks:
                a.evaluate("Object.defineProperty(navigator,'locks',{value:undefined})")
            a.add_script_tag(content=queue+harness)
            print("PASS", key, "Web Locks" if locks else "IndexedDB")
        ctx.close()
    browser.close()
