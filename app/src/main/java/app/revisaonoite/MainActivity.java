package app.revisaonoite;

import android.Manifest;
import android.app.Activity;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

public class MainActivity extends Activity {
    private WebView web;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().setStatusBarColor(0xFF0F1320);
        getWindow().setNavigationBarColor(0xFF0B0E19);
        web = new WebView(this);
        web.setBackgroundColor(0xFF0F1320);
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setSupportZoom(false);
        web.addJavascriptInterface(new Ponte(), "Android");
        web.setWebViewClient(new WebViewClient());
        web.loadUrl("file:///android_asset/index.html");
        pedirPermissao();
    }

    private void pedirPermissao() {
        if (Build.VERSION.SDK_INT >= 33
                && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 1);
        }
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("window.__voltar ? window.__voltar() : false", v -> {
            if (!"true".equals(v)) finish();
        });
    }

    private class Ponte {
        @JavascriptInterface
        public void agendar(boolean on, int h, int m) {
            Lembrete.agendar(getApplicationContext(), on, h, m);
        }

        @JavascriptInterface
        public void testar() {
            runOnUiThread(() -> pedirPermissao());
            Lembrete.notificar(getApplicationContext());
        }
    }
}
