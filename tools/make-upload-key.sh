#!/bin/bash
# 플레이 스토어 출시용 「업로드 키」 만들기 — 한 번만, 맥북 터미널에서 직접 실행
#   bash ~/Documents/blueberry/tools/make-upload-key.sh
# 키 파일과 비밀번호 메모는 iCloud·GitHub 밖(~/blueberry-keys)에 둠. 비밀번호는 이 화면에만 입력하고 Claude에게 알려 주지 않음
set -e
DIR="$HOME/blueberry-keys"
KEY="$DIR/blueberry-upload.jks"
PROPS="$DIR/keystore.properties"
KT="/Applications/Android Studio.app/Contents/jbr/Contents/Home/bin/keytool"
mkdir -p "$DIR"; chmod 700 "$DIR"
if [ -e "$KEY" ]; then echo "이미 키가 있어요: $KEY (덮어쓰지 않음)"; exit 1; fi

echo "블루베리 업로드 키를 만들어요."
echo "비밀번호는 8자 이상으로 정하고, 꼭 따로 적어 두세요(비밀번호 관리 앱 등). 입력할 때 글자가 안 보이는 게 정상이에요."
while true; do
  read -r -s -p "비밀번호: " P1; echo
  read -r -s -p "비밀번호 한 번 더: " P2; echo
  if [ "$P1" != "$P2" ]; then echo "두 번 입력한 게 달라요. 다시 해요."; continue; fi
  if [ ${#P1} -lt 8 ]; then echo "8자 이상으로 해 주세요."; continue; fi
  break
done

"$KT" -J-Duser.language=en -genkeypair -v -keystore "$KEY" -alias upload \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -dname "CN=Blueberry, C=KR" -storepass "$P1" -keypass "$P1" >/dev/null

cat > "$PROPS" <<EOF
storeFile=$KEY
storePassword=$P1
keyAlias=upload
keyPassword=$P1
EOF
chmod 600 "$KEY" "$PROPS"
unset P1 P2
echo ""
echo "완료! 키: $KEY"
echo "이 폴더(blueberry-keys)는 USB 등에 따로 백업해 두세요. 잃어버리면 구글에 키 재설정을 요청해야 해요."
