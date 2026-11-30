package app.ankivoz;

import android.Manifest;
import android.app.Activity;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.media.AudioAttributes;
import android.media.AudioFormat;
import android.media.AudioTrack;
import android.database.Cursor;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.DataInputStream;
import java.io.DataOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.Iterator;
import java.util.Locale;
import java.util.Set;

public class MainActivity extends Activity {
    private static final String AUTH = "content://com.ichi2.anki.flashcards";
    private static final String ANKI_PERM = "com.ichi2.anki.permission.READ_WRITE_DATABASE";

    private WebView web;
    private TextToSpeech tts;
    private boolean ttsReady = false;
    private SpeechRecognizer sr;
    private SharedPreferences prefs;
    private volatile AudioTrack track;
    private volatile int activeAiId = -1;
    private volatile int playGen = 0;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        prefs = getSharedPreferences("ankivoz", Context.MODE_PRIVATE);

        web = new WebView(this);
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        web.setWebViewClient(new WebViewClient());
        web.addJavascriptInterface(new Bridge(), "Android");

        tts = new TextToSpeech(this, status -> {
            if (status == TextToSpeech.SUCCESS) {
                tts.setLanguage(new Locale("pt", "BR"));
                applyVoice();
                tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                    @Override public void onStart(String id) { }
                    @Override public void onDone(String id) { js("__tts(" + id + ")"); }
                    @Override public void onError(String id) { js("__tts(" + id + ")"); }
                    @Override public void onStop(String id, boolean interrupted) { js("__tts(" + id + ")"); }
                });
                ttsReady = true;
            }
        });

        web.loadUrl("file:///android_asset/index.html");
    }

    @Override
    protected void onDestroy() {
        if (tts != null) { tts.stop(); tts.shutdown(); }
        if (sr != null) { sr.destroy(); }
        super.onDestroy();
    }

    @Override
    public void onBackPressed() {
        js("window.__back&&window.__back()");
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] res) {
        js("__perm(" + hasAnki() + "," + hasMic() + ")");
    }

    private boolean hasAnki() {
        return checkSelfPermission(ANKI_PERM) == PackageManager.PERMISSION_GRANTED;
    }

    private java.util.List<Voice> ptVoices() {
        java.util.List<Voice> out = new ArrayList<>();
        try {
            Set<Voice> all = tts.getVoices();
            if (all != null) {
                for (Voice v : all) {
                    if ("por".equals(v.getLocale().getISO3Language()) && "BR".equals(v.getLocale().getCountry())) out.add(v);
                }
            }
        } catch (Exception e) { }
        java.util.Collections.sort(out, (a, b) -> {
            int na = a.isNetworkConnectionRequired() ? 1 : 0, nb = b.isNetworkConnectionRequired() ? 1 : 0;
            if (na != nb) return na - nb;
            return b.getQuality() - a.getQuality();
        });
        return out;
    }

    private void applyVoice() {
        try {
            String saved = prefs.getString("voice", "");
            Voice pick = null;
            java.util.List<Voice> l = ptVoices();
            for (Voice v : l) if (v.getName().equals(saved)) pick = v;
            if (pick == null && !l.isEmpty()) pick = l.get(0);
            if (pick != null) tts.setVoice(pick);
            tts.setSpeechRate(1.0f);
            tts.setPitch(0.93f);
        } catch (Exception e) { }
    }

    private void stopAi() {
        playGen++;
        AudioTrack tr = track;
        track = null;
        if (tr != null) {
            try { tr.stop(); } catch (Exception e) { }
            try { tr.release(); } catch (Exception e) { }
        }
        int id = activeAiId;
        activeAiId = -1;
        if (id >= 0) js("__tts(" + id + ")");
    }

    private File cacheFile(String text, String model, String voice) throws Exception {
        java.security.MessageDigest md = java.security.MessageDigest.getInstance("SHA-1");
        byte[] h = md.digest(("v2|" + model + "|" + voice + "|" + text).getBytes("UTF-8"));
        StringBuilder sb = new StringBuilder();
        for (byte b : h) sb.append(String.format("%02x", b));
        File dir = new File(getCacheDir(), "voz");
        if (!dir.exists()) dir.mkdirs();
        return new File(dir, sb + ".pcm");
    }

    /** Devolve {byte[] pcm, Integer rate} ou null. Usa o cache; se faltar e houver internet, pede ao Gemini. */
    private Object[] loadOrFetchVoice(String text, String key, String model, String voice, boolean allowNet) {
        try {
            String lk = cacheFile(text, model, voice).getName().intern();
            synchronized (lk) { return loadOrFetchVoice0(text, key, model, voice, allowNet); }
        } catch (Exception e) { return null; }
    }

    private Object[] loadOrFetchVoice0(String text, String key, String model, String voice, boolean allowNet) {
        try {
            File f = cacheFile(text, model, voice);
            if (f.exists()) {
                try (DataInputStream in = new DataInputStream(new FileInputStream(f))) {
                    int rate = in.readInt();
                    byte[] pcm = new byte[(int) f.length() - 4];
                    in.readFully(pcm);
                    return new Object[]{pcm, rate};
                }
            }
            if (!allowNet || key == null || key.isEmpty() || !isOnline()) return null;
            JSONObject body = new JSONObject();
            String prompt = "Fale em português do Brasil como o J.A.R.V.I.S., o assistente de IA do Homem de Ferro: voz masculina grave, calma, elegante e polida, ritmo pausado, confiança tranquila e um leve toque de sofisticação britânica, sem soar robótico. Diga: " + text;
            body.put("contents", new JSONArray().put(new JSONObject().put("parts", new JSONArray().put(new JSONObject().put("text", prompt)))));
            body.put("generationConfig", new JSONObject()
                    .put("responseModalities", new JSONArray().put("AUDIO"))
                    .put("speechConfig", new JSONObject().put("voiceConfig", new JSONObject()
                            .put("prebuiltVoiceConfig", new JSONObject().put("voiceName", voice)))));
            HttpURLConnection h = (HttpURLConnection) new URL("https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent").openConnection();
            h.setRequestMethod("POST");
            h.setConnectTimeout(12000);
            h.setReadTimeout(30000);
            h.setRequestProperty("content-type", "application/json");
            h.setRequestProperty("x-goog-api-key", key);
            h.setDoOutput(true);
            try (OutputStream o = h.getOutputStream()) { o.write(body.toString().getBytes("UTF-8")); }
            if (h.getResponseCode() != 200) return null;
            JSONObject r = new JSONObject(read(h.getInputStream()));
            JSONObject part = r.getJSONArray("candidates").getJSONObject(0).getJSONObject("content").getJSONArray("parts").getJSONObject(0);
            JSONObject inl = part.has("inlineData") ? part.getJSONObject("inlineData") : part.getJSONObject("inline_data");
            String mime = inl.optString("mimeType", inl.optString("mime_type", ""));
            int rate = 24000;
            java.util.regex.Matcher m = java.util.regex.Pattern.compile("rate=(\\d+)").matcher(mime);
            if (m.find()) rate = Integer.parseInt(m.group(1));
            byte[] pcm = android.util.Base64.decode(inl.getString("data"), android.util.Base64.DEFAULT);
            try (DataOutputStream out = new DataOutputStream(new FileOutputStream(f))) {
                out.writeInt(rate);
                out.write(pcm);
            }
            return new Object[]{pcm, rate};
        } catch (Exception e) {
            return null;
        }
    }

    private void playPcm(byte[] pcm, int rate, int id, int gen) {
        try {
            AudioTrack tr = new AudioTrack.Builder()
                    .setAudioAttributes(new AudioAttributes.Builder()
                            .setUsage(AudioAttributes.USAGE_MEDIA)
                            .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
                    .setAudioFormat(new AudioFormat.Builder()
                            .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                            .setSampleRate(rate)
                            .setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build())
                    .setBufferSizeInBytes(pcm.length)
                    .setTransferMode(AudioTrack.MODE_STATIC).build();
            tr.write(pcm, 0, pcm.length);
            if (gen != playGen) { tr.release(); return; }
            track = tr;
            tr.play();
            long ms = (long) (pcm.length / 2.0 / rate * 1000.0) + 150;
            long end = System.currentTimeMillis() + ms;
            int win = Math.max(1, rate / 25);
            while (System.currentTimeMillis() < end && gen == playGen) {
                try {
                    int fr = tr.getPlaybackHeadPosition();
                    long sum = 0; int n = 0;
                    for (int k = fr; k < fr + win && k * 2 + 1 < pcm.length; k++) {
                        int v = (short) ((pcm[k * 2] & 0xff) | (pcm[k * 2 + 1] << 8));
                        sum += (long) v * v; n++;
                    }
                    double lv = n > 0 ? Math.sqrt(sum / (double) n) / 32768.0 : 0;
                    js("__lvl(" + String.format(java.util.Locale.US, "%.3f", Math.min(1.0, lv * 5.0)) + ")");
                } catch (Exception e) { }
                Thread.sleep(40);
            }
            js("__lvl(0)");
            if (gen == playGen) {
                track = null;
                try { tr.stop(); } catch (Exception e) { }
                try { tr.release(); } catch (Exception e) { }
                activeAiId = -1;
                js("__tts(" + id + ")");
            }
        } catch (Exception e) {
            if (gen == playGen) { activeAiId = -1; js("__tts(" + id + ")"); }
        }
    }

    private boolean isOnline() {
        try {
            ConnectivityManager cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
            Network n = cm.getActiveNetwork();
            if (n == null) return false;
            NetworkCapabilities c = cm.getNetworkCapabilities(n);
            return c != null && c.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
                    && c.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED);
        } catch (Exception e) {
            return false;
        }
    }

    private boolean hasMic() {
        return checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED;
    }

    private void js(final String code) {
        runOnUiThread(() -> {
            if (web != null) web.evaluateJavascript(code, null);
        });
    }

    private static String read(InputStream is) throws Exception {
        ByteArrayOutputStream bo = new ByteArrayOutputStream();
        byte[] buf = new byte[4096];
        int n;
        while ((n = is.read(buf)) > 0) bo.write(buf, 0, n);
        return bo.toString("UTF-8");
    }

    private class Bridge {
        @JavascriptInterface
        public boolean hasPerms() { return hasAnki() && hasMic(); }

        @JavascriptInterface
        public void requestPerms() {
            runOnUiThread(() -> requestPermissions(new String[]{ANKI_PERM, Manifest.permission.RECORD_AUDIO}, 1));
        }

        @JavascriptInterface
        public String decks() {
            JSONArray arr = new JSONArray();
            try (Cursor c = getContentResolver().query(Uri.parse(AUTH + "/decks"), null, null, null, null)) {
                if (c == null) return "ERR:sem resposta do AnkiDroid";
                int iId = c.getColumnIndexOrThrow("deck_id");
                int iName = c.getColumnIndexOrThrow("deck_name");
                int iCnt = c.getColumnIndex("deck_count");
                while (c.moveToNext()) {
                    JSONObject o = new JSONObject();
                    o.put("id", String.valueOf(c.getLong(iId)));
                    o.put("name", c.getString(iName));
                    o.put("counts", iCnt >= 0 ? c.getString(iCnt) : "[]");
                    arr.put(o);
                }
            } catch (Exception e) {
                return "ERR:" + e;
            }
            return arr.toString();
        }

        /** Próximo card a estudar no deck, ignorando os pulados ("noteId:ord,..."). "" se não há. */
        @JavascriptInterface
        public String next(String deckId, String skip) {
            Set<String> skipped = new HashSet<>();
            if (skip != null && !skip.isEmpty()) {
                for (String x : skip.split(",")) skipped.add(x);
            }
            try {
                long noteId = -1;
                int ord = 0, buttons = 4;
                try (Cursor c = getContentResolver().query(Uri.parse(AUTH + "/schedule"), null,
                        "limit=?, deckID=?", new String[]{"30", deckId}, null)) {
                    if (c == null) return "ERR:sem resposta do AnkiDroid";
                    int iN = c.getColumnIndexOrThrow("note_id");
                    int iO = c.getColumnIndexOrThrow("ord");
                    int iB = c.getColumnIndex("button_count");
                    while (c.moveToNext()) {
                        long n = c.getLong(iN);
                        int o = c.getInt(iO);
                        if (skipped.contains(n + ":" + o)) continue;
                        noteId = n;
                        ord = o;
                        buttons = iB >= 0 ? c.getInt(iB) : 4;
                        break;
                    }
                }
                if (noteId < 0) return "";

                String flds = "";
                long mid = -1;
                try (Cursor c = getContentResolver().query(Uri.parse(AUTH + "/notes/" + noteId), null, null, null, null)) {
                    if (c != null && c.moveToFirst()) {
                        flds = c.getString(c.getColumnIndexOrThrow("flds"));
                        mid = c.getLong(c.getColumnIndexOrThrow("mid"));
                    }
                }
                String[] values = flds.split("\u001f", -1);
                String[] names = new String[0];
                try (Cursor c = getContentResolver().query(Uri.parse(AUTH + "/models/" + mid), null, null, null, null)) {
                    if (c != null && c.moveToFirst()) {
                        int iF = c.getColumnIndex("field_names");
                        if (iF >= 0) names = c.getString(iF).split("\u001f", -1);
                    }
                }
                String front = "", key = "", back = "", schema = "";
                boolean fF = false, fB = false;
                for (int i = 0; i < values.length; i++) {
                    String nm = i < names.length ? names[i].trim().toLowerCase(Locale.ROOT) : "";
                    if (nm.equals("frente") || nm.equals("front")) { front = values[i]; fF = true; }
                    else if (nm.equals("verso") || nm.equals("back")) { back = values[i]; fB = true; }
                    else if (nm.equals("tipo") || nm.equals("gabarito")) { key = values[i]; }
                    else if (nm.equals("esquema") || nm.equals("schema")) { schema = values[i]; }
                }
                if (!fF && values.length > 0) front = values[0];
                if (!fB && values.length > 1) back = values[values.length - 1];

                JSONObject o = new JSONObject();
                o.put("noteId", String.valueOf(noteId));
                o.put("ord", ord);
                o.put("buttons", buttons);
                o.put("front", front);
                o.put("key", key);
                o.put("back", back);
                o.put("schema", schema);
                return o.toString();
            } catch (Exception e) {
                return "ERR:" + e;
            }
        }

        @JavascriptInterface
        public boolean answer(String noteId, int ord, int ease, long timeMs) {
            try {
                ContentValues v = new ContentValues();
                v.put("note_id", Long.parseLong(noteId));
                v.put("ord", ord);
                v.put("answer_ease", ease);
                v.put("time_taken", timeMs);
                return getContentResolver().update(Uri.parse(AUTH + "/schedule"), v, null, null) > 0;
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public void speak(final String text, final int id) {
            stopAi();
            if (!ttsReady) { js("__tts(" + id + ")"); return; }
            runOnUiThread(() -> tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, String.valueOf(id)));
        }

        @JavascriptInterface
        public void stopSpeaking() {
            stopAi();
            runOnUiThread(() -> { if (tts != null) tts.stop(); });
        }

        @JavascriptInterface
        public void listen() {
            runOnUiThread(() -> {
                if (!hasMic()) { js("__sr('error','9')"); return; }
                if (!SpeechRecognizer.isRecognitionAvailable(MainActivity.this)) { js("__sr('error','unavailable')"); return; }
                if (sr != null) sr.destroy();
                sr = SpeechRecognizer.createSpeechRecognizer(MainActivity.this);
                sr.setRecognitionListener(new RecognitionListener() {
                    @Override public void onReadyForSpeech(Bundle p) { }
                    @Override public void onBeginningOfSpeech() { }
                    @Override public void onRmsChanged(float v) { }
                    @Override public void onBufferReceived(byte[] b) { }
                    @Override public void onEndOfSpeech() { }
                    @Override public void onEvent(int t, Bundle b) { }
                    @Override public void onError(int e) { js("__sr('error','" + e + "')"); }
                    @Override public void onPartialResults(Bundle b) {
                        ArrayList<String> l = b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                        if (l != null && !l.isEmpty()) js("__sr('partial'," + JSONObject.quote(l.get(0)) + ")");
                    }
                    @Override public void onResults(Bundle b) {
                        ArrayList<String> l = b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                        String t = (l != null && !l.isEmpty()) ? l.get(0) : "";
                        js("__sr('final'," + JSONObject.quote(t) + ")");
                    }
                });
                Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "pt-BR");
                i.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
                i.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
                i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 2500L);
                i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS, 2500L);
                if (!isOnline()) i.putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true);
                sr.startListening(i);
            });
        }

        @JavascriptInterface
        public void stopListening() {
            runOnUiThread(() -> { if (sr != null) sr.stopListening(); });
        }

        @JavascriptInterface
        public void cancelListening() {
            runOnUiThread(() -> { if (sr != null) sr.cancel(); });
        }

        @JavascriptInterface
        public String voices() {
            JSONArray arr = new JSONArray();
            try {
                String saved = prefs.getString("voice", "");
                String cur = tts.getVoice() == null ? "" : tts.getVoice().getName();
                int i = 0;
                for (Voice v : ptVoices()) {
                    i++;
                    JSONObject o = new JSONObject();
                    o.put("name", v.getName());
                    o.put("label", "Voz " + i + " (" + (v.isNetworkConnectionRequired() ? "precisa de internet" : "offline") + (v.getQuality() >= 400 ? ", alta qualidade" : "") + ")");
                    o.put("selected", v.getName().equals(saved.isEmpty() ? cur : saved));
                    arr.put(o);
                }
            } catch (Exception e) { }
            return arr.toString();
        }

        @JavascriptInterface
        public void setVoice(final String name) {
            prefs.edit().putString("voice", name == null ? "" : name).apply();
            runOnUiThread(() -> applyVoice());
        }

        /** Fala com a voz natural do Gemini (com cache). Sem rede e sem cache, cai na voz do aparelho. */
        @JavascriptInterface
        public void speakAI(final int id, final String text, final String key, final String model, final String voice) {
            stopAi();
            runOnUiThread(() -> { if (tts != null) tts.stop(); });
            final int gen = playGen;
            activeAiId = id;
            new Thread(() -> {
                Object[] r = loadOrFetchVoice(text, key, model, voice, true);
                if (gen != playGen) return;
                if (r == null) {
                    activeAiId = -1;
                    runOnUiThread(() -> {
                        if (ttsReady) tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, String.valueOf(id));
                        else js("__tts(" + id + ")");
                    });
                    return;
                }
                playPcm((byte[]) r[0], (Integer) r[1], id, gen);
            }).start();
        }

        /** Baixa a voz de uma frase em segundo plano para tocar sem atraso depois. */
        @JavascriptInterface
        public void prefetchAI(final String text, final String key, final String model, final String voice) {
            new Thread(() -> loadOrFetchVoice(text, key, model, voice, true)).start();
        }

        @JavascriptInterface
        public boolean online() { return isOnline(); }

        /** POST genérico para as APIs de IA. Responde via __http(id, status, corpo). */
        @JavascriptInterface
        public void post(final int id, final String url, final String headersJson, final String body) {
            new Thread(() -> {
                try {
                    HttpURLConnection h = (HttpURLConnection) new URL(url).openConnection();
                    h.setRequestMethod("POST");
                    h.setConnectTimeout(12000);
                    h.setReadTimeout(30000);
                    JSONObject hd = new JSONObject(headersJson);
                    Iterator<String> it = hd.keys();
                    while (it.hasNext()) {
                        String k = it.next();
                        h.setRequestProperty(k, hd.getString(k));
                    }
                    h.setDoOutput(true);
                    try (OutputStream o = h.getOutputStream()) { o.write(body.getBytes("UTF-8")); }
                    int code = h.getResponseCode();
                    InputStream is = code < 400 ? h.getInputStream() : h.getErrorStream();
                    String resp = is == null ? "" : read(is);
                    js("__http(" + id + "," + code + "," + JSONObject.quote(resp) + ")");
                } catch (Exception e) {
                    js("__http(" + id + ",-1," + JSONObject.quote(String.valueOf(e)) + ")");
                }
            }).start();
        }
    }
}
