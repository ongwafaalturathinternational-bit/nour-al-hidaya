from publish import public,prior,root,sha,site
from concurrent.futures import ThreadPoolExecutor
from urllib.request import Request
import publish
def inspect(name):
    route="/" if name=="index.html" else "/"+name.removesuffix(".html")
    def probe(path):
        try:
            code,data=public(path)
            return code,len(data),sha(data)==manifest.get(name)
        except OSError as e:return type(e).__name__
    print("Diagnostic",name,probe(route),probe(route+"?watrev=diagnostic") if name in manifest else "",flush=True)
manifest=dict(line.split()[::-1] for line in (root.parent/f"qualification/V{prior['version']}.sha256").read_text().splitlines())
with ThreadPoolExecutor(4) as pool:
    list(pool.map(inspect,[*manifest,"api/staff/recipe/app-check","api/field/campaign"]))
