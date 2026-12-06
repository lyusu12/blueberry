package io.github.lyusu12.blueberry;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(KakaoLoginPlugin.class);  // 카카오 로그인 (웹 코드에서 Capacitor.Plugins.KakaoLogin)
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }
}
