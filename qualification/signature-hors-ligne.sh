#!/usr/bin/env bash
# Uniquement sur poste de confiance hors ligne. Aucune option de mot de passe.
set -euo pipefail
umask 077
[[ -t 0 && -t 1 ]] || { echo "Terminal local interactif requis";exit 1; }
[[ -z "${CI:-}${CODESPACES:-}${SSH_CONNECTION:-}${CLOUD_SHELL:-}" ]] || exit 1
[[ $# == 2 && -d "$2" && "$2" = /* ]] || { echo 'Mode initialiser-pilote, initialiser-institution, certificat-pilote, certificat-institution ou pilote68 ou pilote119 puis chemin absolu du support chiffré monté';exit 1; }
read -r -p 'Poste de confiance isolé, disque amovible chiffré de la Présidence et répertoire privé vérifiés ? Taper GARDE : ' accord
[[ "$accord" == GARDE ]] || exit 1
case "$1" in
 initialiser-institution|certificat-institution) alias=wat-institution; name="WAT Connect Institution";;
 initialiser-pilote|certificat-pilote|pilote68|pilote119) alias=wat-pilote; name="WAT Connect Pilote";;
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
 pilote119)
  test -f "$ks" && test ! -L "$ks" || exit 1
  apk=WAT-V119-pilote-non-signe.apk
  signed=WAT-V119-pilote-signe.apk
  test ! -e "$signed" && test ! -L "$signed" || exit 1
  echo "495ec4caa314e5777b664c42bcded41408bdb073ba27fc992a6c62292cbc730d  $apk" | sha256sum -c
  badging=$(aapt dump badging "$apk")
  [[ "$badging" == "package: name='org.wafaalturath.watconnect.staging.pilote' versionCode='1000771'"* ]] || exit 1
  zipalign -c 4 "$apk"
  read -r -p "SHA-256 public du certificat pilote de référence, sans séparateurs, 64 caractères : " pin
  [[ "$pin" =~ ^[[:xdigit:]]{64}$ ]] || exit 1
  temp=$(mktemp -d "$2/.signature.XXXXXXXX")
  trap 'unlink "$temp/app.apk" 2>/dev/null || true; rmdir "$temp"' EXIT
  apksigner sign --v4-signing-enabled false --ks "$ks" --ks-key-alias "$alias" --out "$temp/app.apk" "$apk"
  python3 "$(dirname "$0")/charge-pilote162.py" "$apk" "$temp/app.apk"
  actual=$(apksigner verify --verbose --print-certs "$temp/app.apk" | awk '/^Signer #[0-9]+ certificate SHA-256 digest:/ {print $NF}')
  [[ "${actual,,}" == "${pin,,}" ]] || { echo "Certificat différent. Diffusion bloquée.";exit 1; }
  zipalign -c 4 "$temp/app.apk"
  (set -C; cat "$temp/app.apk" >"$signed")
  sha256sum "$signed"
  ;;
 pilote68)
  test -f "$ks" && test ! -L "$ks" || exit 1
  apk=WAT-V68-pilote-non-signe.apk
  signed=WAT-V68-pilote-signe.apk
  test ! -e "$signed" && test ! -L "$signed" || exit 1
  echo "feed22feba245baf109c2c7f8b6d7d8aefbb4e20b47d236440fd81088df062b7  $apk" | sha256sum -c
  aapt dump badging "$apk" | grep -F "package: name='org.wafaalturath.watconnect.staging.pilote' versionCode='68001'"
  zipalign -c 4 "$apk"
  apksigner sign --ks "$ks" --ks-key-alias "$alias" --out "$signed" "$apk"
  apksigner verify --verbose --print-certs "$signed"
  sha256sum "$signed"
  ;;
 *) exit 2;;
esac
