// 블루베리 로그인 서버 (Firebase Cloud Functions, 서울 리전)
// Firebase는 카카오 로그인을 기본으로 지원하지 않아서, 이 함수가 중간에서
//   ① 카카오에게 「이 토큰이 정말 블루베리 앱에서 로그인한 사람 것인지」 확인하고
//   ② 그 사람의 카카오 회원번호로 Firebase 출입증(커스텀 토큰)을 만들어 돌려줌
// 앱은 받은 출입증으로 signInWithCustomToken → 그다음은 구글 로그인과 똑같이 바구니 동기화
//
// 들어오는 요청 (POST, JSON) — 둘 중 하나
//   웹:  { code, redirectUri }   카카오 로그인 창에서 돌아올 때 받은 인증 코드
//   앱:  { accessToken }         안드로이드 카카오 SDK로 받은 토큰
// 돌려주는 값: { token, name }
//
// 비밀값 2개 (사용자가 터미널에서 직접 넣음, Claude는 값을 모름)
//   KAKAO_CLIENT_SECRET  카카오 개발자 › 플랫폼 키 › REST API 키 › 클라이언트 시크릿(카카오 로그인)
//   KAKAO_ADMIN_KEY      카카오 개발자 › 앱 › 어드민 키 (계정 삭제 때 카카오 연결 끊기에 씀)
//   넣는 법: npx firebase functions:secrets:set KAKAO_CLIENT_SECRET  (ADMIN_KEY도 같은 식)
const { onRequest } = require("firebase-functions/v2/https");
const { defineSecret } = require("firebase-functions/params");
const { initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getFirestore } = require("firebase-admin/firestore");

initializeApp();

const KAKAO_CLIENT_SECRET = defineSecret("KAKAO_CLIENT_SECRET");
const KAKAO_ADMIN_KEY = defineSecret("KAKAO_ADMIN_KEY");
const KAKAO_APP_ID = 1681487;                              // 카카오 개발자 사이트의 블루베리 앱 ID — 다른 앱의 토큰은 거절
const KAKAO_REST_KEY = "9f8cec76098ea0a3daef869d9d704527";  // = client_id. 로그인 주소에 그대로 드러나는 공개값
const REDIRECTS = ["https://lyusu12.github.io/blueberry/", "http://localhost:8765/"];
const CORS = ["https://lyusu12.github.io", "http://localhost:8765", "https://localhost"];  // https://localhost = 안드로이드 앱

exports.kakaoLogin = onRequest({
  region: "asia-northeast3",
  secrets: [KAKAO_CLIENT_SECRET],
  cors: CORS,
  maxInstances: 2,        // 누가 마구 불러도 동시에 2개까지만 → 요금 폭주 방지
  memory: "256MiB",
  timeoutSeconds: 15,
}, async (req, res) => {
  try {
    if (req.method !== "POST") return res.status(405).json({ error: "POST만 받아요" });
    const body = req.body || {};
    let accessToken = typeof body.accessToken === "string" ? body.accessToken : null;

    // 웹: 인증 코드 → 카카오 토큰으로 바꾸기
    if (!accessToken && typeof body.code === "string") {
      if (!REDIRECTS.includes(body.redirectUri)) return res.status(400).json({ error: "돌아올 주소가 등록된 게 아니에요" });
      const r = await fetch("https://kauth.kakao.com/oauth/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded;charset=utf-8" },
        body: new URLSearchParams({
          grant_type: "authorization_code",
          client_id: KAKAO_REST_KEY,
          redirect_uri: body.redirectUri,
          code: body.code.slice(0, 500),
          client_secret: KAKAO_CLIENT_SECRET.value(),
        }),
      });
      const t = await r.json();
      if (!r.ok || !t.access_token) { console.warn("카카오 토큰 교환 실패", t.error, t.error_code); return res.status(401).json({ error: "카카오 로그인을 확인하지 못했어요" }); }
      accessToken = t.access_token;
    }
    if (!accessToken || accessToken.length > 2000) return res.status(400).json({ error: "로그인 정보가 없어요" });

    // 이 토큰이 블루베리 앱 것인지 확인 (다른 카카오 앱에서 받은 토큰으로 들어오는 것을 막음)
    const auth = { Authorization: "Bearer " + accessToken };
    const infoRes = await fetch("https://kapi.kakao.com/v1/user/access_token_info", { headers: auth });
    const info = await infoRes.json();
    if (!infoRes.ok || info.app_id !== KAKAO_APP_ID || !info.id) return res.status(401).json({ error: "블루베리 앱의 카카오 로그인이 아니에요" });

    // 닉네임 (선택 동의라 없을 수 있음)
    let name = "";
    try {
      const me = await (await fetch("https://kapi.kakao.com/v2/user/me", { headers: auth })).json();
      name = (me.kakao_account && me.kakao_account.profile && me.kakao_account.profile.nickname)
        || (me.properties && me.properties.nickname) || "";
    } catch (e) { /* 닉네임 없이 진행 */ }

    const uid = "kakao:" + info.id;
    try {
      await getAuth().updateUser(uid, name ? { displayName: name } : {});
    } catch (e) {
      if (e.code !== "auth/user-not-found") throw e;
      await getAuth().createUser(name ? { uid, displayName: name } : { uid });
    }
    const token = await getAuth().createCustomToken(uid, { provider: "kakao" });
    return res.json({ token, name });
  } catch (e) {
    console.error("카카오 로그인 처리 오류", e);
    return res.status(500).json({ error: "잠시 뒤 다시 시도해주세요", code: e && e.code || "" });  // code: 원인 찾기용 (예: auth/insufficient-permission)
  }
});

// 카카오로 로그인한 사람의 계정 삭제 (구글 로그인은 앱에서 바로 지움)
// 카카오 로그인은 「다시 로그인해서 본인 확인」을 웹에서 하기 번거로워서, 서버가 로그인 출입증(ID 토큰)을 확인한 뒤 지움
//   클라우드 바구니 기록(blueberry_users/{uid}) → 카카오 연결 끊기 → Firebase 계정 순서
// 들어오는 요청: POST, 헤더 Authorization: Bearer {Firebase ID 토큰}
exports.deleteAccount = onRequest({
  region: "asia-northeast3",
  secrets: [KAKAO_ADMIN_KEY],
  cors: CORS,
  maxInstances: 2,
  memory: "256MiB",
  timeoutSeconds: 20,
}, async (req, res) => {
  try {
    if (req.method !== "POST") return res.status(405).json({ error: "POST만 받아요" });
    const m = /^Bearer (.+)$/.exec(req.get("Authorization") || "");
    if (!m) return res.status(401).json({ error: "로그인 정보가 없어요" });
    const decoded = await getAuth().verifyIdToken(m[1], true);
    // 출입증을 받은 지 오래됐으면 거절 (앱이 방금 새로 받아서 보냄)
    if (Date.now() / 1000 - decoded.iat > 5 * 60) return res.status(401).json({ error: "다시 시도해주세요" });
    const uid = decoded.uid;
    if (!uid.startsWith("kakao:")) return res.status(400).json({ error: "카카오 계정만 여기서 지워요" });
    await getFirestore().doc("blueberry_users/" + uid).delete();
    try {
      await fetch("https://kapi.kakao.com/v1/user/unlink", {
        method: "POST",
        headers: { Authorization: "KakaoAK " + KAKAO_ADMIN_KEY.value(), "Content-Type": "application/x-www-form-urlencoded;charset=utf-8" },
        body: new URLSearchParams({ target_id_type: "user_id", target_id: uid.slice("kakao:".length) }),
      });
    } catch (e) { console.warn("카카오 연결 끊기 실패 (계정은 계속 지움)", e); }
    await getAuth().deleteUser(uid);
    return res.json({ ok: true });
  } catch (e) {
    console.error("계정 삭제 오류", e);
    return res.status(500).json({ error: "잠시 뒤 다시 시도해주세요" });
  }
});
