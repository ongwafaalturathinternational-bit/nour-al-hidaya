"""Servir le paquet WAT de recette sur la boucle locale et utiliser les émulateurs."""

import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import re
import secrets
from urllib.request import Request, urlopen


HOST = "127.0.0.1"
AUTH = f"http://{HOST}:9099"
FIRESTORE = f"http://{HOST}:8080"
PROJECT = "demo-wat-connect"


def firebase_local(bundle):
    script = (bundle / "firebase-init.js").read_text(encoding="utf-8")
    if not script.startswith('window.WAT_FIREBASE_ENV = "staging";'):
        raise ValueError("Paquet Web staging requis")
    configuration = re.compile(r"const firebaseConfig = configs\[environment\];")
    local_config = (
        'if (hostname !== "127.0.0.1") throw new Error("Origine locale requise");\n'
        '    const firebaseConfig = { projectId: "demo-wat-connect",'
        ' apiKey: "demo-wat-connect", authDomain: "localhost" };'
    )
    script, config_count = configuration.subn(local_config, script)
    marker = "const db = window.firebase.firestore();"
    if config_count != 1 or script.count(marker) != 1:
        raise ValueError("Initialisation Firebase du paquet non reconnue")
    script = script.replace(marker, marker + (
        '\n    db.useEmulator("127.0.0.1", 8080);'
        '\n    window.firebase.auth().useEmulator("http://127.0.0.1:9099", { disableWarnings: true });'
    ))
    return ('window.WAT_LOCAL_RECIPE = true;\n' + script).encode()


def json_request(url, body, method="POST", admin=False):
    headers = {"Content-Type": "application/json"}
    if admin:
        headers["Authorization"] = "Bearer owner"
    request = Request(url, data=json.dumps(body).encode(), headers=headers, method=method)
    with urlopen(request, timeout=8) as response:
        return json.load(response)


def seed_account():
    email = f"presidence-{secrets.token_hex(4)}@example.invalid"
    password = secrets.token_urlsafe(15)
    record = json_request(f"{AUTH}/identitytoolkit.googleapis.com/v1/accounts:signUp?key={PROJECT}", {
        "email": email, "password": password, "returnSecureToken": False
    })
    uid = record["localId"]
    json_request(f"{AUTH}/identitytoolkit.googleapis.com/v1/projects/{PROJECT}/accounts:update",
                 {"localId": uid, "emailVerified": True}, admin=True)
    json_request(f"{FIRESTORE}/v1/projects/{PROJECT}/databases/(default)/documents/staffAccess/{uid}", {
        "fields": {
            "active": {"booleanValue": True},
            "role": {"stringValue": "president"},
            "scopes": {"arrayValue": {"values": [
                {"stringValue": value}
                for value in ("projects.manage", "activities.manage", "volunteers.read", "finance.control.read")
            ]}}
        }
    }, method="PATCH", admin=True)
    auth_base = f"{AUTH}/identitytoolkit.googleapis.com/v1/accounts:"
    session = json_request(f"{auth_base}signInWithPassword?key={PROJECT}", {
        "email": email, "password": password, "returnSecureToken": True
    })
    account = json_request(f"{auth_base}lookup?key={PROJECT}", {"idToken": session["idToken"]})
    if session.get("localId") != uid or not any(
        user.get("localId") == uid and user.get("emailVerified") is True
        for user in account.get("users", [])
    ):
        raise RuntimeError("Le compte de recette ne permet pas une connexion vérifiée.")
    return email, password


class PreviewHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, directory, initializer, **kwargs):
        self.initializer = initializer
        super().__init__(*args, directory=directory, **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Security-Policy",
                         "default-src 'self'; script-src 'self' 'unsafe-inline'; "
                         "style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; "
                         f"connect-src 'self' {AUTH} {FIRESTORE}; frame-src 'self' {AUTH}; "
                         "form-action 'self'; frame-ancestors 'none'; worker-src 'none'")
        super().end_headers()

    def list_directory(self, path):
        self.send_error(404)

    def parse_request(self):
        if not super().parse_request():
            return False
        if self.headers.get("Host") != f"{HOST}:{self.server.server_port}":
            self.send_error(403)
            return False
        return True

    def do_GET(self):
        route = self.path.partition("?")[0]
        if route == "/firebase-init.js":
            self.send_response(200)
            self.send_header("Content-Type", "application/javascript; charset=utf-8")
            self.send_header("Content-Length", str(len(self.initializer)))
            self.end_headers()
            self.wfile.write(self.initializer)
        elif route.startswith("/api/"):
            self.send_error(404)
        else:
            super().do_GET()


class PreviewServer(ThreadingHTTPServer):
    allow_reuse_address = False


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("bundle", type=Path, help="Répertoire extrait du paquet Web staging")
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--public", action="store_true", help="Vitrine et navigation publique sans Firebase")
    args = parser.parse_args()
    if not args.public and (os.environ.get("FIRESTORE_EMULATOR_HOST") != f"{HOST}:8080"
                            or os.environ.get("FIREBASE_AUTH_EMULATOR_HOST") != f"{HOST}:9099"):
        parser.error(f"Démarrer via firebase emulators:exec --only auth,firestore --project {PROJECT}")
    bundle = args.bundle.resolve(strict=True)
    index = (bundle / "index.html").read_text(encoding="utf-8")
    if not re.search(r'data-wat-staging-revision="[a-f0-9]{40}"', index):
        parser.error("Le paquet doit porter une révision staging")
    initializer = (b'window.WATFirebase = { ready: false, reason: "public-preview" };'
                   if args.public else firebase_local(bundle))
    handler = partial(PreviewHandler, directory=bundle, initializer=initializer)
    with PreviewServer((HOST, args.port), handler) as server:
        if not args.public:
            email, password = seed_account()
            print(f"Compte fictif temporaire vérifié : {email} / {password}", flush=True)
        print(f"Accueil et animation WAT : http://{HOST}:{server.server_port}/?animation=1", flush=True)
        server.serve_forever()


if __name__ == "__main__":
    main()
