"""Calcul sans accès Cloudflare des empreintes publiques du paquet déjà signé par son empreinte GitHub."""
from prepare import root, get, require, sha, prior, io, json, zipfile
release, = json.loads((root/"releases.json").read_text())
require(release["version"]==prior["version"]+1)
data=get("/actions/artifacts/"+str(release["artifact"])+"/zip")
require(sha(data)==release["digest"])
with zipfile.ZipFile(io.BytesIO(data)) as z:
    require(len(z.namelist())==len(set(z.namelist()))==48)
    require(sum(f.file_size for f in z.infolist())<50000000)
    for line in (root.parent/f"qualification/V{prior['version']}.sha256").read_text().splitlines():
        _,name=line.split()
        print("WEB-SHA256",sha(z.read(name)), " "+name)
