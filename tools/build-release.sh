#!/bin/sh
# 플레이 스토어에 올릴 출시용 앱 파일(.aab) 만들기 — 맥북에서. 업로드 키(~/blueberry-keys)로 서명함
# 올리기 전에 android/app/build.gradle의 versionCode를 지난번보다 1 크게 바꿀 것
set -e
cd "$(dirname "$0")/.."
[ -f "$HOME/blueberry-keys/keystore.properties" ] || { echo "업로드 키가 없어요. 먼저 bash tools/make-upload-key.sh"; exit 1; }
export PATH="/usr/local/bin:$PATH"
export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
find android www -name "* 2*" -not -path "*/node_modules/*" -delete 2>/dev/null || true
npm run sync
find android -name "* 2*" -delete 2>/dev/null || true
cd android
./gradlew --project-cache-dir "$HOME/.blueberry-build/gradle-cache" bundleRelease assembleRelease -q
echo "플레이에 올릴 파일: $HOME/.blueberry-build/app/outputs/bundle/release/app-release.aab"
echo "시험용 설치 파일:   $HOME/.blueberry-build/app/outputs/apk/release/app-release.apk"
