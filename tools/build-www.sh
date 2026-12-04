#!/bin/sh
# 앱(Capacitor)에 넣을 파일만 www/ 폴더로 모음. 웹앱은 저장소 맨 위 파일 그대로 쓰고, 앱은 이 사본을 씀
# 쓰는 법: npm run sync  (모은 뒤 안드로이드·아이폰 프로젝트에 복사까지)
set -e
cd "$(dirname "$0")/.."
rm -rf www
mkdir -p www
cp index.html foods.json manifest.json privacy.html icon-192.png icon-512.png icon-maskable-192.png icon-maskable-512.png www/
cp -R images www/
# 앱을 만든 시각: 앱이 받아 둔 웹 사전이 이보다 오래됐으면 앱 안의 사전을 씀
echo "{\"builtAt\": $(date +%s)000}" > www/app-build.json
echo "www/ 준비됨"
