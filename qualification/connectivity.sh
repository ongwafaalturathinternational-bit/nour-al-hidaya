dir=android/app/src/main/java/org/wafaalturath/watconnect/staging/pilote
cp qualification/WatConnectivity.java "$dir/"
sed -i '/registerPlugin(WatExport.class);/a\        registerPlugin(WatConnectivity.class);' "$dir/MainActivity.java"
grep -Fq 'registerPlugin(WatConnectivity.class)' "$dir/MainActivity.java"
manifest=android/app/src/main/AndroidManifest.xml
if ! grep -q 'android.permission.ACCESS_NETWORK_STATE' "$manifest"; then
  sed -i '/<\/manifest>/i\    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />' "$manifest"
fi
grep -q 'android.permission.ACCESS_NETWORK_STATE' "$manifest"
