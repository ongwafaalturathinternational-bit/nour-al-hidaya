set -eu
revision=5eea672ad3cf6d03995778c23bdfdf4644ef3c32
node scripts/android-pilot.mjs pilot
node_modules/.bin/cap add android
bash scripts/android16/install.sh
node scripts/android-pilot.mjs version 71001
echo 'android.buildTypes.debug.applicationIdSuffix = ".essai71"' >> android/app/build.gradle
sed -i '/compileSdk =/a\    buildToolsVersion "36.0.0"' android/app/build.gradle
sed -i 's/versionName "1.0"/versionName "71.0-rc1"/' android/app/build.gradle
sed -i 's/android:allowBackup="true"/android:allowBackup="false"/' android/app/src/main/AndroidManifest.xml
sed -i 's/WAT Connect Pilote/WAT Connect Pilote V71/g' android/app/src/main/res/values/strings.xml
sed -i 's/8.14.3-all/8.14.3-bin/' android/gradle/wrapper/gradle-wrapper.properties
node_modules/.bin/capacitor-assets generate --android --iconBackgroundColor '#103047' --iconBackgroundColorDark '#103047' --splashBackgroundColor '#103047'
node_modules/.bin/cap sync android
(cd android && ./gradlew --max-workers=3 :app:assembleDebug :app:assembleRelease)
apk=android/app/build/outputs/apk/debug/app-debug.apk
node scripts/verify-pilot-assets.mjs "$apk" web-dist "$revision"
"$ANDROID_HOME/build-tools/36.0.0/apksigner" verify --verbose --print-certs "$apk"
echo "$PWD/$apk"
release=android/app/build/outputs/apk/release/app-release-unsigned.apk
tools="$ANDROID_HOME/build-tools/36.0.0"
"$tools/zipalign" -c 4 "$release"
"$tools/aapt" dump badging "$release" |grep -F "package: name='org.wafaalturath.watconnect.staging.pilote' versionCode='71001'"
"$tools/aapt" dump badging "$apk" |grep -F "package: name='org.wafaalturath.watconnect.staging.pilote.essai71' versionCode='71001'"
node scripts/verify-pilot-assets.mjs "$release" web-dist "$revision"
sha256sum "$apk" "$release"
openssl cms -encrypt -binary -aes-256-cbc -in "$apk" -outform DER -out WAT71.apk.cms qualification/transport.pem
openssl cms -encrypt -binary -aes-256-cbc -in "$release" -outform DER -out WAT71-pilote.apk.cms qualification/transport.pem
