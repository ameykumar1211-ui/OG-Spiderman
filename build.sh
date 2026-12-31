#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
: "${ANDROID_HOME:?Set ANDROID_HOME to an Android SDK root containing platform 35 and build-tools 35.}"
tools="${BUILD_TOOLS:-$ANDROID_HOME/build-tools/35.0.0}"
platform="$ANDROID_HOME/platforms/android-35/android.jar"
build=android/out
mkdir -p "$build"/{classes,res/drawable-nodpi}
cp public/icon-512.png "$build/res/drawable-nodpi/icon.png"
if [ -n "${ECJ_JAR:-}" ]; then
  java -jar "$ECJ_JAR" -1.8 -proc:none -bootclasspath "$platform" -d "$build/classes" android/Skyline.java
else
  javac -source 8 -target 8 -bootclasspath "$platform" -d "$build/classes" android/Skyline.java
fi
"$tools/d8" --min-api 26 --lib "$platform" --output "$build" "$build"/classes/game/skyline/relay/*.class
"$tools/aapt2" compile --dir "$build/res" -o "$build/resources.zip"
"$tools/aapt2" link -I "$platform" -A dist --manifest android/AndroidManifest.xml -o "$build/unsigned.apk" "$build/resources.zip"
(cd "$build" && zip -q unsigned.apk classes.dex)
"$tools/zipalign" -f 4 "$build/unsigned.apk" "$build/aligned.apk"
# Debug builds use a private, machine-local development key.
if [ ! -f "$build/debug.jks" ]; then
  keytool -genkeypair -keystore "$build/debug.jks" -keyalg RSA -keysize 2048 -validity 3650 -alias androiddebugkey -storepass android -keypass android -dname "CN=Android Debug,O=Android,C=US"
fi
"$tools/apksigner" sign --ks "$build/debug.jks" --ks-pass pass:android --out Skyline-Relay-debug.apk "$build/aligned.apk"
"$tools/apksigner" verify --verbose Skyline-Relay-debug.apk
"$tools/aapt2" dump badging Skyline-Relay-debug.apk
