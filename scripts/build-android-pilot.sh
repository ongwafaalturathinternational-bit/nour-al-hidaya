#!/usr/bin/env bash
# Reprise du pilote #291. Depuis une copie Git propre, dépendances et SDK déjà installés.
# Aucune signature, aucune connexion à un appareil, aucun envoi.
set -euo pipefail
version="${1:?versionCode du pilote requis}"
revision="${2:?commit candidat requis}"
[[ "$revision" =~ ^[0-9a-f]{40}$ && "$revision" == "$(git rev-parse HEAD)" ]]
[[ "$version" =~ ^[1-9][0-9]{0,8}$ ]]
[[ -z "$(git status --porcelain --untracked-files=no)" ]]
sdk="${ANDROID_HOME:?SDK Android requis}/build-tools/36.0.0"
test -x "$sdk/aapt"
test -x "$sdk/zipalign"
test -x node_modules/.bin/cap
test -x node_modules/.bin/capacitor-assets
root="$PWD"
dest="$root/pilote-$version-$revision"
test ! -e "$dest"
tmp="$(mktemp -d)"
trap 'rm -rf -- "$tmp"' EXIT
git clone --local --no-checkout --quiet "$root" "$tmp"
git -C "$tmp" checkout --quiet --detach "$revision"
ln -s "$root/node_modules" "$tmp/node_modules"
cd "$tmp"
test ! -e android
export WAT_FIREBASE_ENV=staging
unset WAT_ENABLE_CAMPAIGNS WAT_FINANCE_REGISTER_STAGING WAT_ENABLE_INSTITUTIONAL_READ WAT_ENABLE_DRAFTS
node scripts/prepare-capacitor-web.mjs
grep -Fq "data-wat-staging-revision=\"$revision\"" web-dist/index.html
node --test scripts/check-web-precache.mjs
node scripts/android-pilot.mjs pilot
node_modules/.bin/cap add android
node scripts/android-pilot.mjs version "$version"
node_modules/.bin/capacitor-assets generate --android --iconBackgroundColor '#103047' --iconBackgroundColorDark '#103047' --splashBackgroundColor '#103047'
node_modules/.bin/cap sync android
(cd android && ./gradlew --offline --no-daemon assembleRelease)
apk=android/app/build/outputs/apk/release/app-release-unsigned.apk
"$sdk/aapt" dump badging "$apk" > identite.txt
grep -Fq "package: name='org.wafaalturath.watconnect.staging.pilote' versionCode='$version'" identite.txt
if grep -q application-debuggable identite.txt; then exit 1; fi
min=$(awk -F"'" '/^sdkVersion:/{print $2}' identite.txt)
test "$min" -le 31
"$sdk/zipalign" -c -p 4 "$apk"
mkdir "$dest"
cp "$apk" "$dest/pilote-non-signe.apk"
cp identite.txt "$dest/"
cd "$dest"
printf '%s\n' "$revision" >revision.txt
sha256sum pilote-non-signe.apk >empreinte.txt
