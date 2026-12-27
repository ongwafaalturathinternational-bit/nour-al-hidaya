"""Origine HTTPS simulée dans Chromium, aucun serveur ni accès externe."""
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent.parent
ORIGIN = "https://wat.invalid/"

def local_route(route, firebase):
    url = route.request.url
    if not url.startswith(ORIGIN):
        return route.abort()
    path = urlsplit(url).path
    if path == "/firebase-init.js":
        return route.fulfill(body=firebase, content_type="application/javascript")
    file = (ROOT / path.lstrip("/")).resolve()
    if not file.is_relative_to(ROOT) or not file.is_file() or file.suffix not in {
        ".js", ".mjs", ".css", ".html", ".png", ".webp", ".json"
    }:
        return route.abort()
    return route.fulfill(path=file)
