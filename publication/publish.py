"""GitHub Actions, environnement protégé. Aucune donnée d'authentification sur disque."""
import json,os,re,subprocess,sys,time
from pathlib import Path
from email import policy
from email.parser import BytesParser
from urllib.request import Request,HTTPRedirectHandler,build_opener
from urllib.error import HTTPError
from prepare import root,work,worker,require,sha,prior

site="https://wat-connect-staging.ongwafaalturathinternational.workers.dev"
baseline=prior["worker_version"]
releases=json.loads((root/"releases.json").read_text())
phase="initialisation"
def stage(name):
    global phase
    phase=name
    print(name,flush=True)
class Strict(HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):
        return None
http=build_opener(Strict)
def api(suffix="",body=None,raw=False):
    url="https://api.cloudflare.com/client/v4/accounts/"+os.environ["CLOUDFLARE_ACCOUNT_ID"]+"/workers/scripts/"+worker+suffix
    req=Request(url,data=json.dumps(body).encode() if body else None)
    req.add_unredirected_header("Authorization","Bearer "+os.environ["CLOUDFLARE_API_TOKEN"])
    if body:req.add_header("Content-Type","application/json")
    with http.open(req,timeout=45) as response:
        if raw:return response.headers["Content-Type"],response.read()
        result=json.load(response)
        require(result["success"] is True)
        return result["result"]
def deployed():
    versions=api("/deployments")["deployments"][0]["versions"]
    require(len(versions)==1 and versions[0]["percentage"]==100)
    return versions[0]["version_id"]
def version(vid):
    require(re.fullmatch(r"[a-f0-9-]{36}",vid))
    return api("/versions/"+vid)
def label(release):
    return f"WAT Web V{release['version']} {release['sha']} V50"
def rank(info):
    if info["id"]==baseline:return -1
    for i,r in enumerate(releases):
        if info["annotations"].get("workers/message")==label(r):return i
    raise ValueError("unrecognized")
def bindings(info):
    res=info["resources"]
    b=sorted(res["bindings"],key=lambda item:item["name"])
    require(len(b)==25 and any(x["type"]=="assets" and x["name"]=="ASSETS" for x in b))
    return b,res["script_runtime"],res["script"]["handlers"]
def modules(index):
    content,body=api(raw=True)
    require(content.startswith("multipart/"))
    msg=BytesParser(policy=policy.default).parsebytes(b"Content-Type: "+content.encode()+b"\r\n\r\n"+body)
    parts=list(msg.iter_parts())
    expected=json.loads((work/"modules.json").read_text())
    if index<0 and not prior["adapter"]:del expected["entry.mjs"]
    actual={p.get_param("name",header="content-disposition"):sha(p.get_payload(decode=True)) for p in parts}
    if len(parts)!=len(expected) or actual!=expected:
        print("Diagnostic modules",len(parts),len(expected),len(set(actual)-set(expected)),sum(actual.get(k)!=v for k,v in expected.items()))
        return False
    return True
def public(path):
    req=Request(site+path,headers={"User-Agent":"WAT-Connect-Staging-Receipt/1.0 (+https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya)","Cache-Control":"no-cache","Accept-Encoding":"identity"})
    try:
        with http.open(req,timeout=15) as res:return res.status,res.read(10000000)
    except HTTPError as exc:
        return exc.code,b""
def receive(i):
    return receipt(releases[i])
def receipt(r):
    manifest=(root.parent/f"qualification/V{r['version']}.sha256").read_text().splitlines()
    require(any(row.endswith("  index.html") for row in manifest))
    for h,name in (line.split() for line in manifest):
        route="/" if name=="index.html" else "/"+name.removesuffix(".html")
        for suffix in ("","?watrev="+r["sha"]):
            code,data=public(route+suffix)
            if code!=200 or sha(data)!=h:
                print("Diagnostic réception",name,bool(suffix),code,len(data),flush=True)
                return False
    codes=(public("/api/staff/recipe/app-check")[0],public("/api/field/campaign")[0])
    print("Diagnostic sondes",*codes,flush=True)
    return codes==(401,404)
def existing(r):
    items=api("/versions")["items"]
    return [v["id"] for v in items if (v.get("annotations") or {}).get("workers/message")==label(r)]
def pending(r):
    vid=r.get("inactive")
    if not vid:return None
    require(existing(r)==[vid] and api("/versions")["items"][0]["id"]==vid)
    history=api("/deployments")["deployments"]
    uses=[d for d in history if any(v["version_id"]==vid for v in d["versions"])]
    require(not uses)
    info=version(vid)
    require(info["annotations"]["workers/message"]==label(r))
    return info
def upload(r):
    stage("Recherche de version préexistante")
    before=existing(r)
    if before:
        # Refuser toute réactivation aveugle après une interruption ou un retour.
        raise ValueError("candidate already exists")
    env={k:os.environ[k] for k in ("HOME","PATH","CLOUDFLARE_ACCOUNT_ID","CLOUDFLARE_API_TOKEN","WRANGLER_SEND_METRICS","WRANGLER_WRITE_LOGS")}
    env.update(CI="true",WRANGLER_LOG="none",NO_COLOR="1")
    stage("Envoi officiel de la version inactive")
    proc=subprocess.run([root/"node_modules/.bin/wrangler","versions","upload","--config",
        work/f"v{r['version']}.json","--keep-vars","--message",label(r)],cwd=work,env=env,
        stdin=subprocess.DEVNULL,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,timeout=180)
    require(proc.returncode==0)
    stage("Confirmation de la version inactive sans nouvel envoi")
    for delay in (0,5,15,30):
        if delay:time.sleep(delay)
        found=existing(r)
        if found:break
    require(len(found)==1)
    return version(found[0])
def activate(vid,previous,message):
    require(deployed()==previous)
    api("/deployments",{"strategy":"percentage","versions":[{"version_id":vid,"percentage":100}],
         "annotations":{"workers/message":message}})
def check_served(i,vid):
    for delay in (10,20,30,45):
        time.sleep(delay)
        try:
            if deployed()==vid and modules(i) and receive(i) and deployed()==vid:return True
        except (OSError,TimeoutError):pass
    return False
def run():
    stage("Validation de la cible et du serveur")
    require(os.environ.get("GITHUB_REF")=="refs/heads/codex/publication-staging")
    require(re.fullmatch("[0-9a-f]{32}",os.environ.get("CLOUDFLARE_ACCOUNT_ID","")) and os.environ.get("CLOUDFLARE_API_TOKEN"))
    if (root/"ordre").read_text().startswith("État seul · "):
        stage("État seul · contrôle de reprise en lecture")
        active=deployed()
        require(active==baseline)
        candidate,=releases
        latest=api("/versions")["items"][0]["id"]
        found=existing(candidate)
        if latest==active and not found:
            stage("Base active confirmée, aucun candidat en attente")
            return
        require(latest!=active and found==[latest])
        info=pending(dict(candidate,inactive=latest))
        require(rank(info)==0 and bindings(info)==bindings(version(active)) and modules(0))
        require(deployed()==active)
        stage("Version inactive confirmée · "+latest)
        return
    publish_batch()
def publish_batch():
    prev=deployed()
    info=version(prev)
    index=rank(info)
    reference=bindings(info)
    # Le contenu du script correspond au dernier dépôt, même inactif.
    saved=None
    latest=api("/versions")["items"][0]["id"]
    if latest!=prev:
        require(index+1<len(releases) and releases[index+1].get("inactive")==latest)
        saved=pending(releases[index+1])
        require(saved and modules(index+1))
    else:require(modules(index))
    if index>=0:
        require(reference==bindings(version(baseline)) and receive(index))
    for i in range(index+1,len(releases)):
        r=releases[i]
        stage(f"V{r['version']} · version inactive Wrangler")
        require(deployed()==prev)
        candidate=saved or upload(r)
        saved=None
        stage("Comparaison des paramètres, gestionnaires et 25 liaisons")
        require(rank(candidate)==i and bindings(candidate)==reference and api("/versions")["items"][0]["id"]==candidate["id"] and modules(i))
        vid=candidate["id"]
        stage(f"V{r['version']} · activation staging et réception")
        try:
            activate(vid,prev,label(r))
            require(check_served(i,vid))
        except Exception:
            if deployed()==vid:
                stage("Réception non confirmée, retour à la version précédente")
                activate(prev,vid,"WAT retour après réception incomplète")
                time.sleep(15)
                require(deployed()==prev and bindings(version(prev))==reference and (receipt(prior) if i==0 else receive(i-1)))
                stage("Retour confirmé")
            raise
        prev=vid
        stage(f"V{r['version']} · réception confirmée à 100 % · {vid}")
if __name__=="__main__":
    try:run()
    except Exception as exc:
        print("Arrêt sécurisé ·",phase,type(exc).__name__,exc.code if isinstance(exc,HTTPError) else "")
        sys.exit(1)
