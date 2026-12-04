#!/bin/sh
# 안드로이드 시험용 앱(APK) 만들기 — 맥북에서. 웹 파일을 모아 앱에 넣고(npm run sync) 빌드함
# 빌드 결과물과 gradle 캐시는 iCloud 밖(~/.blueberry-build)에 둠 (문서 폴더 iCloud 동기화가 사본을 만들어 빌드를 깨뜨려서)
set -e
cd "$(dirname "$0")/.."
export PATH="/usr/local/bin:$PATH"
export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
find android www -name "* 2*" -not -path "*/node_modules/*" -delete 2>/dev/null || true
npm run sync
find android -name "* 2*" -delete 2>/dev/null || true
cd android
./gradlew --project-cache-dir "$HOME/.blueberry-build/gradle-cache" assembleDebug -q
echo "APK: $HOME/.blueberry-build/app/outputs/apk/debug/app-debug.apk"
