"""Comparaison locale de la charge du pilote sans ouvrir le support de clés."""
from hashlib import sha256
from pathlib import Path
import re
import sys
from zipfile import ZipFile

def payload(apk):
    result = {}
    with ZipFile(apk) as z:
        entries = z.infolist()
        if len({x.filename for x in entries}) != len(entries) or sum(x.file_size for x in entries) > 128*1024**2:
            raise ValueError()
        for x in entries:
            if re.fullmatch(r'META-INF/(MANIFEST\.MF|[A-Z0-9_-]{1,8}\.(SF|RSA|DSA|EC))', x.filename, re.I):
                continue
            result[x.filename] = (x.compress_type, sha256(z.read(x)).digest())
    if not {'AndroidManifest.xml','classes.dex'} <= result.keys():
        raise ValueError()
    return result

if __name__ == '__main__':
    try:
        original, signed = map(Path, sys.argv[1:])
        if any(p.is_symlink() or not p.is_file() or p.stat().st_size > 64*1024**2 for p in (original, signed)):
            raise ValueError()
        if sha256(original.read_bytes()).hexdigest() != '495ec4caa314e5777b664c42bcded41408bdb073ba27fc992a6c62292cbc730d':
            raise ValueError()
        if payload(original) != payload(signed):
            raise ValueError()
    except Exception:
        sys.exit("Charge applicative non confirmée, remise suspendue.")
    print("Contenu applicatif et méthodes de compression concordants. Signature à vérifier séparément.")
