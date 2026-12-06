# 블루베리

저장소 `lyusu12/blueberry`, 주소 lyusu12.github.io/blueberry, Firebase 프로젝트 `blueberry-2c687`.
2026-10-28에 옛 이름(문득·먹킷리스트)을 모두 걷어내고 새로 시작했다 (옛 기록은 버림).

## 작업 시작과 끝 (컴퓨터 두 대: 데스크톱 맥 + 맥북)

같은 저장소를 두 컴퓨터에서 번갈아 작업한다. GitHub가 기준이고, 대화 내용은 `handoff.md`로 이어진다.

- **시작할 때**: 먼저 `git pull`로 최신을 받고, `handoff.md`를 읽어 지금까지의 흐름·결정·다음 할 일을 파악한 뒤 사용자에게 짧게 요약한다.
  pull이 충돌하거나 커밋 안 된 변경이 남아 있으면 덮어쓰지 말고 사용자에게 먼저 알린다.
- **끝낼 때(한 단계 마무리)**: `handoff.md`의 진행 상황·결정을 최신으로 고치고, 커밋·푸시를 제안한다 (푸시는 사용자 확인 후).
  다른 컴퓨터에서 이어갈 수 있도록 작업을 커밋 안 된 채로 남겨두지 않는다.
- 대화는 **한국어로만**. 사용자는 프로그래밍 초보라 용어를 풀어서 설명한다.

빌드 없는 단일 파일 PWA (`index.html`, `foods.json`, `manifest.json`, `sw.js`, 아이콘).
앱 아이콘: `icon-192/512.png`(일반, 그림이 82%)와 `icon-maskable-192/512.png`(안드로이드용, 동그랗게 잘려도 되게 62%). 만드는 도구는 `tools/compose-icon.swift` (오려낸 그림을 흰 정사각형 가운데에 얹음)

## 스토어 앱 (Capacitor, 2026-12-04~)

웹앱 파일을 그대로 감싸 안드로이드(·나중에 아이폰) 앱으로 만든다. 앱 빌드는 **맥북에서만** (Node.js·Android Studio가 맥북에만 있음)
- 앱 id `io.github.lyusu12.blueberry`, 앱 이름 「블루베리」 (`capacitor.config.json`). 플레이에 처음 올린 뒤에는 앱 id를 바꿀 수 없다
- 앱에 넣을 파일은 `tools/build-www.sh`가 `www/`로 모은다 (새 파일을 앱에 넣으려면 이 스크립트에 추가). `npm run sync` = 모으고 `android/`에 복사
- 빌드: `sh tools/build-android.sh` → `~/.blueberry-build/app/outputs/apk/debug/app-debug.apk` (빌드 결과물은 iCloud 밖 `~/.blueberry-build`에 둠, `android/build.gradle`의 `layout.buildDirectory`). 에뮬레이터 이름 `Medium_Phone_API_37.0`
- 카카오 로그인: 웹은 카카오 로그인 페이지로 갔다가 `?code=`를 들고 돌아옴(돌아올 주소 `https://lyusu12.github.io/blueberry/`·`http://localhost:8765/`를 카카오에 등록), 앱은 카카오 SDK(`KakaoLoginPlugin.kt`, 카카오톡 없으면 카카오 계정 웹 로그인). 둘 다 서버 `functions/index.js`의 `kakaoLogin`(서울 리전 Cloud Functions)이 카카오에 확인한 뒤 Firebase 커스텀 토큰을 줌 → Firebase 계정 번호 `kakao:{회원번호}`. 카카오 계정 삭제는 서버 `deleteAccount`(기록·카카오 연결 끊기·계정). 비밀값 `KAKAO_CLIENT_SECRET`·`KAKAO_ADMIN_KEY`는 Firebase Secret Manager에(사용자가 직접 넣음). 서버 배포: `npx firebase deploy --only functions`(맥북, `npx firebase login` 된 계정). Firebase는 Blaze 요금제, 기본 서비스 계정에 「서비스 계정 토큰 생성자」 역할 줌. 카카오 개발자 앱 ID 1681487
- 출시용 파일: `sh tools/build-release.sh` → `~/.blueberry-build/app/outputs/bundle/release/app-release.aab`(플레이에 올림). **올릴 때마다 `android/app/build.gradle`의 `versionCode`를 1씩 올린다.** 업로드 키는 `~/blueberry-keys/`(키 파일 + `keystore.properties`, 저장소·iCloud 밖, 사용자가 `tools/make-upload-key.sh`로 직접 만듦 — 비밀번호를 Claude가 읽거나 묻지 않는다). 업로드 키 SHA-1 `0B:B8:7D:50:C0:3D:07:E9:FD:AA:1E:E9:1F:24:A4:61:24:28:64:05`. 코드 줄이기(R8, minify)는 끔
- 구글 로그인(앱): `@capacitor-firebase/authentication`으로 폰의 계정 선택 창을 띄우고(`skipNativeAuth`), 받은 토큰으로 웹과 같은 Firebase JS에 `signInWithCredential` (`nativeAuth()`·`nativeGoogleCredential()`). 설정 파일 `android/app/google-services.json`(Firebase 「블루베리 안드로이드」 앱). **키 지문(SHA-1)을 Firebase에 등록한 키로 서명한 앱만 로그인됨** — 지금은 맥북 디버그 키만 등록, 플레이에 올리면 플레이 서명 키 지문도 추가해야 함
- **사전은 웹에서 받는다**: 앱은 `foods.json` 사본을 안에 넣어 가지만, 켤 때마다 `WEB_BASE`(GitHub Pages)의 최신 `foods.json`을 받아 Cache Storage `blueberry-foods`에 저장하고 다시 그림(`loadFoodsNative`·`refreshFoodsFromWeb`). 그래서 **식재료 추가는 지금처럼 foods.json·사진을 GitHub에 올리면 앱에도 반영**된다 (앱 다시 심사 필요 없음). 앱 안에 없는 사진은 웹 주소로 한 번 더 받아 봄. 받아 둔 사본이 앱을 만든 시각(`www/app-build.json`)보다 오래됐으면 앱 안 사본을 씀
  - 앱 안·저장해 둔 사본은 오래됐을 수 있어서, 웹에서 새로 받기 전(`foodsFresh` false)에는 `dropMissingFoods`를 하지 않음
  - 사전의 칸 구조를 바꾸는(새 칸을 화면에 그리는) 수정은 코드도 바뀌므로 앱 업데이트(심사)가 필요하다. 칸 구조는 그대로 두고 내용만 늘리는 건 바로 반영
- 앱 안에서는 서비스워커를 쓰지 않는다(`IS_NATIVE_APP`). 폰 뒤로가기는 `@capacitor/app`의 backButton(시트·메뉴 닫기 → 상세에서 이전 → 홈 → 앱 끄기)
- 아이콘은 `android/app/src/main/res/mipmap-*` (일반 = icon-512 축소, 적응형 전경 = icon-maskable-512를 85%로 줄여 흰 바탕), 시작 화면은 크림색 단색(`drawable/splash.xml`)
- **문서 폴더가 iCloud로 동기화돼서** 파일을 빠르게 덮어쓰면 「파일 2.png」 같은 사본이 생기고 빌드가 깨진다 → 빌드 결과물을 iCloud 밖으로 뺐고, `tools/build-android.sh`가 남은 사본을 지운 뒤 빌드함

## 규칙

- **코드를 수정하면 `sw.js`의 `CACHE_NAME` 버전을 반드시 함께 올릴 것.**
  (예: `blueberry-v16` → `blueberry-v17`)
  서비스워커가 cache-first라서, 버전을 올리지 않으면 설치된 앱에 수정 사항이 반영되지 않는다.
  **`foods.json`(사전 데이터)만 고친 경우에도 마찬가지로 올린다.**
- **localStorage 키 `blueberry_items`·`blueberry_deleted`·`blueberry_views`와 Firestore 컬렉션 `blueberry_users`는 이름을 바꾸지 않는다.**
  바꾸면 기존 사용자 데이터를 못 읽는다. Firestore 보안 규칙도 `blueberry_users/{uid}`(본인만 읽기·쓰기) 기준이다.
  식재료 조회수 컬렉션 `blueberry_views/{식재료 id}`(누적)와 `blueberry_views_weekly/{그 주 월요일 YYYY-MM-DD}/foods/{식재료 id}`(주별), 둘 다 `{count}`·누구나 읽기·로그인 없이 1씩만 올리기 — 이름을 바꾸지 않는다.
  보안 규칙 사본은 `firestore.rules` — 규칙을 바꾸면 Firebase 콘솔 › Firestore › 규칙에 사용자가 직접 붙여 넣어야 반영된다

## 사전 데이터 (`foods.json`)

사전 항목은 코드가 아니라 `foods.json`에 있다. 항목 추가·수정은 이 파일만 고친다.

- 필수는 `id`, `name`뿐. 나머지 칸은 비우거나 빼도 화면이 깨지지 않는다 (빈 섹션은 숨김).
- `id`는 영문 슬러그(`blueberry`). 궁합 연결, 바구니 연결(`items[].foodId`), 상세 주소(`#food/{id}`)에 쓰이므로 **한번 정하면 바꾸지 않는다.**
- 영양성분 %는 저장하지 않는다. 최상위 `dailyValues`(식약처 1일 영양성분 기준치)로 계산한다.
  단위는 `energy`=kcal, `sodium`=mg, 나머지 g. 단위가 다르면 %를 표시하지 않는다.
- `highlights[].dv`(기준치 대비 %)만 직접 적는다.

```jsonc
{
  "id": "blueberry",
  "name": "블루베리",
  "aliases": ["블루베리 생과"],          // 바구니 항목 이름이 이 중 하나와 같으면 자동 연결
  "categories": ["과일"],                // 여러 개 가능
  "season": { "months": [6, 7, 8], "note": "국내산 노지 기준" },
  "summary": "한 줄 소개",
  "nutrition": {                         // 100g 기준. 8개 키 중 있는 것만
    "energy": { "value": 57, "unit": "kcal" },
    "carbohydrate": {...}, "sugars": {...}, "fiber": {...},
    "protein": {...}, "fat": {...}, "saturatedFat": {...}, "sodium": { "value": 1, "unit": "mg" }
  },
  "highlights": [{ "nutrient": "비타민 K", "amount": 19.3, "unit": "µg", "dv": 27, "role": "하는 일" }],
  "image":      { "src": "images/blueberry.jpg", "alt": "설명" },       // 사진: 상세 위쪽·오늘의 발견 (크게)
  "icon":       { "src": "images/blueberry-icon.png", "alt": "설명" },  // 배경 없이 오린 그림: 목록 썸네일·요즘 제철 카드 (작게)
  "choosing":   [{ "method": "고르는 방법", "caution": "주의사항" }],              // 「고르는법」 섹션 (label은 선택)
  "storage":    [{ "label": "냉장", "method": "방법", "duration": "기간", "caution": "주의사항" }],  // 「보관 팁」 섹션. 상온·냉장·냉동 등 여러 개
  "howToEat":   [{ "title": "요거트 볼", "body": "간단한 조리법" }],
  "pairings":   [{ "target": "oat", "targetName": "오트밀", "reason": "왜 좋은지",
                   "evidence": "confirmed", "basis": "food", "refs": [1] }],
  "myths":      [{ "claim": "주장", "explanation": "설명",
                   "evidence": "false", "basis": "extract", "refs": [2] }],
  "references": [{ "no": 1, "source": "출처 설명", "url": "https://…" }],
  "checkedAt": "2026-10-11"              // null이면 "아직 검증되지 않은 항목"으로 표시
}
```

- `evidence`(근거 등급): `confirmed` 연구로 확인됨 / `weak` 근거가 약함(동물·세포 실험뿐이거나 사람 연구가 작고 적거나 질이 낮음) / `mixed` 결과가 엇갈림 / `unknown` 밝혀진 바 없음 / `false` 사실과 다름
  - 이 음식으로 직접 한 연구는 없어도 비슷한 음식·조건에서 확인됐으면 `confirmed`로 두고, 설명에 「직접 한 실험은 아니다」를 밝힌다 (예: 빵에 레몬즙 → 고구마에 레몬수). `mixed`는 연구끼리 결론이 다를 때만 쓴다
- 자료 쓰임새: 근거 등급은 논문·공공기관·믿을 만한 기관(대학병원, 학회, 연구기관) 자료로만 매긴다. 전문가의 책·유튜브·개인 블로그는 속설 찾기와 먹는 법 같은 생활 팁에 쓰고, 연구로 확인되면 그때 등급을 붙인다
- `basis`(연구 기준): `food` 식품 기준 / `extract` 추출물 기준. `extract`면 "음식으로 먹는 양에서는 효과가 작을 수 있다"는 안내가 붙는다.
- `pairings[].target`은 다른 항목의 `id`. 사전에 아직 없는 식재료면 `targetName`을 텍스트로 보여준다. 둘 다 있으면 `targetName`을 글자로 보여주고 `target`으로 이동한다 (예: 토마토의 「올리브유」 → `olive` 항목)
- `refs`는 같은 항목의 `references[].no`를 가리킨다 (항목마다 1번부터).
- 분류 목록: 과일 / 채소 / 곡물 / 콩·견과 / 유제품·달걀 / 육류 / 생선·해산물 / 발효식품 / 기타
  (첫 번째 분류가 사진이 없을 때의 배경색을 정한다. 색은 `index.html`의 `CATEGORY_TINT`)
- `image`·`icon`의 `src`는 상대 경로(예: `images/blueberry.jpg`) 또는 https 주소. 자리에 맞는 게 없으면 다른 하나로 대신하고, 둘 다 없거나 못 불러오면 분류 색 + 첫 글자.
  사진은 받은 비율 그대로(자르지 않음) 가로 1200px 이하 jpg, 아이콘은 배경 투명 png 400px 정도로 줄여서 `images/`에 넣는다.
- 영양성분·두드러지는 영양소를 뺀 섹션은 접히는 카드(`foldSection`): 처음엔 요약만, 누르면 자세히. 참고한 자료는 요약 없이 제목만
- 상세 화면 섹션 순서와 이름은 고정: 영양성분 / 두드러지는 영양소 / 고르는법 / 보관 팁 / 먹는 법 / 잘 어울리는 음식 / 속설 / 참고한 자료

## 바구니 항목 (`items`, localStorage + Firestore)

`{ id, name, cat, memo, lastEaten, foodId?, nutri?, updatedAt? }`
- `updatedAt`: 항목을 만들거나 바꾼 시각. **항목을 바꾸는 코드는 반드시 이 값도 갱신**해야 기기끼리 합칠 때 반영된다. 지울 땐 `removeItem(id)`를 써서 「지웠음」 기록(`deleted`, localStorage `blueberry_deleted`)을 남긴다
- 동기화는 덮어쓰기가 아니라 `mergeItems`로 합친다. 저장된 목록이 아예 없을 때만 예시(`seedData`)를 만든다. 예시는 사전에 있고 검증을 마친 항목만 넣는다. 예시 id는 `seed-{사전 id}`로 고정. `updatedAt`도 없고 `seed-` id도 아닌 항목은 옛 예시로 보고 `dropOldSeeds`가 걸러낸다
- `foodId`가 있으면 사전에서 정보를 읽어서 보여준다 (복사하지 않음).
- 사전에서 항목을 빼면, 그 `foodId`에 연결된 바구니 항목도 자동으로 지운다 (`dropMissingFoods`, 사전을 못 불러왔을 땐 건너뜀)
- 같은 `foodId`에 연결된 항목은 하나로 합친다 (`mergeSameFood`: 사전 이름으로 남기고 메모는 이어 붙임). 직접 추가할 때도 이름이 사전 별칭이고 이미 담겨 있으면 새로 만들지 않는다 (예: 「귀리」가 있으면 「오트밀」은 안 담김)
- `nutri`({kcal,key,note})는 사전과 연결 안 된 직접 입력 항목용. 예전 버전 앱 호환을 위해 지우지 않는다.

## 메뉴 구조

- 하단 탭: 홈 · 사전 · 바구니 · 설정(view-settings, 계정 포함, 맨 아래 「앱 정보」에 의료 안내·근거 등급 설명). 식재료 상세 맨 아래에도 의료 안내(`MEDICAL_NOTE`). 「오늘 뭐 먹지?」(view-pick, 예전 뽑기)는 사이드 메뉴에서만 들어감
- 사이드 메뉴 항목은 `MENU` 배열에서만 정의 (`id`, `label`, `icon`, `go:{tab, filter}`, `children`, `show`). 데이터·화면이 없는 메뉴는 넣지 않는다 — 데이터가 생길 메뉴는 `show` 함수로 감춰 둔다 (예: 「음식·레시피」는 `kind:"dish"` 항목이 생기면 저절로 보임)
- 사전 필터 `dictFilter`: `{type:"all"}` / `{type:"cat", cat}` / `{type:"season", month}` / `{type:"viewed"}`(인기 = 이 기기에서 많이 본 순)
- 사전 목록은 ㄱㄴㄷ 순(`byName`, 「인기」만 많이 본 순). 사전·바구니 탭 맨 위에 검색창: 사전은 지금 고른 칩 안에서 홈 검색과 같은 방식(이름 → 영양소 → 소개, `searchInDict`), 바구니는 이름·메모·연결된 사전 이름·다른 이름(`matchBasket`)
- 완성 음식은 사전 항목에 `"kind": "dish"`, `"cuisine": "한식"|"양식"|"중식"|"일식"|"간식·디저트"` (잠정). 「음식·레시피」(view-dishes)에 보이고 식재료 목록에선 빠짐

## 홈 화면

- 「오늘의 발견」: 날짜로 정해지는 **검증 완료(`checkedAt`) 항목** 최대 3개 (하루 동안 같음)
- 「요즘 제철」: `season.months`에 이번 달이 들어 있는 항목만. 없으면 안내 문구
- 「인기 식재료」: **앱 이용자 전체**가 **최근 7일쯤** 상세 화면을 연 횟수 순 10위까지 (로그인 없이도 셈, 같은 기기·같은 식재료는 하루 한 번 — `blueberry_views_sent`). 점수 = 이번 주 + 지난주 × 이번 주에 남은 날 비율 (주별 컬렉션에서 각각 많이 본 순 20개). 최근 기록이 없으면 누적(`blueberry_views`), 그것도 못 받으면 이 기기 기록(localStorage `blueberry_views`)으로 대신. 계산한 점수는 `blueberry_popular`에 저장해 둠. 사전 「인기」 칩도 같은 기준, 5개씩 한 장으로 옆으로 넘김(`POPULAR_MAX`·`POPULAR_PAGE`, 아래 점은 `pagerDots`). 기록이 없으면 「사전 둘러보기」로 사전 앞쪽 10개
- 검색(홈): 이름·별칭 → 영양소 → 분류·소개 순. 영양소는 `highlights[].nutrient`에서 찾고 검증된 항목 먼저, 그다음 기준치 %(`dv`) 높은 순. 흔한 다른 이름은 `NUTRIENT_SYNONYMS`로 묶음(철분→철, 리보플라빈→비타민B2 등). 그래서 **영양소 이름은 highlights에 적어야 검색에 걸린다**
- 디자인 색·간격은 `index.html` 맨 위 `:root` 변수에 모여 있음 (딥퍼플 `--primary` #514568, 크림 `--bg` #FAF8F4)
