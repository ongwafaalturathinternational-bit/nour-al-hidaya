set -eu
revision=a9cc41966c8cccaf0a5c16980a1a5c5ff281e86b
node scripts/android-pilot.mjs pilot
node_modules/.bin/cap add android
bash scripts/android16/install.sh
node scripts/android-pilot.mjs version 64001
echo 'android.buildTypes.debug.applicationIdSuffix = ".essai64"' >> android/app/build.gradle
sed -i '/compileSdk =/a\    buildToolsVersion "36.0.0"' android/app/build.gradle
sed -i 's/versionName "1.0"/versionName "64.0-rc1"/' android/app/build.gradle
sed -i 's/android:allowBackup="true"/android:allowBackup="false"/' android/app/src/main/AndroidManifest.xml
sed -i 's/WAT Connect Pilote/WAT Connect Pilote V64/g' android/app/src/main/res/values/strings.xml
sed -i 's/8.14.3-all/8.14.3-bin/' android/gradle/wrapper/gradle-wrapper.properties
node_modules/.bin/capacitor-assets generate --android --iconBackgroundColor '#103047' --iconBackgroundColorDark '#103047' --splashBackgroundColor '#103047'
node_modules/.bin/cap sync android
(cd android && ./gradlew --max-workers=3 :app:assembleDebug :app:assembleRelease)
apk=android/app/build/outputs/apk/debug/app-debug.apk
node scripts/verify-pilot-assets.mjs "$apk" web-dist "$revision"
"$ANDROID_HOME/build-tools/36.0.0/apksigner" verify --verbose --print-certs "$apk"
echo "$PWD/$apk"
gpg --batch --import qualification/recette.asc
gpg --batch --trust-model always -r B7D84FB165AEB387F2DC79CEF07864C84B8D387A --output WAT64.apk.gpg --encrypt "$apk"
release=android/app/build/outputs/apk/release/app-release-unsigned.apk
tools="$ANDROID_HOME/build-tools/36.0.0"
"$tools/zipalign" -c 4 "$release"
"$tools/aapt" dump badging "$release" |grep -F "package: name='org.wafaalturath.watconnect.staging.pilote' versionCode='64001'"
"$tools/aapt" dump badging "$apk" |grep -F "package: name='org.wafaalturath.watconnect.staging.pilote.essai64' versionCode='64001'"
node scripts/verify-pilot-assets.mjs "$release" web-dist "$revision"
gpg --batch --trust-model always -r B7D84FB165AEB387F2DC79CEF07864C84B8D387A --output WAT64-pilote.apk.gpg --encrypt "$release"
