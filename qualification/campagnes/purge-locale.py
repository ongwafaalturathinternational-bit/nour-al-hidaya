"""Mesure limitée à un répertoire privé éphémère. Aucun argument ni accès réseau."""
import datetime
import hashlib
import json
from pathlib import Path
import secrets
import sqlite3
import tempfile
from contextlib import closing


def maintenant():
    return datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='microseconds')


def verifier(ok):
    if not ok:
        raise RuntimeError("Mesure de purge locale non concluante")


def mesurer(root):
    marque = secrets.token_hex(48)
    base, copie = root / 'journal.db', root / 'copie.db'
    wal = root / 'journal.db-wal'
    debut = maintenant()

    def compter(db):
        verifier(db.execute("pragma integrity_check").fetchone() == ('ok',))
        return db.execute('select count(*) from traces where code=?', (marque,)).fetchone()[0]

    def restaurer():
        with closing(sqlite3.connect(copie.as_uri()+'?mode=ro', uri=True)) as src, \
                closing(sqlite3.connect(':memory:')) as image:
            src.backup(image)
            return compter(image)

    def nettoyer(db):
        verifier(db.execute("pragma secure_delete=on").fetchone()[0] == 1)
        with db:
            verifier(db.execute("delete from traces where code=?", (marque,)).rowcount == 1)
        db.execute('vacuum')
        verifier(db.execute("pragma wal_checkpoint(truncate)").fetchone()[0] == 0)

    def occurrences(path):
        return path.read_bytes().count(marque.encode())

    with closing(sqlite3.connect(base)) as db:
        verifier(db.execute('pragma journal_mode=wal').fetchone()[0] == 'wal')
        db.execute('pragma wal_autocheckpoint=0')
        with db:
            db.execute('create table traces(code text)')
            db.execute('insert into traces values (?)', (marque,))
        with closing(sqlite3.connect(copie)) as dest:
            db.backup(dest)
        avant = dict(base=compter(db), wal=occurrences(wal), restauration=restaurer())
        verifier(all(v > 0 for v in avant.values()))
        nettoyer(db)
        verifier(wal.stat().st_size == 0)
    with closing(sqlite3.connect(copie)) as dest:
        nettoyer(dest)
    with closing(sqlite3.connect(base.as_uri()+'?mode=ro', uri=True)) as db:
        apres = dict(base=compter(db), restauration=restaurer())
    fichiers = {p.name: occurrences(p) for p in root.iterdir()}
    verifier(base.name in fichiers and copie.name in fichiers)
    verifier(not any(apres.values()) and not any(fichiers.values()))
    return dict(perimetre="SQLite local fictif uniquement", debut=debut, fin=maintenant(),
                sqlite=sqlite3.sqlite_version, trace_sha256=hashlib.sha256(marque.encode()).hexdigest(),
                outil_sha256=hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
                avant=avant, apres=apres, occurrences_fichiers_apres=fichiers,
                wal_tronque_en_session=True, hors_perimetre=['supports physiques','instantanés','hébergeur','CI','copies externes'],
                temoin_independant=False, autorisation_distante=False)


if __name__ == '__main__':
    with tempfile.TemporaryDirectory(prefix='wat-mesure-', dir='/tmp') as dossier:
        resultat = mesurer(Path(dossier))
    verifier(not Path(dossier).exists())
    print(json.dumps(resultat, ensure_ascii=False, indent=2))
