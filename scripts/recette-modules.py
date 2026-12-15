"""Vérification locale des commandes métier, sans réseau ni connexion."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import shutil
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which("google-chrome") or shutil.which("chromium"))
    page=browser.new_page(service_workers="block")
    page.set_default_timeout(2000)
    page.route("**/*",lambda r:r.fulfill(body="window.WATFirebase={ready:false}",content_type="application/javascript") if r.request.url.endswith("/firebase-init.js") else r.continue_() if r.request.url.startswith("file:") else r.abort())
    for width in [360,1366]:
        page.set_viewport_size(dict(width=width,height=800))
        for name in ["administration","projets","programmes","activites","finance","club-khuddam","club-khuddam-inscription","club-khuddam-espace"]:
            page.goto(Path(name+".html").resolve().as_uri())
            assert page.locator(".wat-entry-langs button").all_text_contents()==["FR","EN","AR"], name
            for lang in ["en","ar","fr"]:
                page.locator(".wat-entry-langs button[lang="+lang+"]").click()
                assert page.locator("html").get_attribute("lang")==lang
                assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), (name,width,lang)
    browser.close()
    print("48 contrôles de navigation secondaire et largeur réussis")
