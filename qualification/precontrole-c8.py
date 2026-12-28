"""Contrôle local avant démarrage. Lire docker inspect sur stdin, ne jamais l'archiver."""
import json
import re
import sys
from datetime import datetime, timedelta, timezone

IMAGE = "sha256:78c73b1d9ad70c0437f7b0f4cec0a2597945c1935d64474d7a0eaf2bdf0cb6f6"


def verifier(container):
    h = container["HostConfig"]
    config = container["Config"]
    return all((
        container["Name"] == "/c8-tx-01", container["Image"] == IMAGE,
        container["State"]["Status"] == "created", container["State"]["Running"] is False,
        h["NetworkMode"] == "none", h["PublishAllPorts"] is False,
        h["PortBindings"] in (None, {}), h["Privileged"] is False,
        h["CapDrop"] == ["ALL"], h["CapAdd"] in (None, []),
        h["Binds"] in (None, []), h["Devices"] in (None, []),
        container["Mounts"] == [], h["ReadonlyRootfs"] is True,
        h["LogConfig"]["Type"] == "none", h["PidMode"] == "",
        h["IpcMode"] in ("private", "none"), "/tmp" in h["Tmpfs"],
        bool(re.fullmatch(r"[1-9][0-9]*(?::[1-9][0-9]*)?", config["User"])),
        not any(re.search("TOKEN|SECRET|PASSWORD|CREDENTIAL|PRIVATE|KEY", v.partition("=")[0], re.I)
                for v in config["Env"]),
    ))


if __name__ == "__main__":
    try:
        (data,) = json.load(sys.stdin)
        if not verifier(data):
            raise ValueError()
        start = datetime.strptime(sys.argv[1], "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc)
    except (KeyError, IndexError, TypeError, ValueError):
        sys.exit("ARRÊT • configuration ou créneau UTC incomplet ou non conforme")
    print("Configuration statique conforme aux critères contrôlés. Aucun essai lancé.")
    print("Arrêt et nettoyage au plus tard", (start + timedelta(hours=1)).isoformat())
    print("Purge des journaux au plus tard", (start + timedelta(hours=168)).isoformat())
