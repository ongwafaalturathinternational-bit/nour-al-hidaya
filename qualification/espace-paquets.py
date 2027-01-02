"""Libérer les copies Web intermédiaires après espace-archives.py. Sans option, lecture seule."""
import hashlib, json, os, subprocess, sys, zipfile
from pathlib import Path

root = Path.cwd()
public = root.parent
state = json.loads((root/'controle68/continuite/etat.json').read_text())
records = [json.loads(row) for row in (root/'espace-archives.jsonl').read_text().splitlines()]
remote = subprocess.check_output(['git','-C','controle68','ls-remote','origin','refs/heads/archives/cycle18-*'],stderr=subprocess.DEVNULL)
refs = {ref:sha for sha,ref in (line.split() for line in remote.decode().splitlines())}
def digest(data):
    return hashlib.sha256(data).hexdigest()
def free():
    s = os.statvfs(root)
    return s.f_bavail*s.f_frsize
before = free()
removed = []
for archive in public.glob('Archives-chiffrees-V*.zip'):
    if archive.is_symlink(): continue
    with zipfile.ZipFile(archive) as z:
        for entry in z.namelist():
            tag = entry.removesuffix('.tar.gpg')
            if not tag.startswith('V') or not tag[1:].isdigit() or entry!=tag+'.tar.gpg': continue
            v = tag[1:]
            name = tag+'.zip'
            packet = root/name
            folder = root/('lotWeb'+v)
            copy = folder/name
            if folder.is_symlink() or not packet.is_file() or not copy.is_file(): continue
            if copy.is_symlink() or packet.is_symlink() or not packet.samefile(copy) or packet.stat().st_nlink!=2: continue
            sha = state.get('v'+v+'_package',{}).get('digest')
            if not sha or digest(packet.read_bytes())!=sha: continue
            manifest = folder/'SHA256SUMS'
            if not manifest.is_file() or not any(line.split()==[sha,name] for line in manifest.read_text().splitlines()): continue
            commit = state.get('archive_github_'+v)
            enc = digest(z.read(entry))
            match = [r for r in records if r[0]=='archiveWeb'+v and r[2]==commit and refs.get(r[1])==commit and r[3]==enc]
            if not match: continue
            repo = root/match[0][0]
            if digest(subprocess.check_output(['git','-C',repo,'show',commit+':Cycle18.tar.gpg']))!=enc: continue
            files = [packet,copy]
            for f in (public/'attachments').glob('*/'+name):
                if not f.is_symlink() and not f.parent.is_symlink() and f.is_file() and digest(f.read_bytes())==sha: files.append(f)
            if sys.argv[1:]==['--appliquer']:
                for f in files: f.unlink()
            removed.append(tag)
print(json.dumps(dict(paquets=removed,avant=before,apres=free())))
