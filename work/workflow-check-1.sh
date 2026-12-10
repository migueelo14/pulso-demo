set -euo pipefail
test -d "$DEVELOPER_DIR"
xcodebuild -version
xcrun --sdk iphoneos --show-sdk-version
xcodebuild -list -project LarpLocal.xcodeproj
