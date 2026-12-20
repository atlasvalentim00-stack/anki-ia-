package app.revisaonoite;

import android.Manifest;
import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.widget.Toast;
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
        String k = getIntent().getStringExtra("k");
        web.loadUrl("file:///android_asset/index.html" + (k != null ? "#k=" + Uri.encode(k) : ""));
        pedirPermissao();
    }

    private void pedirPermissao() {
        if (Build.VERSION.SDK_INT >= 33
                && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 1);
        }
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        setIntent(i);
        String k = i.getStringExtra("k");
        if (k != null && k.matches("[A-Z]+:[0-9]+")) {
            web.evaluateJavascript("window.__abrirBizu && window.__abrirBizu('" + k + "')", null);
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
        public void salvarBizus(String json) {
            Lembrete.salvarBizus(getApplicationContext(), json);
        }

        @JavascriptInterface
        public void copiar(String t) {
            runOnUiThread(() -> {
                ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                cm.setPrimaryClip(ClipData.newPlainText("backup", t));
                Toast.makeText(MainActivity.this, "Copiado", Toast.LENGTH_SHORT).show();
            });
        }

        @JavascriptInterface
        public void compartilhar(String t) {
            runOnUiThread(() -> {
                Intent s = new Intent(Intent.ACTION_SEND);
                s.setType("text/plain");
                s.putExtra(Intent.EXTRA_TEXT, t);
                startActivity(Intent.createChooser(s, "Salvar backup"));
            });
        }

        @JavascriptInterface
        public void testar() {
            runOnUiThread(() -> pedirPermissao());
            Lembrete.notificar(getApplicationContext());
        }
    }
}
