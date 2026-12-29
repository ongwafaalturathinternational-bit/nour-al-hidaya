"""Identification d'un refus de lecture anonyme, sans transférer le contenu ni les en-têtes."""
from publish import http,site,Request,HTTPError
try:
    with http.open(Request(site+"/",headers={"User-Agent":"WAT-Connect-Staging-Receipt/1.0 (+https://github.com/ongwafaalturathinternational-bit/nour-al-hidaya)"}),timeout=20) as r:
        print("Diagnostic HTTP",r.status)
except HTTPError as e:
    data=e.read(64000).lower()
    print("Diagnostic HTTP",e.code,"edge",bool(e.headers.get("CF-Ray")),"challenge",bool(e.headers.get("CF-Mitigated")),"codes",[n for n in (1006,1009,1010,1020,1015) if str(n).encode() in data],"bytes",len(data))
