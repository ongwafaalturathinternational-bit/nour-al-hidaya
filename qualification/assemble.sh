set -eu
revision=c302db4b5bdf220515196e7b50bec323b73de20f
node scripts/android-pilot.mjs pilot
node_modules/.bin/cap add android
node scripts/android-pilot.mjs version 49001
echo 'android.buildTypes.debug.applicationIdSuffix = ".essai49"' >> android/app/build.gradle
sed -i '/compileSdk =/a\    buildToolsVersion "36.0.0"' android/app/build.gradle
sed -i 's/versionName "1.0"/versionName "49.0-rc1"/' android/app/build.gradle
sed -i 's/android:allowBackup="true"/android:allowBackup="false"/' android/app/src/main/AndroidManifest.xml
sed -i 's/WAT Connect Pilote/WAT Connect Recette V49/g' android/app/src/main/res/values/strings.xml
sed -i 's/8.14.3-all/8.14.3-bin/' android/gradle/wrapper/gradle-wrapper.properties
node_modules/.bin/capacitor-assets generate --android --iconBackgroundColor '#103049' --iconBackgroundColorDark '#103049' --splashBackgroundColor '#103049'
node_modules/.bin/cap sync android
(cd android && ./gradlew --max-workers=3 :app:assembleDebug)
apk=android/app/build/outputs/apk/debug/app-debug.apk
node scripts/verify-pilot-assets.mjs "$apk" web-dist "$revision"
"$ANDROID_HOME/build-tools/36.0.0/apksigner" verify --verbose --print-certs "$apk"
echo "$PWD/$apk"
gpg --batch --import qualification/recette.asc
gpg --batch --trust-model always -r B7D84FB165AEB387F2DC79CEF07864C84B8D387A --output WAT49.apk.gpg --encrypt "$apk"
