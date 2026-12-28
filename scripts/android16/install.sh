#!/bin/bash
set -euo pipefail
dir=android/app/src/main/java/org/wafaalturath/watconnect/staging/pilote
grep -q 'package org.wafaalturath.watconnect.staging.pilote;' "$dir/MainActivity.java"
grep -Eq 'class MainActivity extends BridgeActivity *\{ *\}' "$dir/MainActivity.java"
cp scripts/android16/WatExport.java "$dir/"
sed -i 's/class MainActivity extends BridgeActivity *{ *}/class MainActivity extends BridgeActivity {\n    @Override public void onCreate(android.os.Bundle state) {\n        registerPlugin(WatExport.class);\n        super.onCreate(state);\n    }\n}/' "$dir/MainActivity.java"
grep -q 'registerPlugin(WatExport.class)' "$dir/MainActivity.java"
