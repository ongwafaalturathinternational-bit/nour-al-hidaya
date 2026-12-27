#!/usr/bin/env bash
# Android jetable sur le runner, aucun compte, réseau coupé avant installation.
set -euo pipefail
export PATH="$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH"
image='system-images;android-31;google_apis;x86_64'
sdkmanager "platforms;android-36" "build-tools;36.0.0" "emulator" "$image" >/dev/null
export ANDROID_USER_HOME="$RUNNER_TEMP/wat-device"
export ANDROID_AVD_HOME="$ANDROID_USER_HOME/avd"
mkdir -p "$ANDROID_AVD_HOME"
avdmanager create avd -n wat46 -k "$image" --device pixel_4 --path "$ANDROID_AVD_HOME/wat46.avd" <<<no
test -s "$ANDROID_AVD_HOME/wat46.avd/config.ini"
printf 'avd.ini.encoding=UTF-8\npath=%s\ntarget=android-31\n' "$ANDROID_AVD_HOME/wat46.avd" > "$ANDROID_AVD_HOME/wat46.ini"
emulator -list-avds | grep -Fx wat46
sudo chgrp "$(id -gn)" /dev/kvm
sudo chmod g+rw /dev/kvm
emulator -avd wat46 -no-window -no-snapshot -no-audio -no-boot-anim -gpu swiftshader_indirect -cores 2 -memory 2048 >/tmp/emulator.log 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
sleep 4
kill -0 "$pid" || { tail /tmp/emulator.log; exit 1; }
timeout 150 adb wait-for-device || { tail /tmp/emulator.log; exit 1; }
npm install --no-audit --no-fund --ignore-scripts
node scripts/android-pilot.mjs pilot
node_modules/.bin/cap add android
node scripts/android-pilot.mjs version 46001
echo 'android.buildTypes.debug.applicationIdSuffix = ".essai46"' >> android/app/build.gradle
sed -i 's/versionName "1.0"/versionName "46.0-rc1"/' android/app/build.gradle
sed -i 's/android:allowBackup="true"/android:allowBackup="false"/' android/app/src/main/AndroidManifest.xml
sed -i 's/WAT Connect Pilote/WAT Connect Recette V46/g' android/app/src/main/res/values/strings.xml
node -e 'require("sharp")("assets/brand/wat/ICONE WC.png").resize(1024,1024,{fit:"contain"}).png().toFile("assets/icon.png")'
node_modules/.bin/capacitor-assets generate --android --iconBackgroundColor '#103047' --iconBackgroundColorDark '#103047' --splashBackgroundColor '#103047' >/dev/null
node_modules/.bin/cap sync android
(cd android && ./gradlew --max-workers=2 --no-daemon :app:assembleDebug)
apk=android/app/build/outputs/apk/debug/app-debug.apk
node scripts/verify-pilot-assets.mjs "$apk" web-dist c1504072b103d58dbbb82a35ef8154acd843eb6c
"$ANDROID_HOME/build-tools/36.0.0/apksigner" verify "$apk"
test "$(adb shell getprop sys.boot_completed | tr -d '\r')" = 1
adb shell cmd connectivity airplane-mode enable
adb shell svc wifi disable
adb shell svc data disable
adb shell input keyevent 82
test "$(adb shell settings get global airplane_mode_on | tr -d '\r')" = 1
adb install -t "$apk"
app=org.wafaalturath.watconnect.staging.pilote.essai46
for tour in 1 2; do
  adb shell settings put system accelerometer_rotation 0
  adb shell settings put system user_rotation "$((tour-1))"
  adb shell am force-stop "$app"
  adb shell am start -W -n "$app/org.wafaalturath.watconnect.staging.pilote.MainActivity"
  sleep 10
  adb shell pidof "$app"
  adb shell uiautomator dump /sdcard/recette.xml
  adb exec-out cat /sdcard/recette.xml > /tmp/ui.xml
  grep -q 'android.webkit.WebView' /tmp/ui.xml
  echo "PASS Android 12, démarrage $tour en mode avion"
done
adb shell dumpsys package "$app" |grep 'versionCode=46001'
adb shell input keyevent HOME
adb shell am start -W -n "$app/org.wafaalturath.watconnect.staging.pilote.MainActivity"
adb shell pidof "$app"
test "$(adb shell settings get global airplane_mode_on | tr -d '\r')" = 1
echo "PASS retour du bureau Android hors connexion"
