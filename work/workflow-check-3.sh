set -euo pipefail
stage="$RUNNER_TEMP/pulso-ipa"
app="$RUNNER_TEMP/pulso-device/Build/Products/Release-iphoneos/LarpLocal.app"
ipa="$GITHUB_WORKSPACE/dist/PulsoDemo-unsigned.ipa"
mkdir -p "$stage/Payload" "$(dirname "$ipa")"
test -d "$app"
ditto "$app" "$stage/Payload/LarpLocal.app"
test "$(xcrun lipo -archs "$app/LarpLocal")" = arm64
xcrun vtool -show-build "$app/LarpLocal"
(cd "$stage" && /usr/bin/zip -qr "$ipa" Payload)
python3 Scripts/verify_ipa.py "$ipa"
(cd "$(dirname "$ipa")" && shasum -a 256 "$(basename "$ipa")" > SHA256.txt)
