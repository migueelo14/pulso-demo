set -euo pipefail
xcodebuild -project LarpLocal.xcodeproj -scheme LarpLocal \
  -configuration Debug -sdk iphonesimulator \
  -destination 'platform=iOS Simulator,name=iPhone 16,OS=18.5' \
  -derivedDataPath "$RUNNER_TEMP/pulso-simulator" \
  -resultBundlePath "$RUNNER_TEMP/PulsoTests.xcresult" \
  -parallel-testing-enabled NO CODE_SIGNING_ALLOWED=NO test
