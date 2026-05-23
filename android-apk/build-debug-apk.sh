#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
ANDROID_DIR="$ROOT_DIR/android-apk"
APP_DIR="$ANDROID_DIR/app"
BUILD_DIR="$ANDROID_DIR/build"
SDK_DIR="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
JAVA_HOME_DIR="${JAVA_HOME:-/Applications/Android Studio.app/Contents/jbr/Contents/Home}"
BUILD_TOOLS_DIR="$SDK_DIR/build-tools/36.0.0"
PLATFORM_JAR="$SDK_DIR/platforms/android-35/android.jar"
SCRIPT_MANIFEST="$BUILD_DIR/script/AndroidManifest.xml"

export JAVA_HOME="$JAVA_HOME_DIR"
export PATH="$JAVA_HOME_DIR/bin:$PATH"

AAPT2="$BUILD_TOOLS_DIR/aapt2"
D8="$BUILD_TOOLS_DIR/d8"
ZIPALIGN="$BUILD_TOOLS_DIR/zipalign"
APKSIGNER="$BUILD_TOOLS_DIR/apksigner"
JAVAC="$JAVA_HOME_DIR/bin/javac"
JAR="$JAVA_HOME_DIR/bin/jar"
KEYTOOL="$JAVA_HOME_DIR/bin/keytool"

for tool in "$AAPT2" "$D8" "$ZIPALIGN" "$APKSIGNER" "$JAVAC" "$JAR" "$KEYTOOL" "$PLATFORM_JAR"; do
  if [ ! -e "$tool" ]; then
    echo "Missing required Android build tool: $tool" >&2
    exit 1
  fi
done

mkdir -p "$BUILD_DIR/assets" "$BUILD_DIR/compiled-res" "$BUILD_DIR/classes" "$BUILD_DIR/dex" "$BUILD_DIR/unsigned" "$BUILD_DIR/script"
find "$BUILD_DIR" -type f -delete
cp -R "$ROOT_DIR/public/." "$BUILD_DIR/assets/"
sed 's#<manifest xmlns:android="http://schemas.android.com/apk/res/android">#<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="com.captionit.app">\
    <uses-sdk android:minSdkVersion="24" android:targetSdkVersion="35" />#' "$APP_DIR/src/main/AndroidManifest.xml" > "$SCRIPT_MANIFEST"

"$AAPT2" compile --dir "$APP_DIR/src/main/res" -o "$BUILD_DIR/compiled-res"
RESOURCE_ARGS=()
while IFS= read -r resource; do
  RESOURCE_ARGS+=("-R" "$resource")
done < <(find "$BUILD_DIR/compiled-res" -name '*.flat' -print)
"$AAPT2" link \
  -I "$PLATFORM_JAR" \
  --manifest "$SCRIPT_MANIFEST" \
  "${RESOURCE_ARGS[@]}" \
  --java "$BUILD_DIR/generated" \
  --auto-add-overlay \
  -o "$BUILD_DIR/unsigned/resources.apk"

"$JAVAC" \
  -source 8 \
  -target 8 \
  -bootclasspath "$PLATFORM_JAR" \
  -d "$BUILD_DIR/classes" \
  "$APP_DIR/src/main/java/com/captionit/app/MainActivity.java"

"$D8" \
  --lib "$PLATFORM_JAR" \
  --output "$BUILD_DIR/dex" \
  "$BUILD_DIR/classes/com/captionit/app/MainActivity.class"

cd "$BUILD_DIR/unsigned"
"$JAR" xf resources.apk
cp "$BUILD_DIR/dex/classes.dex" .
mkdir -p assets
cp -R "$BUILD_DIR/assets/." assets/
"$JAR" cf "$BUILD_DIR/CaptionIt-unsigned.apk" .
cd "$ROOT_DIR"

"$ZIPALIGN" -f 4 "$BUILD_DIR/CaptionIt-unsigned.apk" "$BUILD_DIR/CaptionIt-aligned.apk"

KEYSTORE="$ANDROID_DIR/untitled.jks"
if [ ! -f "$KEYSTORE" ]; then
  "$KEYTOOL" -genkeypair \
    -keystore "$KEYSTORE" \
    -storepass captionit \
    -keypass captionit \
    -alias captionit \
    -keyalg RSA \
    -keysize 2048 \
    -validity 10000 \
    -dname "CN=Caption It Test,O=Caption It,C=IN"
fi

"$APKSIGNER" sign \
  --ks "$KEYSTORE" \
  --ks-pass pass:captionit \
  --key-pass pass:captionit \
  --out "$BUILD_DIR/CaptionIt-debug.apk" \
  "$BUILD_DIR/CaptionIt-aligned.apk"

"$APKSIGNER" verify "$BUILD_DIR/CaptionIt-debug.apk"
echo "Built $BUILD_DIR/CaptionIt-debug.apk"
