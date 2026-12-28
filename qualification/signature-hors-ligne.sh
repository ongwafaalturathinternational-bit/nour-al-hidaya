#!/usr/bin/env bash
# Uniquement sur poste de confiance hors ligne. Aucune option de mot de passe.
set -euo pipefail
umask 077
[[ -t 0 && -t 1 ]] || { echo "Terminal local interactif requis";exit 1; }
[[ -z "${CI:-}${CODESPACES:-}${SSH_CONNECTION:-}${CLOUD_SHELL:-}" ]] || exit 1
[[ $# == 2 && -d "$2" && "$2" = /* ]] || { echo 'Mode initialiser-pilote, initialiser-institution, certificat-pilote, certificat-institution ou pilote66 puis chemin absolu du support chiffré monté';exit 1; }
read -r -p 'Poste de confiance isolé, disque amovible chiffré de la Présidence et répertoire privé vérifiés ? Taper GARDE : ' accord
[[ "$accord" == GARDE ]] || exit 1
case "$1" in
 initialiser-institution|certificat-institution) alias=wat-institution; name="WAT Connect Institution";;
 initialiser-pilote|certificat-pilote|pilote66) alias=wat-pilote; name="WAT Connect Pilote";;
 *) exit 2;;
esac
ks="$2/$alias.p12"
case "$1" in
 initialiser-*)
  [[ ! -e "$ks" && ! -L "$ks" ]] || exit 1
  keytool -genkeypair -storetype PKCS12 -keystore "$ks" -alias "$alias" -keyalg RSA -keysize 4096 -validity 10950 -dname "CN=$name, O=ONG Wafa Alturath, C=BJ"
  ;;
 certificat-*)
  keytool -list -v -storetype PKCS12 -keystore "$ks" -alias "$alias"
  ;;
 pilote66)
  test -f "$ks" && test ! -L "$ks" || exit 1
  apk=WAT-V66-pilote-non-signe.apk
  signed=WAT-V66-pilote-signe.apk
  test ! -e "$signed" && test ! -L "$signed" || exit 1
  echo "ac9e26704fbcf3fb15369f28e408933f5bd6846520145bb8cc6192b297882dbb  $apk" | sha256sum -c
  aapt dump badging "$apk" | grep -F "package: name='org.wafaalturath.watconnect.staging.pilote' versionCode='66001'"
  zipalign -c 4 "$apk"
  apksigner sign --ks "$ks" --ks-key-alias "$alias" --out "$signed" "$apk"
  apksigner verify --verbose --print-certs "$signed"
  sha256sum "$signed"
  ;;
 *) exit 2;;
esac
