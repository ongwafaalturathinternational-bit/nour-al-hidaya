"""Préparation de paquets GitHub déjà qualifiés, sans accès Cloudflare."""
import hashlib, io, json, os, re, subprocess, sys, zipfile
from pathlib import Path
from urllib.request import Request, urlopen

root = Path(__file__).resolve().parent
work = Path(os.environ["RUNNER_TEMP"]) / "wat-release"
prior=json.loads((root/"base.json").read_text())
api = "https://api.github.com/repos/ongwafaalturathinternational-bit/nour-al-hidaya"
entry = 'export { default, createStagingRuntime } from "./workers/governance-api/src/staging-runtime.mjs";\n'
worker = "wat-connect-staging"
def require(ok):
    if not ok:
        raise ValueError("invalid")
def get(path):
    req = Request(api + path)
    req.add_unredirected_header("Authorization", "Bearer " + os.environ["GH_TOKEN"])
    with urlopen(req,timeout=60) as r:
        data = r.read(16000000)
        return data if path.endswith("/zip") else json.loads(data)
def sha(data):
    return hashlib.sha256(data).hexdigest()
def prepare():
    work.mkdir(mode=0o700)
    modules = dict(json.loads((root/"v50.json").read_text()))
    require(len(modules)==31)
    src=work/"server"
    for name,h in modules.items():
        require(name.startswith('workers/') and '..' not in name)
        data=(root.parent/name).read_bytes()
        require(sha(data)==h)
        (src/name).parent.mkdir(parents=True,exist_ok=True)
        (src/name).write_bytes(data)
    (src/"entry.mjs").write_text(entry)
    modules["entry.mjs"]=sha(entry.encode())
    (work/"modules.json").write_text(json.dumps(modules))
    runs=json.loads((root/"releases.json").read_text())
    for i,r in enumerate(runs):
        v=r["version"]
        require(v==prior["version"]+1+i and re.fullmatch("[a-f0-9]{40}",r["sha"]))
        print(f"V{v} · contrôle de provenance",flush=True)
        for rid in r["checks"]:
            run=get(f"/actions/runs/{rid}")
            require(run["head_sha"]==r["sha"] and run["conclusion"]=="success")
        base="/actions/artifacts/"+str(r["artifact"])
        meta=get(base)
        require(not meta["expired"] and meta["workflow_run"]["id"] in r["checks"] and meta["digest"]=="sha256:"+r["digest"])
        archive=get(base+"/zip")
        require(sha(archive)==r["digest"])
        out=work/str(v)
        out.mkdir()
        with zipfile.ZipFile(io.BytesIO(archive)) as z:
            files=z.namelist()
            require(len(files)==len(set(files))==48 and sum(f.file_size for f in z.infolist())<50000000)
            for name in files:
                require(re.fullmatch(r'(?:lib/|vendor/)?[a-zA-Z0-9_.-]+',name) and not name.startswith("."))
                p=out/name
                p.parent.mkdir(exist_ok=True)
                p.write_bytes(z.read(name))
        init=(out/"firebase-init.js").read_text()
        require('window.WAT_FIREBASE_ENV = "staging";' in init and r["sha"] in init[:125])
        for line in (root.parent/f"qualification/V{v}.sha256").read_text().splitlines():
            h,n=line.split()
            require(n in files and sha((out/n).read_bytes())==h)
        config=dict(name=worker,main="server/entry.mjs",base_dir="server",compatibility_date="2026-11-19",
            no_bundle=True,find_additional_modules=True,keep_vars=True,
            rules=[dict(type="ESModule",globs=["workers/**/*.mjs","workers/**/*.js"],fallthrough=False)],
            assets=dict(directory="./"+str(v),binding="ASSETS",run_worker_first=False,
                        html_handling="auto-trailing-slash",not_found_handling="none"))
        cfg=work/f"v{v}.json"
        cfg.write_text(json.dumps(config))
        print(f"V{v} · répétition Wrangler hors ligne",flush=True)
        target=work/f"dry{v}"
        subprocess.run([root/"node_modules/.bin/wrangler","deploy","--dry-run","--config",cfg,"--outdir",target],
            cwd=work,env={k:os.environ[k] for k in ("PATH","HOME","WRANGLER_SEND_METRICS","WRANGLER_WRITE_LOGS")},check=True)
        for n,h in modules.items():
            require(sha((target/n).read_bytes())==h)
        print(f"V{v} · paquet intact et 31 modules inchangés",flush=True)
if __name__=="__main__":
    try: prepare()
    except Exception as e:
        import traceback
        print("Arrêt de préparation",type(e).__name__,traceback.extract_tb(e.__traceback__)[-2].lineno)
        sys.exit(1)
