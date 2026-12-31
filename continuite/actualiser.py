"""Generate a factual snapshot from the existing receipt register; no network or secrets."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

def snapshot(register):
    receipts = list(re.finditer(r"(?m)^V(\d+) reçue à 100 %\s*·\s*(\d+)", register))
    if not receipts:
        raise ValueError("Aucune réception reconnue ; conserver le dernier état.")
    last = receipts[-1]
    return {"version": int(last[1]), "run": int(last[2]),
            "source": "qualification/REPRISE.md",
            "meaning": "Dernière réception inscrite au registre, pas une mesure du trafic actuel"}

if __name__ == "__main__":
    assert snapshot("V133 reçue à 100 % · 52946253189")["version"] == 133
    data = snapshot((ROOT / "qualification/REPRISE.md").read_text(encoding="utf-8"))
    target = ROOT / "continuite/reception.json"
    target.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(data, ensure_ascii=False))
