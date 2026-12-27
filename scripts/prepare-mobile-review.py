"""Créer un paquet mobile de consultation à partir d'un artefact CI attesté."""

import argparse
from hashlib import sha256
import json
from pathlib import Path
import re
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo


PUBLIC_PAGES = ("index.html", "site-institutionnel.html", "nour-al-hidaya.html")
STATIC_FILES = (
    "lib/espace.css", "lib/espace.js", "lib/wat-edition.mjs", "lib/wat-navigation.js",
    "lib/wat-nour-office-queue.mjs", "lib/wat-pilotage.js", "lib/wat-nour-write-receipt.mjs", "lib/wat-appcheck-web.mjs",
    "lib/wat-appcheck-probe.mjs", "lib/wat-institutional-client.mjs",
    "vendor/firebase-app-compat.js", "vendor/firebase-auth-compat.js",
    "vendor/firebase-app-check-compat.js", "vendor/firebase-firestore-compat.js", "wat-brand.css", "wat-brand-nour.css",
    "manifest.json", "manifest-nour.json", "icon-192.png", "icon-512.png",
    "nour-icon-192.png", "nour-icon-512.png", "wat-connect.png", "wat-icon-192.png",
    "wat-icon-512.png", "wat-khuddam.png", "wat-launch.webp", "wat-nour.png", "wat-ong.png",
)
CSP = (
    "default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; "
    "img-src 'self' data: blob:; font-src 'self' data:; media-src 'self' data:; manifest-src 'self'; "
    "connect-src 'none'; worker-src 'none'; frame-src 'none'; object-src 'none'; "
    "base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
)
HEADERS = f"""/*
  Cache-Control: private, no-store
  Content-Security-Policy: {CSP}
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  X-Robots-Tag: noindex, nofollow
  Referrer-Policy: no-referrer
"""
NO_FIREBASE = b'window.WATFirebase = { ready: false, reason: "mobile-review" };\n'
NOUR_DEMO = 'const DEMO_MODE = new URLSearchParams(window.location.search).get("demo") === "1";'


def mobile_review(source, revision, expected_hash):
    if not re.fullmatch("[a-f0-9]{40}", revision) or not re.fullmatch("[a-f0-9]{64}", expected_hash):
        raise ValueError("SHA du candidat ou de l’archive invalide")
    with source.open("rb") as stream:
        if sha256(stream.read()).hexdigest() != expected_hash:
            raise ValueError("L’empreinte de l’archive diffère de celle de GitHub Actions")
        stream.seek(0)
        with ZipFile(stream) as archive:
            if len(archive.namelist()) != len(set(archive.namelist())):
                raise ValueError("L’archive contient des entrées dupliquées")
            if any(archive.getinfo(name).file_size > 16 * 1024 * 1024
                   for name in (*PUBLIC_PAGES, *STATIC_FILES, "firebase-init.js")):
                raise ValueError("Une ressource de recette dépasse la limite du paquet")
            files = {name: archive.read(name) for name in (*PUBLIC_PAGES, *STATIC_FILES)}
            original_init = archive.read("firebase-init.js")
    marker = f'data-wat-staging-revision="{revision}"'.encode()
    if marker not in files["index.html"] or not original_init.startswith(b'window.WAT_FIREBASE_ENV = "staging";'):
        raise ValueError("Le paquet ne correspond pas à la révision staging demandée")
    notice = (
        '<p role="note" data-wat-mobile-review style="padding:.5rem 1rem;margin:0;text-align:center">'
        'Aperçu mobile · consultation · connexion indisponible</p>'
    )
    for name in PUBLIC_PAGES:
        markup = files[name].decode("utf-8")
        if name == "nour-al-hidaya.html":
            if markup.count(NOUR_DEMO) != 1:
                raise ValueError("Le contrôle du mode démonstration Nour a changé")
            markup = markup.replace(NOUR_DEMO, "const DEMO_MODE = false;")
        # Le serveur fournit aussi la politique complète avec frame-ancestors.
        meta_csp = CSP.removesuffix("; frame-ancestors 'none'")
        markup, count = re.subn(r"<head(?:\s[^>]*)?>", lambda match: (
            match[0] + f'<meta http-equiv="Content-Security-Policy" content="{meta_csp}">'
        ), markup, count=1, flags=re.IGNORECASE)
        if count != 1:
            raise ValueError(f"En-tête HTML introuvable dans {name}")
        markup, count = re.subn(r"<body(?:\s[^>]*)?>", lambda match: match[0] + notice,
                                markup, count=1, flags=re.IGNORECASE)
        if count != 1:
            raise ValueError(f"Corps HTML introuvable dans {name}")
        files[name] = markup.encode()
    files["firebase-init.js"] = NO_FIREBASE
    files["_headers"] = HEADERS.encode()
    files["404.html"] = (
        '<!doctype html><html lang="fr"><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width, initial-scale=1">'
        "<title>Aperçu mobile WAT Connect</title><h1>Rubrique réservée à la recette authentifiée</h1>"
        '<p><a href="/">Revenir à l’accueil WAT Connect</a></p></html>'
    ).encode()
    return files


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path, help="Archive Web Cloudflare GitHub Actions")
    parser.add_argument("--revision", required=True)
    parser.add_argument("--sha256", required=True)
    parser.add_argument("--output", type=Path, required=True, help="Nouvelle archive de consultation")
    args = parser.parse_args()
    files = mobile_review(args.source, args.revision, args.sha256)
    # Le paquet ne comporte aucune route publique par défaut.
    wrangler = {
        "name": "wat-connect-recette-mobile", "compatibility_date": "2026-11-19",
        "workers_dev": False, "preview_urls": False,
        "assets": {"directory": "./public", "not_found_handling": "404-page"},
    }
    def descriptor(value):
        return (json.dumps(value, indent=2) + "\n").encode()

    with ZipFile(args.output, "x") as archive:
        entries = {
            "wrangler.json": descriptor(wrangler),
            "provenance.json": descriptor({
                "revision": args.revision, "sourceSha256": args.sha256,
                "scope": "public-navigation-only",
                "files": {name: sha256(data).hexdigest() for name, data in sorted(files.items())},
            }),
            **{"public/" + name: data for name, data in files.items()},
        }
        for name, data in sorted(entries.items()):
            archive.writestr(ZipInfo(name), data, compress_type=ZIP_DEFLATED)


if __name__ == "__main__":
    main()
