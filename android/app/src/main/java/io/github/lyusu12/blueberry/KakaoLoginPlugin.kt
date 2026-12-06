package io.github.lyusu12.blueberry

import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.kakao.sdk.auth.model.OAuthToken
import com.kakao.sdk.common.KakaoSdk
import com.kakao.sdk.common.model.ClientError
import com.kakao.sdk.common.model.ClientErrorCause
import com.kakao.sdk.user.UserApiClient

/**
 * 카카오 로그인 (안드로이드 앱 전용). 웹 코드에서 Capacitor.Plugins.KakaoLogin.login() / logout()
 * 카카오톡 앱이 있으면 카카오톡으로, 없으면 카카오 계정(웹 화면)으로 로그인하고 토큰(accessToken)을 돌려줌.
 * 토큰 확인과 Firebase 로그인은 서버(functions/index.js kakaoLogin)가 함.
 */
@CapacitorPlugin(name = "KakaoLogin")
class KakaoLoginPlugin : Plugin() {

    override fun load() {
        // 네이티브 앱 키 — 앱 안에 들어가는 공개값 (카카오 개발자 › 플랫폼 키)
        KakaoSdk.init(context, "6165560271c332c081a5abd2c936c14b")
    }

    @PluginMethod
    fun login(call: PluginCall) {
        val client = UserApiClient.instance
        val done: (OAuthToken?, Throwable?) -> Unit = { token, error ->
            when {
                token != null -> call.resolve(JSObject().put("accessToken", token.accessToken))
                error is ClientError && error.reason == ClientErrorCause.Cancelled -> call.reject("cancelled", "cancel")
                else -> call.reject(error?.message ?: "카카오 로그인 실패", "error")
            }
        }
        val act = activity
        if (client.isKakaoTalkLoginAvailable(act)) {
            client.loginWithKakaoTalk(act) { token, error ->
                // 카카오톡에서 사용자가 취소한 게 아니면(카카오톡에 연결된 계정이 없는 등) 카카오 계정으로 다시 시도
                if (error != null && !(error is ClientError && error.reason == ClientErrorCause.Cancelled)) {
                    client.loginWithKakaoAccount(act, callback = done)
                } else done(token, error)
            }
        } else {
            client.loginWithKakaoAccount(act, callback = done)
        }
    }

    @PluginMethod
    fun logout(call: PluginCall) {
        UserApiClient.instance.logout { call.resolve() }
    }
}
