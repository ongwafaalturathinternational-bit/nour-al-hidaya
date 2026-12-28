#!/usr/bin/env bash
# Android jetable sur le runner, aucun compte, réseau coupé avant installation.
set -euo pipefail
export PATH="$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH"
image='system-images;android-31;google_apis;x86_64'
sdkmanager "platforms;android-36" "build-tools;36.0.0" "emulator" "$image" >/dev/null
export ANDROID_USER_HOME="$RUNNER_TEMP/wat-device"
export ANDROID_AVD_HOME="$ANDROID_USER_HOME/avd"
mkdir -p "$ANDROID_AVD_HOME"
avdmanager create avd -n wat47 -k "$image" --device pixel_4 --path "$ANDROID_AVD_HOME/wat47.avd" <<<no
test -s "$ANDROID_AVD_HOME/wat47.avd/config.ini"
printf 'avd.ini.encoding=UTF-8\npath=%s\ntarget=android-31\n' "$ANDROID_AVD_HOME/wat47.avd" > "$ANDROID_AVD_HOME/wat47.ini"
emulator -list-avds | grep -Fx wat47
sudo chgrp "$(id -gn)" /dev/kvm
sudo chmod g+rw /dev/kvm
emulator -avd wat47 -no-window -no-snapshot -no-audio -no-boot-anim -gpu swiftshader_indirect -cores 2 -memory 2048 >/tmp/emulator.log 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
sleep 4
kill -0 "$pid" || { tail /tmp/emulator.log; exit 1; }
timeout 150 adb wait-for-device || { tail /tmp/emulator.log; exit 1; }
npm install --ignore-scripts --no-audit --no-fund --no-save firebase-tools@16.0.1 firebase-admin@13.6.0
pip install -q playwright==1.56.0 websocket-client
mkdir -p web-dist/{vendor,lib}
cd web-dist
while read -r hash name;do
  route="${name%.html}"
  if [[ "$name" == index.html ]]; then route=""; fi
  curl -fsS --retry 2 --max-time 20 --compressed "https://wat-connect-staging.ongwafaalturathinternational.workers.dev/$route" -o "$name"
done < ../qualification/V47.sha256
sha256sum -c ../qualification/V47.sha256 >/dev/null
cd ..
# Variante de laboratoire non distribuée. Les deux SDK pointent exclusivement vers la boucle locale.
python - <<'PY'
from pathlib import Path
p=Path("web-dist/firebase-init.js")
s=p.read_text()
m="const db = window.firebase.firestore();"
assert s.count(m)==1
s=s.replace('projectId: "wat-connect-staging"', 'projectId: "demo-wat-connect"').replace(m,m+"""
    if (app.options.projectId!=="demo-wat-connect") throw Error("Projet incorrect");
    db.useEmulator("127.0.0.1",8080);
    window.firebase.auth().useEmulator("http://127.0.0.1:9099",{disableWarnings:true});
""")
p.write_text(s)
Path("web-dist/index.html").write_text('<script>location.replace("/nour-al-hidaya.html#nowelcome")</script>')
PY
node scripts/android-pilot.mjs pilot
node_modules/.bin/cap add android
echo 'android.buildTypes.debug.applicationIdSuffix = ".lab47"' >>android/app/build.gradle
sed -i 's/android:allowBackup="true"/android:allowBackup="false" android:usesCleartextTraffic="true"/' android/app/src/main/AndroidManifest.xml
node_modules/.bin/cap sync android
(cd android && ./gradlew --max-workers=2 --no-daemon :app:assembleDebug > /tmp/gradle-lab.log)
test "$(adb shell getprop sys.boot_completed | tr -d '\r')" = 1
adb shell input keyevent 82
adb reverse tcp:8080 tcp:8080
adb reverse tcp:9099 tcp:9099
adb install -t android/app/build/outputs/apk/debug/app-debug.apk
export JAVA_HOME="$JAVA_HOME_25_X64"
export PATH="$JAVA_HOME/bin:$PATH"
node_modules/.bin/firebase emulators:exec --only auth,firestore --project demo-wat-connect 'python qualification/duo.py'
