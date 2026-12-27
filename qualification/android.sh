#!/usr/bin/env bash
# Android jetable sur le runner, aucun compte, réseau coupé avant installation.
set -euo pipefail
export PATH="$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH"
image='system-images;android-31;google_apis;x86_64'
sdkmanager "platforms;android-36" "build-tools;36.0.0" "emulator" "$image" >/dev/null
export ANDROID_USER_HOME="$RUNNER_TEMP/wat-device"
export ANDROID_AVD_HOME="$ANDROID_USER_HOME/avd"
mkdir -p "$ANDROID_AVD_HOME"
avdmanager create avd -n wat44 -k "$image" --device pixel_4 --path "$ANDROID_AVD_HOME/wat44.avd" <<<no
test -s "$ANDROID_AVD_HOME/wat44.avd/config.ini"
printf 'avd.ini.encoding=UTF-8\npath=%s\ntarget=android-31\n' "$ANDROID_AVD_HOME/wat44.avd" > "$ANDROID_AVD_HOME/wat44.ini"
emulator -list-avds | grep -Fx wat44
sudo chgrp "$(id -gn)" /dev/kvm
sudo chmod g+rw /dev/kvm
emulator -avd wat44 -no-window -no-snapshot -no-audio -no-boot-anim -gpu swiftshader_indirect -cores 2 -memory 2048 >/tmp/emulator.log 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
sleep 4
kill -0 "$pid" || { tail /tmp/emulator.log; exit 1; }
timeout 150 adb wait-for-device || { tail /tmp/emulator.log; exit 1; }
npm install --no-audit --no-fund --ignore-scripts
node scripts/android-pilot.mjs pilot
node_modules/.bin/cap add android
node scripts/android-pilot.mjs version 44001
echo 'android.buildTypes.debug.applicationIdSuffix = ".essai44"' >> android/app/build.gradle
sed -i 's/versionName "1.0"/versionName "44.0-rc1"/' android/app/build.gradle
sed -i 's/android:allowBackup="true"/android:allowBackup="false"/' android/app/src/main/AndroidManifest.xml
sed -i 's/WAT Connect Pilote/WAT Connect Recette V44/g' android/app/src/main/res/values/strings.xml
node -e 'require("sharp")("assets/brand/wat/ICONE WC.png").resize(1024,1024,{fit:"contain"}).png().toFile("assets/icon.png")'
node_modules/.bin/capacitor-assets generate --android --iconBackgroundColor '#103047' --iconBackgroundColorDark '#103047' --splashBackgroundColor '#103047' >/dev/null
node_modules/.bin/cap sync android
(cd android && ./gradlew --max-workers=2 --no-daemon :app:assembleDebug)
apk=android/app/build/outputs/apk/debug/app-debug.apk
node scripts/verify-pilot-assets.mjs "$apk" web-dist 8b2d22dc9f8b0f9ee18845b2cc262b921b72ec22
"$ANDROID_HOME/build-tools/36.0.0/apksigner" verify "$apk"
test "$(adb shell getprop sys.boot_completed | tr -d '\r')" = 1
adb shell cmd connectivity airplane-mode enable
adb shell svc wifi disable
adb shell svc data disable
adb shell input keyevent 82
test "$(adb shell settings get global airplane_mode_on | tr -d '\r')" = 1
adb install -t "$apk"
app=org.wafaalturath.watconnect.staging.pilote.essai44
for tour in 1 2; do
  adb shell am force-stop "$app"
  adb shell am start -W -n "$app/org.wafaalturath.watconnect.staging.pilote.MainActivity"
  sleep 10
  adb shell pidof "$app"
  adb shell uiautomator dump /sdcard/recette.xml
  adb exec-out cat /sdcard/recette.xml > /tmp/ui.xml
  grep -q 'android.webkit.WebView' /tmp/ui.xml
  echo "PASS Android 12, démarrage $tour en mode avion"
done
