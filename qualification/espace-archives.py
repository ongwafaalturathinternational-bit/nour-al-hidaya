"""Conserver les objets Git et le manifeste. Réduire seulement les copies de travail vérifiées."""
from pathlib import Path
import subprocess, hashlib, re, sys, os, json
root=Path.cwd()
def git(path,*args):
    return subprocess.check_output(['git','-C',str(path),*args],stderr=subprocess.DEVNULL)
def free():
    s=os.statvfs(root)
    return s.f_bavail*s.f_frsize
before=free()
refs={branch:sha for sha,branch in (line.split() for line in git(root/'controle68','ls-remote','https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya.git','refs/heads/archives/cycle18-*').decode().splitlines())}
if not refs: raise SystemExit('Aucune preuve distante.')
report=[]
for path in sorted(root.glob("archive*")):
    file=path/'Cycle18.tar.gpg'
    if path.is_symlink() or not (path/'.git').is_dir() or not file.is_file() or file.is_symlink(): continue
    if git(path,'ls-files').splitlines()!=[b'Cycle18.tar.gpg',b'SHA256SUMS'] or git(path,'status','--porcelain','-uall'): continue
    ref=git(path,'symbolic-ref','HEAD').strip().decode()
    commit=git(path,'rev-parse','HEAD').strip().decode()
    if refs.get(ref)!=commit: continue
    manifest=git(path,'show','HEAD:SHA256SUMS').decode().strip()
    if not re.fullmatch(r'[0-9a-f]{64} [ *]Cycle18\.tar\.gpg',manifest): continue
    sha=manifest[:64]
    if hashlib.sha256(file.read_bytes()).hexdigest()!=sha or hashlib.sha256(git(path,'show','HEAD:Cycle18.tar.gpg')).hexdigest()!=sha: continue
    report.append([path.name,ref,commit,sha,file.stat().st_size])
    if sys.argv[1:]==['--appliquer']:
        git(path,'sparse-checkout','set','--no-cone','/SHA256SUMS')
        if file.exists() or git(path,'status','--porcelain'): raise SystemExit('Contrôler '+path.name)
print(json.dumps(dict(archives=len(report),copiesOctets=sum(r[-1] for r in report),avant=before,apres=free())))
if report:
    with (root/'espace-archives.jsonl').open('a') as out:
        for row in report: print(json.dumps(row),file=out)
