#!/usr/bin/env bash
# CheckCode Pro — сборка APK без Gradle: aapt → javac(17) → d8 → zipalign → apksigner.
set -euo pipefail
export PATH="/usr/local/bin:$PATH"

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WEB="$ROOT/web"
RES="$ROOT/android/app/src/main/res"
SRC="$ROOT/android/app/src/main/java"
MANIFEST_SRC="$ROOT/android/app/src/main/AndroidManifest.xml"
ASSETS="$ROOT/android/app/src/main/assets"
BUILD="$ROOT/android/build-manual"
DIST="$ROOT/dist"

SDK="${ANDROID_HOME:-/root/workspace/_tools/android-sdk}"
PLATFORM="$SDK/platforms/android-34/android.jar"
BT="$SDK/build-tools/34.0.0"

PKG="ru.gorodok.checkcodepro"
VERSION="${VERSION:-1.0.1}"
VERSION_CODE="${VERSION_CODE:-2}"
KS="$ROOT/android/checkcode.keystore"
KS_ALIAS="checkcode"
KS_PASS="CheckCode-2026-9b2e47"
KEY_PASS="$KS_PASS"

need() { command -v "$1" >/dev/null 2>&1 || { echo "Не найдена команда: $1" >&2; exit 1; }; }

# D8 из build-tools 34 падает на class-файлах JDK 21 → собираем JDK 17.
if [ -x "/usr/lib/jvm/java-17-openjdk-arm64/bin/javac" ]; then
  export JAVA_HOME="/usr/lib/jvm/java-17-openjdk-arm64"
  export PATH="$JAVA_HOME/bin:$PATH"
fi

need aapt; need javac; need jar; need zip; need zipalign; need apksigner; need keytool

rm -rf "$ASSETS/www"; mkdir -p "$ASSETS/www"
cp -r "$WEB/." "$ASSETS/www/"
rm -rf "$BUILD"; mkdir -p "$BUILD" "$DIST"

echo "1/7 Манифест (package=$PKG, версия=$VERSION)"
sed -e "s|<manifest xmlns:android=\"http://schemas.android.com/apk/res/android\">|<manifest xmlns:android=\"http://schemas.android.com/apk/res/android\" package=\"$PKG\" android:versionCode=\"$VERSION_CODE\" android:versionName=\"$VERSION\">|" \
    -e "s|    <application|    <uses-sdk android:minSdkVersion=\"24\" android:targetSdkVersion=\"34\" />\n    <application|" \
    "$MANIFEST_SRC" > "$BUILD/AndroidManifest.xml"
grep -q "package=\"$PKG\"" "$BUILD/AndroidManifest.xml"

echo "2/7 Компиляция ресурсов (aapt)"
aapt package -f -M "$BUILD/AndroidManifest.xml" -S "$RES" -A "$ASSETS" -I "$PLATFORM" -F "$BUILD/resources.ap_"

echo "3/7 Компиляция Java"
find "$SRC" -name '*.java' > "$BUILD/sources.txt"
javac --release 11 -encoding UTF-8 -nowarn -cp "$PLATFORM" -d "$BUILD/classes" @"$BUILD/sources.txt"

echo "4/7 DEX"
jar cf "$BUILD/app-classes.jar" -C "$BUILD/classes" .
"$BT/d8" --release --lib "$PLATFORM" --output "$BUILD" "$BUILD/app-classes.jar"

echo "5/7 Упаковка APK"
cp "$BUILD/resources.ap_" "$BUILD/app-unsigned.apk"
(cd "$BUILD" && zip -q -j app-unsigned.apk classes.dex)
zipalign -f -p 4 "$BUILD/app-unsigned.apk" "$BUILD/app-aligned.apk"

echo "6/7 Ключ подписи"
if [ ! -f "$KS" ]; then
  keytool -genkeypair -keystore "$KS" -alias "$KS_ALIAS" \
    -keyalg RSA -keysize 2048 -validity 10000 \
    -storepass "$KS_PASS" -keypass "$KEY_PASS" \
    -dname "CN=CheckCode Pro, O=CheckCode, C=RU" >/dev/null 2>&1
fi

echo "7/7 Подпись"
# PATH-обёртка apksigner ломается под qemu — берём рабочий из build-tools/35.
APKSIGNER="$SDK/build-tools/35.0.0/apksigner"
[ -x "$APKSIGNER" ] || APKSIGNER="apksigner"
OUT="$DIST/CheckCodePro-v$VERSION.apk"
"$APKSIGNER" sign --ks "$KS" --ks-key-alias "$KS_ALIAS" \
  --ks-pass "pass:$KS_PASS" --key-pass "pass:$KEY_PASS" \
  --out "$OUT" "$BUILD/app-aligned.apk"
"$APKSIGNER" verify --print-certs "$OUT" | head -3

echo
echo "APK: $OUT ($(du -h "$OUT" | cut -f1))"
aapt dump badging "$OUT" | grep -a -E "^package:|^application-label:|^launchable-activity:|^sdkVersion:" | sed 's/^/  /'
