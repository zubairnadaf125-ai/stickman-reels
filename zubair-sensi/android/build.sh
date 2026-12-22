#!/usr/bin/env bash
# Builds the Android app without Android Studio or Gradle.
#   ANDROID_JAR=/path/android-all.jar KEYSTORE=/path/zubair-sensi.jks KEYSTORE_PASS=... android/build.sh out.apk
# ANDROID_JAR: org.robolectric:android-all 13 from Maven (aapt2 of Debian cannot read newer ones), or android.jar of an SDK with a newer aapt2.
# KEYSTORE:    keep this file outside the repo. An update only installs over the old app when it is signed with the same key.
# Debian/Ubuntu: apt-get install aapt2 dalvik-exchange zipalign apksigner zip openjdk-21-jdk-headless
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"; root="$(dirname "$here")"; out="$(realpath -m "${1:-$root/SensiXEsports.apk}")"
: "${ANDROID_JAR:?}" "${KEYSTORE:?}" "${KEYSTORE_PASS:?}"; export KEYSTORE_PASS
b="$(mktemp -d)"; trap 'rm -rf "$b"' EXIT
mkdir -p "$b/assets" "$b/gen" "$b/classes"
cp -r "$root/web" "$b/assets/web"
aapt2 compile --dir "$here/res" -o "$b/res.zip"
aapt2 link -o "$b/app.apk" -I "$ANDROID_JAR" --manifest "$here/AndroidManifest.xml" --java "$b/gen" -A "$b/assets" --min-sdk-version 24 --target-sdk-version 36 "$b/res.zip"
javac --release 8 -Xlint:-options -nowarn -encoding UTF-8 -cp "$ANDROID_JAR" -d "$b/classes" $(find "$here/src" "$b/gen" -name '*.java')
dalvik-exchange --dex --min-sdk-version=24 --output="$b/classes.dex" "$b/classes"
(cd "$b" && zip -q -9 app.apk classes.dex)
zipalign -f 4 "$b/app.apk" "$b/aligned.apk"
KEYSTORE_PASS="$KEYSTORE_PASS" apksigner sign --ks "$KEYSTORE" --ks-pass env:KEYSTORE_PASS --min-sdk-version 24 --out "$out" "$b/aligned.apk"
rm -f "$out.idsig"
apksigner verify --min-sdk-version 24 "$out" && ls -la "$out"

# The bundle for Google Play: the same app in the bundle's own layout, signed with the same (upload) key.
# Google Play does not allow selling features by QR code, so the membership is always off in here.
aab="${out%.apk}.aab"; m="$b/bundle"; mkdir -p "$m/base/manifest" "$m/base/dex"
rm -f "$b"/assets/web/img/pay.*; sed -i -E "s/^(  (qr|upi|name|contact): )'[^']*'/\\1''/" "$b/assets/web/js/plan.js"
aapt2 link --proto-format -o "$b/proto.apk" -I "$ANDROID_JAR" --manifest "$here/AndroidManifest.xml" -A "$b/assets" --min-sdk-version 24 --target-sdk-version 36 "$b/res.zip"
(cd "$m/base" && unzip -q "$b/proto.apk" && mv AndroidManifest.xml manifest/ && cp "$b/classes.dex" dex/)
printf '\x0a\x08\x12\x061.18.1' > "$m/BundleConfig.pb"          # bundletool version the layout follows
rm -f "$aab"; (cd "$m" && zip -q -9 -D -r "$aab" BundleConfig.pb base)
jarsigner -keystore "$KEYSTORE" -storepass:env KEYSTORE_PASS -sigalg SHA256withRSA -digestalg SHA-256 "$aab" "$(keytool -list -keystore "$KEYSTORE" -storepass:env KEYSTORE_PASS 2>/dev/null | sed -n 's/,.*PrivateKeyEntry.*//p' | head -1)" > /dev/null
jarsigner -verify "$aab" | grep -m1 verified && ls -la "$aab"
