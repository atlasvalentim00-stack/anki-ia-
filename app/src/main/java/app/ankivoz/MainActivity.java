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
    private volatile org.vosk.Recognizer vrec;
    private volatile boolean micPaused = false, needReset = false, recRun = false;
    private volatile Thread recThread;
    private volatile boolean speaking = false, bargeIn = false;
    private volatile long speechEnd = 0;
    private final android.os.Handler mh = new android.os.Handler(android.os.Looper.getMainLooper());
    private volatile boolean hdOn = false, hdBusy = false;
    private volatile long lastOut = 0;
    private android.media.AudioFocusRequest focusReq;
    private void focus() {
        try {
            if (android.os.Build.VERSION.SDK_INT < 26 || focusReq != null) return;
            android.media.AudioManager am = (android.media.AudioManager) getSystemService(Context.AUDIO_SERVICE);
            focusReq = new android.media.AudioFocusRequest.Builder(android.media.AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
                    .setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
                    .setOnAudioFocusChangeListener(c -> { }).build();
            am.requestAudioFocus(focusReq);
        } catch (Exception e) { }
    }
    private void unfocus() {
        try {
            if (android.os.Build.VERSION.SDK_INT >= 26 && focusReq != null) ((android.media.AudioManager) getSystemService(Context.AUDIO_SERVICE)).abandonAudioFocusRequest(focusReq);
        } catch (Exception e) { }
        focusReq = null;
    }
    /* fones e carros Bluetooth demoram a acordar: apos silencio longo, toca mais silencio antes da fala */
    private volatile boolean keepOn = false;
    private Thread keepTh;
    /* mantem o canal Bluetooth/carro acordado com ruido inaudivel, para nao cortar o comeco da fala */
    private void keepAlive(boolean on) {
        keepOn = on;
        if (!on) return;
        try {
            android.media.AudioManager am = (android.media.AudioManager) getSystemService(Context.AUDIO_SERVICE);
            boolean bt = false;
            for (android.media.AudioDeviceInfo d : am.getDevices(android.media.AudioManager.GET_DEVICES_OUTPUTS)) if (isBt(d.getType())) bt = true;
            if (!bt || (keepTh != null && keepTh.isAlive())) return;
        } catch (Exception e) { return; }
        keepTh = new Thread(() -> {
            AudioTrack k = null;
            try {
                k = new AudioTrack.Builder()
                        .setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
                        .setAudioFormat(new AudioFormat.Builder().setEncoding(AudioFormat.ENCODING_PCM_16BIT).setSampleRate(16000).setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build())
                        .setBufferSizeInBytes(16000).setTransferMode(AudioTrack.MODE_STREAM).build();
                k.play();
                short[] b = new short[1600];
                java.util.Random rnd = new java.util.Random(7);
                while (keepOn) {
                    for (int i = 0; i < b.length; i++) b[i] = (short) (rnd.nextInt(5) - 2);
                    k.write(b, 0, b.length);
                }
            } catch (Throwable e) { }
            if (k != null) { try { k.stop(); } catch (Exception e) { } try { k.release(); } catch (Exception e) { } }
        });
        keepTh.setDaemon(true);
        keepTh.start();
    }
    private double leadSec() { return System.currentTimeMillis() - lastOut > 12000 ? 1.3 : 0.6; }
    private void scoOff() {
        try {
            android.media.AudioManager am = (android.media.AudioManager) getSystemService(Context.AUDIO_SERVICE);
            if (android.os.Build.VERSION.SDK_INT >= 31) am.clearCommunicationDevice();
            else { am.setBluetoothScoOn(false); am.stopBluetoothSco(); }
            am.setMode(android.media.AudioManager.MODE_NORMAL);
        } catch (Exception e) { }
        hdOn = false;
    }
    private void scoOn() {
        try {
            android.media.AudioManager am = (android.media.AudioManager) getSystemService(Context.AUDIO_SERVICE);
            am.setMode(android.media.AudioManager.MODE_IN_COMMUNICATION);
            if (android.os.Build.VERSION.SDK_INT >= 31) {
                if (checkSelfPermission("android.permission.BLUETOOTH_CONNECT") == PackageManager.PERMISSION_GRANTED)
                    for (android.media.AudioDeviceInfo d : am.getAvailableCommunicationDevices()) if (isBt(d.getType())) { am.setCommunicationDevice(d); break; }
            }
            if (am.isBluetoothScoAvailableOffCall()) { am.startBluetoothSco(); am.setBluetoothScoOn(true); }
        } catch (Exception e) { }
        hdOn = true;
    }
    private void micPause(boolean p) {
        if (micPref().equals("bthd")) {
            if (p) { micPaused = true; hdBusy = false; if (hdOn) mh.post(this::scoOff); return; }
            if (hdBusy) return;
            if (micPaused || !hdOn) {
                hdBusy = true;
                mh.post(this::scoOn);
                mh.postDelayed(() -> { if (!hdBusy) return; hdBusy = false; if (speaking) return; startRec(); needReset = true; micPaused = false; }, 900);
            }
            return;
        }
        if (!p && micPaused) needReset = true; micPaused = p;
    }
    private void resumeMicLater() {
        mh.postDelayed(() -> {
            if (speaking || !voskWant) return;
            if (System.currentTimeMillis() - speechEnd < 300) { resumeMicLater(); return; }
            micPause(false);
        }, 40);
    }

    private volatile boolean voskReady = false, voskLoading = false, voskFailed = false, voskWant = false;
    private static final String[] GRAM = {"certo","correto","verdadeiro","verdade","certa","correta","errado","incorreto","falso","errada","incorreta","mentira",
        "errei","difícil","dificil","fácil","facil","médio","medio","mais ou menos","repete","reler","pode","pode ler","pode falar","resposta","gabarito",
        "hum","aham","ahn","vai","fala","manda","pronto","bora","vamos","não sei","esqueci","já sei","repete","repetir","repita","de novo","outra vez",
        "pular","próxima","passar","pare","parar","pausa","pausar","continuar","espera","aguarda","encerrar","sair","terminar","fim","[unk]"};

    private static final String[] CMD = {"repete","repete a pergunta","repete a resposta","repetir pergunta","repetir resposta","repete isso","repete por favor","reler","ler de novo","mais uma vez","repetição","repetir","repita","de novo","outra vez","pular","próxima","passar","pare","parar","pausa","pausar",
        "continuar","espera","aguarda","encerrar","sair","terminar","fim","marcar","marca","suspender","suspende","última frase","última","frase","sim","não","[unk]"};
    private static final String[] GR_VERD = {"certo","correto","verdadeiro","verdade","certa","correta","errado","incorreto","falso","errada","incorreta","mentira",
        "pode","pode ler","pode falar","resposta","gabarito","hum","aham","ahn","vai","fala","manda","pronto","bora","vamos","não sei","esqueci","já sei"};
    private static final String[] GR_OPEN = {"pode","pode ler","pode falar","resposta","gabarito","hum","aham","ahn","vai","fala","manda","pronto","bora","vamos","não sei","esqueci","já sei"};
    private static final String[] GR_NOTA = {"errei","difícil","dificil","fácil","facil","médio","medio","mais ou menos","certo","errado"};
    private volatile String pendGram = null;
    private final java.util.HashMap<String, org.vosk.Recognizer> vrecs = new java.util.HashMap<>();
    private String gramJson(String mode) {
        java.util.ArrayList<String> w = new java.util.ArrayList<>();
        String[] base = mode.equals("verdict") ? GR_VERD : mode.equals("open") ? GR_OPEN : mode.equals("grade") ? GR_NOTA : GRAM;
        for (String x : base) w.add(x);
        if (!mode.equals("all")) for (String x : CMD) w.add(x);
        JSONArray g = new JSONArray();
        for (String x : new java.util.LinkedHashSet<>(w)) g.put(x);
        return g.toString();
    }
    private void applyGram() {
        String g = pendGram;
        if (g == null) return;
        pendGram = null;
        org.vosk.Recognizer n = vrecs.get(g);
        if (n != null && n != vrec) { try { n.reset(); } catch (Throwable e) { } vrec = n; }
    }

    private void initVosk() {
        if (voskReady || voskLoading || voskFailed || !hasMic()) return;
        voskLoading = true;
        new Thread(() -> {
            try {
                File dst = new File(getFilesDir(), "model-pt");
                File ok = new File(dst, ".ok");
                if (!ok.exists()) {
                    copyAssets("model-pt", dst);
                    new FileOutputStream(ok).close();
                }
                org.vosk.Model m = new org.vosk.Model(dst.getAbsolutePath());
                JSONArray g = new JSONArray();
                for (String w : GRAM) g.put(w);
                org.vosk.Recognizer r = new org.vosk.Recognizer(m, 16000f, g.toString());
                r.setWords(true);
                vrecs.put("all", r);
                for (String md : new String[]{"verdict", "open", "grade"}) {
                    try {
                        org.vosk.Recognizer x = new org.vosk.Recognizer(m, 16000f, gramJson(md));
                        x.setWords(true);
                        vrecs.put(md, x);
                    } catch (Throwable e) { }
                }
                vrec = r;
                voskReady = true;
                startRec();
                js("window.__micState&&__micState('ready')");
            } catch (Throwable e) {
                voskFailed = true;
                js("window.__micState&&__micState('fail')");
            } finally { voskLoading = false; }
        }).start();
    }

    private static String types(android.media.AudioManager am) {
        StringBuilder b = new StringBuilder();
        for (android.media.AudioDeviceInfo d : am.getDevices(android.media.AudioManager.GET_DEVICES_INPUTS)) b.append(d.getType()).append(' ');
        return b.toString().trim();
    }

    private static boolean isBt(int t) { return t == android.media.AudioDeviceInfo.TYPE_BLUETOOTH_SCO || t == 26 /* BLE_HEADSET */ || t == 27 /* BLE_SPEAKER */; }


    /* ---------- voz neural embutida (sherpa-onnx + Supertonic) ---------- */
    private static final String[][] NV = {
        {"st0", "Voz 1 · Brasil"}, {"st1", "Voz 2 · Brasil"}, {"st2", "Voz 3 · Brasil"},
        {"st5", "Voz 4 · Brasil"}, {"st6", "Voz 5 · Brasil"}, {"st7", "Voz 6 · Brasil"}};

    private String curN() {
        String c = prefs.getString("nvoice", "st0");
        for (String[] v : NV) if (v[0].equals(c)) return c;
        return "st0";
    }
    private com.k2fsa.sherpa.onnx.OfflineTts ntts;
    private String nttsId = "";
    private volatile int nGen = 0;
    private volatile String mood = "";
    private volatile android.media.AudioTrack nTrack;

    private synchronized com.k2fsa.sherpa.onnx.OfflineTts loadN(String voice) throws Exception {
        String id = "supertonic";
        if (ntts != null && id.equals(nttsId)) return ntts;
        if (ntts != null) { try { ntts.free(); } catch (Throwable e) { } ntts = null; }
        File dd = new File(getFilesDir(), "st-voz");
        File ok = new File(dd, ".ok");
        if (!ok.exists()) { copyAssets("voz/st", dd); new FileOutputStream(ok).close(); }
        String d = dd.getAbsolutePath() + "/";
        com.k2fsa.sherpa.onnx.OfflineTtsConfig c = new com.k2fsa.sherpa.onnx.OfflineTtsConfig();
        {
            com.k2fsa.sherpa.onnx.OfflineTtsSupertonicModelConfig k = c.getModel().getSupertonic();
            k.setDurationPredictor(d + "duration_predictor.int8.onnx");
            k.setTextEncoder(d + "text_encoder.int8.onnx");
            k.setVectorEstimator(d + "vector_estimator.int8.onnx");
            k.setVocoder(d + "vocoder.int8.onnx");
            k.setTtsJson(d + "tts.json");
            k.setUnicodeIndexer(d + "unicode_indexer.bin");
            k.setVoiceStyle(d + "voice.bin");
        }
        c.getModel().setNumThreads(Math.max(2, Math.min(4, Runtime.getRuntime().availableProcessors() - 2)));
        ntts = new com.k2fsa.sherpa.onnx.OfflineTts(null, c);
        nttsId = id;
        return ntts;
    }

    private static java.util.List<String> splitN(String t, int max) {
        java.util.ArrayList<String> out = new java.util.ArrayList<>();
        for (String p : t.replace("\n", ". ").split("(?<=[.!?;:])\\s+")) {
            p = p.trim();
            while (p.length() > max) {
                int k = p.lastIndexOf(',', max);
                if (k < 40) k = p.lastIndexOf(' ', max);
                if (k < 40) k = max;
                out.add(p.substring(0, k + 1).trim());
                p = p.substring(k + 1).trim();
            }
            if (!p.isEmpty()) out.add(p);
        }
        return out;
    }

    private void nStop() {
        nGen++;
        android.media.AudioTrack t = nTrack;
        if (t != null) { try { t.pause(); t.flush(); } catch (Exception e) { } }
    }

    private void speakNeural(final String text, final int id) {
        nStop();
        focus();
        final int my = nGen;
        speaking = true;
        if (!bargeIn) micPause(true);
        final String md = mood;
        final float pitch = md.equals("happy") ? 1.08f : md.equals("calm") ? 0.96f : 1.0f;
        final float tempo = md.equals("happy") ? 1.07f : md.equals("calm") ? 0.9f : 1.0f;
        final float vol = md.equals("happy") ? 1.0f : md.equals("calm") ? 0.88f : 0.95f;
        new Thread(() -> {
            android.media.AudioTrack at = null;
            Thread cons = null;
            final java.util.concurrent.ArrayBlockingQueue<short[]> q = new java.util.concurrent.ArrayBlockingQueue<>(3);
            final short[] POISON = new short[0];
            boolean failed = false;
            try {
                com.k2fsa.sherpa.onnx.OfflineTts tt = loadN(curN());
                final int rate = tt.sampleRate();
                at = new android.media.AudioTrack.Builder()
                        .setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
                        .setAudioFormat(new AudioFormat.Builder().setEncoding(AudioFormat.ENCODING_PCM_16BIT).setSampleRate((int) (rate * pitch)).setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build())
                        .setBufferSizeInBytes(Math.max(rate * 2, android.media.AudioTrack.getMinBufferSize(rate, AudioFormat.CHANNEL_OUT_MONO, AudioFormat.ENCODING_PCM_16BIT)))
                        .setTransferMode(android.media.AudioTrack.MODE_STREAM).build();
                final android.media.AudioTrack fat = at;
                nTrack = at;
                at.play();
                cons = new Thread(() -> {
                    long written = 0;
                    try {
                        short[] sil = new short[(int) (rate * leadSec())];
                        fat.write(sil, 0, sil.length);
                        written += sil.length;
                        while (my == nGen) {
                            short[] b = q.poll(200, java.util.concurrent.TimeUnit.MILLISECONDS);
                            if (b == null) continue;
                            if (b == POISON) break;
                            for (int o = 0; o < b.length && my == nGen; o += 1600) {
                                int n = Math.min(1600, b.length - o);
                                fat.write(b, o, n);
                                written += n;
                                double e2 = 0; for (int i = 0; i < n; i++) e2 += (double) b[o + i] * b[o + i];
                                js("__lvl(" + String.format(Locale.US, "%.3f", Math.min(1.0, Math.sqrt(e2 / n) / 32768.0 * 5.0)) + ")");
                            }
                        }
                        if (my == nGen) { short[] tail = new short[(int) (rate * pitch * 0.6)]; fat.write(tail, 0, tail.length); written += tail.length; }
                        long t0 = System.currentTimeMillis();
                        long lim = t0 + 2000 + (long) (1000.0 * Math.max(0, written - fat.getPlaybackHeadPosition()) / (rate * pitch));
                        while (my == nGen && fat.getPlaybackHeadPosition() < written && System.currentTimeMillis() < lim) Thread.sleep(30);
                    } catch (Exception e) { }
                });
                cons.start();
                final String vc = curN();
                final int sid = Integer.parseInt(vc.substring(2));
                for (String sent : splitN(text, 170)) {
                    if (my != nGen) break;
                    if (sent.replaceAll("[^\\p{L}\\p{N}]", "").isEmpty()) continue;
                    com.k2fsa.sherpa.onnx.GenerationConfig gc = new com.k2fsa.sherpa.onnx.GenerationConfig();
                    gc.setSid(sid);
                    gc.setSpeed(1.15f * prefs.getFloat("speed", 1.0f) * tempo / pitch);
                    java.util.HashMap<String, String> ex = new java.util.HashMap<>();
                    ex.put("lang", "pt");
                    gc.setExtra(ex);
                    com.k2fsa.sherpa.onnx.GeneratedAudio a = tt.generateWithConfig(sent, gc);
                    float[] f = a.getSamples();
                    int gap = (int) (tt.sampleRate() * (sent.matches("(?s).*[.!?…]\\s*$") ? 0.30 : 0.16));
                    short[] pcm = new short[f.length + gap];
                    for (int i = 0; i < f.length; i++) pcm[i] = (short) Math.max(-32768, Math.min(32767, (int) (f[i] * 32767f * vol)));
                    while (my == nGen && !q.offer(pcm, 200, java.util.concurrent.TimeUnit.MILLISECONDS)) { }
                }
                while (my == nGen && !q.offer(POISON, 200, java.util.concurrent.TimeUnit.MILLISECONDS)) { }
                cons.join();
            } catch (Throwable e) {
                failed = true;
                diag("Voz neural falhou: " + e.getClass().getSimpleName() + " " + String.valueOf(e.getMessage()));
            } finally {
                if (at != null) { try { at.stop(); } catch (Exception e) { } try { at.release(); } catch (Exception e) { } }
                if (nTrack == at) nTrack = null;
                js("__lvl(0)");
                lastOut = System.currentTimeMillis();
                if (my == nGen) { speaking = false; speechEnd = System.currentTimeMillis(); resumeMicLater(); }
            }
            if (failed && my == nGen && ttsReady) {
                runOnUiThread(() -> { speaking = true; tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, String.valueOf(id)); });
            } else js("__tts(" + id + ")");
        }).start();
    }

    private void diag(String m) { js("window.__diag&&__diag(" + JSONObject.quote(m) + ")"); }

    private String micPref() { return prefs.getString("micsrc", "auto"); }

    private void routeBt() {
        try {
            android.media.AudioManager am = (android.media.AudioManager) getSystemService(Context.AUDIO_SERVICE);
            if (micPref().equals("phone") || micPref().equals("auto") || micPref().equals("bthd")) {
                if (android.os.Build.VERSION.SDK_INT >= 31) am.clearCommunicationDevice();
                else { am.setBluetoothScoOn(false); am.stopBluetoothSco(); }
                am.setMode(android.media.AudioManager.MODE_NORMAL);
                for (int d : new int[]{300, 1500}) mh.postDelayed(() -> { if (voskReady) startRec(); }, d);
                return;
            }
            boolean has = false;
            for (android.media.AudioDeviceInfo d : am.getDevices(android.media.AudioManager.GET_DEVICES_OUTPUTS)) if (isBt(d.getType())) has = true;
            for (android.media.AudioDeviceInfo d : am.getDevices(android.media.AudioManager.GET_DEVICES_INPUTS)) if (isBt(d.getType())) has = true;
            if (has) {
                am.setMode(android.media.AudioManager.MODE_IN_COMMUNICATION);
                if (android.os.Build.VERSION.SDK_INT >= 31) {
                    if (checkSelfPermission("android.permission.BLUETOOTH_CONNECT") == PackageManager.PERMISSION_GRANTED) {
                        for (android.media.AudioDeviceInfo d : am.getAvailableCommunicationDevices())
                            if (isBt(d.getType())) { am.setCommunicationDevice(d); break; }
                    } else js("window.__micInfo&&__micInfo('Permita Bluetooth para usar o microfone do fone')");
                }
                if (am.isBluetoothScoAvailableOffCall()) { am.startBluetoothSco(); am.setBluetoothScoOn(true); }
            } else {
                am.setMode(android.media.AudioManager.MODE_NORMAL);
            }
        } catch (Exception e) { }
        for (int d : new int[]{1500, 4000, 8000}) mh.postDelayed(() -> { if (voskReady) startRec(); }, d);
    }

    private void feed(String h, boolean fin) {
        if (!voskWant) return;
        if (!fin) {
            String t = voskText(h, "partial");
            if (!t.isEmpty()) js("__sr('hint'," + JSONObject.quote(t) + ")");
            return;
        }
        String t = voskText(h, "text");
        if (t.isEmpty()) return;
        voskWant = false;
        js("__sr('final'," + JSONObject.quote(t) + ")");
    }

    private synchronized void startRec() {
        recRun = false;
        final Thread old = recThread;
        if (old != null) { try { old.join(800); } catch (Exception e) { } }
        recRun = true;
        recThread = new Thread(() -> {
            android.media.AudioRecord ar = null;
            try {
                android.media.AudioManager am = (android.media.AudioManager) getSystemService(Context.AUDIO_SERVICE);
                android.media.AudioDeviceInfo bt = null;
                for (android.media.AudioDeviceInfo d : am.getDevices(android.media.AudioManager.GET_DEVICES_INPUTS))
                    if (isBt(d.getType())) { bt = d; break; }
                if (micPref().equals("phone") || micPref().equals("auto")) bt = null;
                int src = bt != null ? android.media.MediaRecorder.AudioSource.VOICE_COMMUNICATION : android.media.MediaRecorder.AudioSource.VOICE_RECOGNITION;
                int min = android.media.AudioRecord.getMinBufferSize(16000, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT);
                ar = new android.media.AudioRecord(src, 16000, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT, Math.max(min, 16000));
                if (bt != null) ar.setPreferredDevice(bt);
                js("window.__micInfo&&__micInfo('" + (bt != null ? "Microfone: fone Bluetooth" : micPref().equals("bt") ? "Fone Bluetooth não detectado: usando o microfone do celular (entradas: " + types(am) + ")" : "Microfone: celular") + "')");
                ar.startRecording();
                short[] buf = new short[1024];
                final float cap = bt != null ? 16f : 12f;
                float lvl = 1500f;
                while (recRun) {
                    int n = ar.read(buf, 0, buf.length);
                    if (n <= 0) continue;
                    if (micPaused) continue;
                    int pk = 0;
                    for (int i = 0; i < n; i++) { int a = Math.abs((int) buf[i]); if (a > pk) pk = a; }
                    lvl = Math.max(pk, lvl * 0.985f);
                    float g = Math.max(2.0f, Math.min(cap, 14000f / Math.max(lvl, 200f)));
                    for (int i = 0; i < n; i++) { int v = (int) (buf[i] * g); buf[i] = (short) Math.max(-32768, Math.min(32767, v)); }
                    double e2 = 0; for (int i = 0; i < n; i++) e2 += (double) buf[i] * buf[i];
                    double rms = Math.sqrt(e2 / n);
                    int pitch = 0;
                    if (rms > 900 && n >= 1024) {
                        double best = 0; int bl = 0; double r0 = e2 + 1;
                        for (int lag = 40; lag <= 228; lag++) {
                            double ac = 0; for (int i = 0; i + lag < n; i++) ac += (double) buf[i] * buf[i + lag];
                            if (ac > best) { best = ac; bl = lag; }
                        }
                        if (bl > 0 && best / r0 > 0.3) pitch = 16000 / bl;
                    }
                    js("window.__mic&&__mic(" + String.format(Locale.US, "%.3f", Math.min(1.0, rms / 12000.0)) + "," + pitch + ")");
                    applyGram();
                    org.vosk.Recognizer r = vrec;
                    if (r == null) continue;
                    if (needReset) { needReset = false; try { r.reset(); } catch (Exception e) { } }
                    if (r.acceptWaveForm(buf, n)) feed(r.getResult(), true);
                    else feed(r.getPartialResult(), false);
                }
            } catch (Throwable e) {
                if (!voskFailed) { voskFailed = true; voskReady = false; js("window.__micState&&__micState('fail')"); }
            } finally { if (ar != null) { try { ar.stop(); ar.release(); } catch (Exception e) { } } }
        });
        recThread.start();
    }

    private static String voskText(String json, String key) {
        try {
            JSONObject o = new JSONObject(json);
            JSONArray rs = o.optJSONArray("result");
            String txt0 = o.optString(key, "").trim().toLowerCase();
            boolean gradeWord = txt0.matches("(errei|difícil|dificil|médio|medio|fácil|facil|mais ou menos|repete|repetir|repita|reler|de novo|outra vez|mais uma vez|repete isso|repete a pergunta|repete a resposta)");
            double th = gradeWord ? 0.2 : 0.38;
            if (rs != null) for (int i = 0; i < rs.length(); i++) if (rs.getJSONObject(i).optDouble("conf", 1.0) < th) return "";
            String t = o.optString(key, "").replace("[unk]", " ").trim().replaceAll("\\s+", " ");
            return t;
        } catch (Exception e) { return ""; }
    }

    private void copyAssets(String src, File dst) throws Exception {
        String[] list = getAssets().list(src);
        if (list == null || list.length == 0) {
            dst.getParentFile().mkdirs();
            try (InputStream in = getAssets().open(src); OutputStream out = new FileOutputStream(dst)) {
                byte[] b = new byte[65536]; int n;
                while ((n = in.read(b)) > 0) out.write(b, 0, n);
            }
            return;
        }
        dst.mkdirs();
        for (String f : list) copyAssets(src + "/" + f, new File(dst, f));
    }
    private SharedPreferences prefs;
    private volatile AudioTrack track;
    private volatile int activeAiId = -1;
    private volatile int playGen = 0;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        prefs = getSharedPreferences("ankivoz", Context.MODE_PRIVATE);
        try {
            final Thread.UncaughtExceptionHandler prev = Thread.getDefaultUncaughtExceptionHandler();
            Thread.setDefaultUncaughtExceptionHandler((th, ex) -> {
                try {
                    java.io.StringWriter sw = new java.io.StringWriter();
                    ex.printStackTrace(new java.io.PrintWriter(sw));
                    String st = sw.toString();
                    String[] ln = st.split("\n");
                    StringBuilder b = new StringBuilder("Erro Java em " + th.getName() + ": ");
                    for (int i = 0; i < Math.min(7, ln.length); i++) b.append(ln[i].trim()).append(" | ");
                    prefs.edit().putString("crash", b.toString()).commit();
                } catch (Throwable t2) { }
                if (prev != null) prev.uncaughtException(th, ex);
            });
        } catch (Throwable e) { }

        web = new WebView(this) {
            @Override protected void onWindowVisibilityChanged(int v) { super.onWindowVisibilityChanged(android.view.View.VISIBLE); }
        };
        setContentView(web);
        try { ((android.media.AudioManager) getSystemService(Context.AUDIO_SERVICE)).setMode(android.media.AudioManager.MODE_NORMAL); } catch (Exception e) { }
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        web.setWebViewClient(new WebViewClient());
        web.addJavascriptInterface(new Bridge(), "Android");

        if (!prefs.getString("engine", "").isEmpty()) prefs.edit().putString("engine", "").putString("voice", "").apply();
        initTts();

        web.loadUrl("file:///android_asset/index.html");
    }

    private void initTts() {
        ttsReady = false;
        TextToSpeech old = tts;
        String eng = prefs.getString("engine", "");
        TextToSpeech.OnInitListener l = status -> {
            if (status == TextToSpeech.SUCCESS && tts != null) {
                tts.setLanguage(new Locale("pt", "BR"));
                tts.setSpeechRate(prefs.getFloat("speed", 1.0f));
                applyVoice();
                tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                    @Override public void onStart(String id) { speaking = true; if (!bargeIn) micPause(true); }
                    @Override public void onDone(String id) { speaking = false; speechEnd = System.currentTimeMillis(); resumeMicLater(); js("__tts(" + id + ")"); }
                    @Override public void onError(String id) { speaking = false; speechEnd = System.currentTimeMillis(); resumeMicLater(); js("__tts(" + id + ")"); }
                    @Override public void onError(String id, int code) { speaking = false; speechEnd = System.currentTimeMillis(); diag("Erro de voz do Android (codigo " + code + ")"); js("__tts(" + id + ")"); }
                    @Override public void onStop(String id, boolean interrupted) { speaking = false; speechEnd = System.currentTimeMillis(); resumeMicLater(); js("__tts(" + id + ")"); }
                });
                ttsReady = true;
                js("window.__ttsReload&&window.__ttsReload()");
            } else { diag("Motor de voz nao iniciou (status " + status + "). Abra Configuracoes > Motor de voz."); }
        };
        tts = eng.isEmpty() ? new TextToSpeech(this, l) : new TextToSpeech(this, l, eng);
        if (old != null) { try { old.shutdown(); } catch (Exception e) { } }
    }

    @Override
    protected void onDestroy() {
        if (tts != null) { tts.stop(); tts.shutdown(); }
        if (sr != null) { sr.destroy(); }
        recRun = false;
        super.onDestroy();
    }

    @Override
    public void onBackPressed() {
        js("window.__back&&window.__back()");
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] res) {
        if (code == 2) routeBt();
        if (hasMic()) initVosk();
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

    private static final ThreadLocal<Integer> LAST = new ThreadLocal<>();
    private volatile String aiWhy = "";
    private java.util.List<String> noteCache = new ArrayList<>();

    private static byte lin2ulaw(int s) {
        int sign = (s >> 8) & 0x80;
        if (sign != 0) s = -s;
        if (s > 32635) s = 32635;
        s += 0x84;
        int exp = 7;
        for (int mask = 0x4000; (s & mask) == 0 && exp > 0; exp--, mask >>= 1) { }
        int mant = (s >> (exp + 3)) & 0x0F;
        return (byte) ~(sign | (exp << 4) | mant);
    }

    private static int ulaw2lin(byte u) {
        int x = ~u & 0xff;
        int sign = x & 0x80, exp = (x >> 4) & 7, mant = x & 0x0F;
        int v = (((mant << 3) + 0x84) << exp) - 0x84;
        return sign != 0 ? -v : v;
    }

    private String[] modelNames(long mid) {
        try (Cursor c = getContentResolver().query(Uri.parse(AUTH + "/models/" + mid), null, null, null, null)) {
            if (c != null && c.moveToFirst()) {
                int iF = c.getColumnIndex("field_names");
                if (iF >= 0) return c.getString(iF).split("\u001f", -1);
            }
        } catch (Exception e) { }
        return new String[0];
    }

    private File cacheFile(String text, String model, String voice) throws Exception {
        java.security.MessageDigest md = java.security.MessageDigest.getInstance("SHA-1");
        byte[] h = md.digest(("v2|" + model + "|" + voice + "|" + text).getBytes("UTF-8"));
        StringBuilder sb = new StringBuilder();
        for (byte b : h) sb.append(String.format("%02x", b));
        File dir = new File(getFilesDir(), "voz");
        if (!dir.exists()) dir.mkdirs();
        return new File(dir, voice.replaceAll("[^A-Za-z0-9]", "") + "_" + sb + ".pcm");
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
                    byte[] raw = new byte[(int) f.length() - 4];
                    in.readFully(raw);
                    if ((rate & 0x80000000) != 0) {
                        rate &= 0x7fffffff;
                        byte[] pcm = new byte[raw.length * 2];
                        for (int k = 0; k < raw.length; k++) {
                            int v = ulaw2lin(raw[k]);
                            pcm[k * 2] = (byte) (v & 0xff);
                            pcm[k * 2 + 1] = (byte) ((v >> 8) & 0xff);
                        }
                        return new Object[]{pcm, rate};
                    }
                    return new Object[]{raw, rate};
                }
            }
            if (!allowNet || key == null || key.isEmpty() || !isOnline()) { aiWhy = key == null || key.isEmpty() ? "sem chave" : "sem internet"; return null; }
            JSONObject body = new JSONObject();
            String prompt = "Leia em português do Brasil como um apresentador de podcast: voz natural, calorosa e expressiva, ritmo de conversa com pausas naturais e entonação variada. Deixe a emoção combinar com o texto: animado e vibrante ao parabenizar, acolhedor ao consolar, claro e didático ao explicar. Não diga nada além do texto. Texto: " + text;
            body.put("contents", new JSONArray().put(new JSONObject().put("parts", new JSONArray().put(new JSONObject().put("text", prompt)))));
            body.put("generationConfig", new JSONObject()
                    .put("responseModalities", new JSONArray().put("AUDIO"))
                    .put("speechConfig", new JSONObject().put("voiceConfig", new JSONObject()
                            .put("prebuiltVoiceConfig", new JSONObject().put("voiceName", voice)))));
            HttpURLConnection h = null;
            int rc = 0;
            String[] ms = model.equals("gemini-2.5-flash-preview-tts") ? new String[]{model} : new String[]{model, "gemini-2.5-flash-preview-tts"};
            for (String mm : ms) {
                h = (HttpURLConnection) new URL("https://generativelanguage.googleapis.com/v1beta/models/" + mm + ":generateContent").openConnection();
                h.setRequestMethod("POST");
                h.setConnectTimeout(6000);
                h.setReadTimeout(14000);
                h.setRequestProperty("content-type", "application/json");
                h.setRequestProperty("x-goog-api-key", key);
                h.setDoOutput(true);
                try (OutputStream o = h.getOutputStream()) { o.write(body.toString().getBytes("UTF-8")); }
                rc = h.getResponseCode();
                LAST.set(rc);
                if (rc == 200) break;
                if (rc != 400 && rc != 404) break;
            }
            if (rc != 200) { aiWhy = rc == 429 ? "cota do Gemini esgotada" : (rc == 401 || rc == 403 ? "chave recusada (" + rc + ")" : "erro " + rc + " do Gemini"); return null; }
            JSONObject r = new JSONObject(read(h.getInputStream()));
            JSONObject part = r.getJSONArray("candidates").getJSONObject(0).getJSONObject("content").getJSONArray("parts").getJSONObject(0);
            JSONObject inl = part.has("inlineData") ? part.getJSONObject("inlineData") : part.getJSONObject("inline_data");
            String mime = inl.optString("mimeType", inl.optString("mime_type", ""));
            int rate = 24000;
            java.util.regex.Matcher m = java.util.regex.Pattern.compile("rate=(\\d+)").matcher(mime);
            if (m.find()) rate = Integer.parseInt(m.group(1));
            byte[] pcm = android.util.Base64.decode(inl.getString("data"), android.util.Base64.DEFAULT);
            byte[] ul = new byte[pcm.length / 2];
            for (int k = 0; k < ul.length; k++) {
                int v = (short) ((pcm[k * 2] & 0xff) | (pcm[k * 2 + 1] << 8));
                ul[k] = lin2ulaw(v);
            }
            try (DataOutputStream out = new DataOutputStream(new FileOutputStream(f))) {
                out.writeInt(rate | 0x80000000);
                out.write(ul);
            }
            return new Object[]{pcm, rate};
        } catch (Exception e) {
            aiWhy = e instanceof java.net.SocketTimeoutException ? "o Gemini demorou" : "falha de rede";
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
                lastOut = System.currentTimeMillis();
                speaking = false; speechEnd = System.currentTimeMillis(); resumeMicLater();
                js("__tts(" + id + ")");
            }
        } catch (Exception e) {
            if (gen == playGen) { activeAiId = -1; speaking = false; speechEnd = System.currentTimeMillis(); resumeMicLater(); js("__tts(" + id + ")"); }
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
            if (web != null) {
                String tag = code.length() > 28 ? code.substring(0, 28) : code;
                web.evaluateJavascript("try{" + code + "}catch(e){window.__diag&&window.__diag('JS: '+(e&&e.message||e)+' ["+tag.replace("\\", "").replace("'", "").replace("\n", " ")+"]')}", null);
            }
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
            runOnUiThread(() -> {
                java.util.ArrayList<String> l = new java.util.ArrayList<>();
                l.add(ANKI_PERM); l.add(Manifest.permission.RECORD_AUDIO);
                if (android.os.Build.VERSION.SDK_INT >= 33) l.add("android.permission.POST_NOTIFICATIONS");
                if (android.os.Build.VERSION.SDK_INT >= 31) l.add("android.permission.BLUETOOTH_CONNECT");
                requestPermissions(l.toArray(new String[0]), 1);
            });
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
                String times = "[]";
                try (Cursor c = getContentResolver().query(Uri.parse(AUTH + "/schedule"), null,
                        "limit=?, deckID=?", new String[]{"30", deckId}, null)) {
                    if (c == null) return "ERR:sem resposta do AnkiDroid";
                    int iN = c.getColumnIndexOrThrow("note_id");
                    int iO = c.getColumnIndexOrThrow("ord");
                    int iB = c.getColumnIndex("button_count");
                    int iT = c.getColumnIndex("next_review_times");
                    while (c.moveToNext()) {
                        long n = c.getLong(iN);
                        int o = c.getInt(iO);
                        if (skipped.contains(n + ":" + o)) continue;
                        noteId = n;
                        ord = o;
                        buttons = iB >= 0 ? c.getInt(iB) : 4;
                        if (iT >= 0) { String tt = c.getString(iT); if (tt != null && tt.startsWith("[")) times = tt; }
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
                try { o.put("times", new JSONArray(times)); } catch (Exception e) { o.put("times", new JSONArray()); }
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
            if (!ttsReady) { diag("Voz ainda nao pronta. Aguarde ou escolha outro motor em Configuracoes."); js("__tts(" + id + ")"); return; }
            speaking = true; if (!bargeIn) micPause(true);
            runOnUiThread(() -> {
                int r = tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, String.valueOf(id));
                if (r != TextToSpeech.SUCCESS) { speaking = false; diag("A voz recusou falar (codigo " + r + "). Troque o motor de voz."); js("__tts(" + id + ")"); }
                else {
                    android.media.AudioManager am = (android.media.AudioManager) getSystemService(Context.AUDIO_SERVICE);
                    if (am.getStreamVolume(android.media.AudioManager.STREAM_MUSIC) == 0) diag("Volume de midia esta zerado. Aumente o volume.");
                }
            });
        }

        @JavascriptInterface
        public void speakN(final String text, final int id) {
            stopAi();
            runOnUiThread(() -> { if (tts != null) tts.stop(); });
            speakNeural(text, id);
        }

        @JavascriptInterface
        public String neuralVoices() {
            JSONArray a = new JSONArray();
            try {
                String cur = curN();
                for (String[] v : NV) { JSONObject o = new JSONObject(); o.put("id", v[0]); o.put("label", v[1]); o.put("selected", v[0].equals(cur)); a.put(o); }
            } catch (Exception e) { }
            return a.toString();
        }

        @JavascriptInterface
        public void setSpeed(float v) {
            float x = Math.max(0.6f, Math.min(2.0f, v));
            prefs.edit().putFloat("speed", x).apply();
            runOnUiThread(() -> { if (tts != null) tts.setSpeechRate(x); });
        }

        @JavascriptInterface
        public float getSpeed() { return prefs.getFloat("speed", 1.0f); }

        @JavascriptInterface
        public void setNeural(String id) { prefs.edit().putString("nvoice", id).apply(); }

        @JavascriptInterface
        public void preloadNeural() {
            new Thread(() -> { try { com.k2fsa.sherpa.onnx.OfflineTts w = loadN(curN()); com.k2fsa.sherpa.onnx.GenerationConfig g0 = new com.k2fsa.sherpa.onnx.GenerationConfig(); g0.setSid(0); g0.setSpeed(1.3f); java.util.HashMap<String, String> e0 = new java.util.HashMap<>(); e0.put("lang", "pt"); g0.setExtra(e0); w.generateWithConfig("Olá.", g0); } catch (Throwable e) { diag("Voz neural nao carregou: " + e.getClass().getSimpleName() + " " + String.valueOf(e.getMessage())); } }).start();
        }

        @JavascriptInterface
        public void stopSpeaking() {
            nStop();
            focus();
            stopAi();
            runOnUiThread(() -> { if (tts != null) tts.stop(); });
        }

        @JavascriptInterface
        public void listen() {
            runOnUiThread(() -> {
                if (!hasMic()) { js("__sr('error','9')"); return; }
                initVosk();
                if (voskReady) {
                    voskWant = true;
                    if (!speaking || bargeIn) { if (System.currentTimeMillis() - speechEnd < 300) resumeMicLater(); else micPause(false); }
                    return;
                }
                if (!SpeechRecognizer.isRecognitionAvailable(MainActivity.this)) { js("__sr('error','unavailable')"); return; }
                if (sr == null) {
                sr = SpeechRecognizer.createSpeechRecognizer(MainActivity.this);
                sr.setRecognitionListener(new RecognitionListener() {
                    @Override public void onReadyForSpeech(Bundle p) { }
                    @Override public void onBeginningOfSpeech() { }
                    @Override public void onRmsChanged(float v) { }
                    @Override public void onBufferReceived(byte[] b) { }
                    @Override public void onEndOfSpeech() { }
                    @Override public void onEvent(int t, Bundle b) { }
                    @Override public void onError(int e) {
                        if (e != 6 && e != 7 && sr != null) { try { sr.destroy(); } catch (Exception x) { } sr = null; }
                        js("__sr('error','" + e + "')");
                    }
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
                } else { try { sr.cancel(); } catch (Exception e) { } }
                Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "pt-BR");
                i.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
                i.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
                i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 1100L);
                i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS, 800L);
                if (!isOnline()) i.putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true);
                sr.startListening(i);
            });
        }

        @JavascriptInterface
        public int notesLoad(String search) {
            noteCache = new ArrayList<>();
            try {
                java.util.Map<Long, String[]> names = new java.util.HashMap<>();
                try (Cursor c = getContentResolver().query(Uri.parse(AUTH + "/notes"), new String[]{"mid", "flds"}, search, null, null)) {
                    if (c == null) return -1;
                    int iM = c.getColumnIndexOrThrow("mid"), iF = c.getColumnIndexOrThrow("flds");
                    while (c.moveToNext()) {
                        long mid = c.getLong(iM);
                        String[] nm = names.get(mid);
                        if (nm == null) { nm = modelNames(mid); names.put(mid, nm); }
                        String[] vals = c.getString(iF).split("\u001f", -1);
                        String front = "", key = "", back = "";
                        boolean fF = false, fB = false;
                        for (int i = 0; i < vals.length; i++) {
                            String n = i < nm.length ? nm[i].trim().toLowerCase(Locale.ROOT) : "";
                            if (n.equals("frente") || n.equals("front")) { front = vals[i]; fF = true; }
                            else if (n.equals("verso") || n.equals("back")) { back = vals[i]; fB = true; }
                            else if (n.equals("tipo") || n.equals("gabarito")) { key = vals[i]; }
                        }
                        if (!fF && vals.length > 0) front = vals[0];
                        if (!fB && vals.length > 1) back = vals[vals.length - 1];
                        JSONObject o = new JSONObject();
                        o.put("front", front);
                        o.put("key", key);
                        o.put("back", back);
                        noteCache.add(o.toString());
                    }
                }
                return noteCache.size();
            } catch (Exception e) {
                return -1;
            }
        }

        @JavascriptInterface
        public String notesPage(int offset, int limit) {
            JSONArray a = new JSONArray();
            try {
                for (int i = offset; i < Math.min(noteCache.size(), offset + limit); i++) a.put(new JSONObject(noteCache.get(i)));
            } catch (Exception e) { }
            return a.toString();
        }

        @JavascriptInterface
        public void syncOne(final int id, final String text, final String key, final String model, final String voice) {
            new Thread(() -> {
                String code;
                try {
                    if (cacheFile(text, model, voice).exists()) code = "cached";
                    else {
                        LAST.set(0);
                        Object[] r = loadOrFetchVoice(text, key, model, voice, true);
                        Integer rc = LAST.get();
                        if (r != null) code = "ok";
                        else if (rc != null && rc == 429) code = "429";
                        else if (rc != null && (rc == 400 || rc == 401 || rc == 403 || rc == 404)) code = "auth";
                        else code = "err";
                    }
                } catch (Exception e) { code = "err"; }
                js("__syncOne(" + id + ",'" + code + "')");
            }).start();
        }

        @JavascriptInterface
        public String audioStats() {
            JSONArray out = new JSONArray();
            try {
                File dir = new File(getFilesDir(), "voz");
                File[] fs = dir.listFiles();
                java.util.Map<String, long[]> m = new java.util.TreeMap<>();
                if (fs != null) for (File f : fs) {
                    String n = f.getName();
                    int u = n.indexOf('_');
                    if (u <= 0) continue;
                    long[] a = m.get(n.substring(0, u));
                    if (a == null) { a = new long[2]; m.put(n.substring(0, u), a); }
                    a[0]++;
                    a[1] += f.length();
                }
                for (java.util.Map.Entry<String, long[]> e : m.entrySet()) {
                    JSONObject o = new JSONObject();
                    o.put("voice", e.getKey());
                    o.put("n", e.getValue()[0]);
                    o.put("bytes", e.getValue()[1]);
                    out.put(o);
                }
            } catch (Exception e) { }
            return out.toString();
        }

        @JavascriptInterface
        public int clearAudio() {
            int n = 0;
            try {
                File[] fs = new File(getFilesDir(), "voz").listFiles();
                if (fs != null) for (File f : fs) if (f.delete()) n++;
            } catch (Exception e) { }
            return n;
        }

        /** Sinal sonoro suave (como o da Alexa) para indicar a hora de falar. */
        @JavascriptInterface
        public void chime(final int id) {
            nStop();
            stopAi();
            runOnUiThread(() -> { if (tts != null) tts.stop(); });
            speaking = true;
            if (!bargeIn) micPause(true);
            new Thread(() -> {
                AudioTrack tr = null;
                try {
                    final int sr = 24000;
                    int lead = (int) (sr * (leadSec() > 1 ? 1.0 : 0.15)), n1 = sr * 13 / 100, n2 = sr * 22 / 100;
                    short[] pcm = new short[lead + n1 + n2 + sr / 5];
                    double[] fr = {784.0, 1046.5};
                    for (int i = 0; i < n1 + n2; i++) {
                        int k = i < n1 ? 0 : 1;
                        int j = k == 0 ? i : i - n1;
                        int len = k == 0 ? n1 : n2;
                        double env = Math.min(1.0, j / (sr * 0.012)) * Math.exp(-3.2 * j / (double) len);
                        double v = Math.sin(2 * Math.PI * fr[k] * i / sr) + 0.25 * Math.sin(4 * Math.PI * fr[k] * i / sr);
                        pcm[lead + i] = (short) (v * env * 7000);
                    }
                    tr = new AudioTrack.Builder()
                            .setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build())
                            .setAudioFormat(new AudioFormat.Builder().setEncoding(AudioFormat.ENCODING_PCM_16BIT).setSampleRate(sr).setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build())
                            .setBufferSizeInBytes(pcm.length * 2).setTransferMode(AudioTrack.MODE_STATIC).build();
                    tr.write(pcm, 0, pcm.length);
                    tr.play();
                    Thread.sleep(pcm.length * 1000L / sr + 120);
                } catch (Exception e) { }
                if (tr != null) { try { tr.stop(); } catch (Exception e) { } try { tr.release(); } catch (Exception e) { } }
                lastOut = System.currentTimeMillis();
                speaking = false; speechEnd = System.currentTimeMillis(); resumeMicLater();
                js("__tts(" + id + ")");
            }).start();
        }

        @JavascriptInterface
        public String getCrash() {
            String r = prefs.getString("crash", "");
            prefs.edit().remove("crash").apply();
            if (!r.isEmpty()) return r;
            try {
                if (android.os.Build.VERSION.SDK_INT >= 30) {
                    android.app.ActivityManager am = (android.app.ActivityManager) getSystemService(Context.ACTIVITY_SERVICE);
                    java.util.List<android.app.ApplicationExitInfo> l = am.getHistoricalProcessExitReasons(getPackageName(), 0, 1);
                    if (l != null && !l.isEmpty()) {
                        android.app.ApplicationExitInfo e = l.get(0);
                        long id = e.getTimestamp();
                        if (prefs.getLong("exitSeen", 0) == id) return "";
                        prefs.edit().putLong("exitSeen", id).apply();
                        int rs = e.getReason();
                        if (rs == 1 || rs == 10 || rs == 11 || rs == 13) return "";
                        String[] nm = {"?", "saiu", "morto por sinal", "memoria insuficiente do sistema", "erro Java", "erro nativo (voz ou microfone)", "travou (ANR)", "falha ao iniciar", "permissao", "uso excessivo de recursos", "pedido", "parado", "dependencia", "outro"};
                        return "O app fechou na ultima vez: " + (rs < nm.length ? nm[rs] : "motivo " + rs) + (e.getDescription() == null ? "" : " (" + e.getDescription() + ")");
                    }
                }
            } catch (Throwable t) { }
            return "";
        }

        @JavascriptInterface
        public void gram(String mode) { pendGram = (mode == null || mode.isEmpty()) ? "all" : mode; }

        @JavascriptInterface
        public void setMood(String m) { mood = m == null ? "" : m; }

        @JavascriptInterface
        public void setTreino(boolean on) { prefs.edit().putBoolean("treino", on).apply(); }

        @JavascriptInterface
        public boolean suspendCard(String noteId, int ord) {
            try {
                ContentValues v = new ContentValues();
                v.put("note_id", Long.parseLong(noteId));
                v.put("ord", ord);
                v.put("suspend", 1);
                return getContentResolver().update(Uri.parse(AUTH + "/schedule"), v, null, null) > 0;
            } catch (Exception e) {
                diag("Nao consegui suspender: " + e.getClass().getSimpleName());
                return false;
            }
        }

        @JavascriptInterface
        public boolean tagNote(String noteId, String tag) {
            try {
                Uri u = Uri.parse(AUTH + "/notes/" + noteId);
                String tags = "";
                try (Cursor c = getContentResolver().query(u, null, null, null, null)) {
                    if (c != null && c.moveToFirst()) { int i = c.getColumnIndex("tags"); if (i >= 0) tags = c.getString(i); }
                }
                if (tags == null) tags = "";
                if ((" " + tags.trim() + " ").contains(" " + tag + " ")) return true;
                ContentValues v = new ContentValues();
                v.put("tags", (tags.trim() + " " + tag).trim());
                return getContentResolver().update(u, v, null, null) > 0;
            } catch (Exception e) {
                diag("Nao consegui marcar: " + e.getClass().getSimpleName());
                return false;
            }
        }

        @JavascriptInterface
        public void keepAwake(final boolean on) {
            runOnUiThread(() -> {
                if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }

        @JavascriptInterface
        public void session(final boolean on) {
            runOnUiThread(() -> {
                Intent si = new Intent(MainActivity.this, KeepService.class);
                android.media.AudioManager am = (android.media.AudioManager) getSystemService(Context.AUDIO_SERVICE);
                if (on) {
                    java.util.ArrayList<String> need = new java.util.ArrayList<>();
                    if (android.os.Build.VERSION.SDK_INT >= 33 && checkSelfPermission("android.permission.POST_NOTIFICATIONS") != PackageManager.PERMISSION_GRANTED) need.add("android.permission.POST_NOTIFICATIONS");
                    if (android.os.Build.VERSION.SDK_INT >= 31 && checkSelfPermission("android.permission.BLUETOOTH_CONNECT") != PackageManager.PERMISSION_GRANTED) need.add("android.permission.BLUETOOTH_CONNECT");
                    if (!need.isEmpty()) requestPermissions(need.toArray(new String[0]), 2);
                    try { startForegroundService(si); } catch (Exception e) { }
                    if (!prefs.getBoolean("treino", false)) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                    else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                    pendGram = "all";
                    keepAlive(true);
                    routeBt();
                } else {
                    try { stopService(si); } catch (Exception e) { }
                    unfocus();
                    keepAlive(false);
                    getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                    try {
                        if (android.os.Build.VERSION.SDK_INT >= 31) am.clearCommunicationDevice();
                        else { am.setBluetoothScoOn(false); am.stopBluetoothSco(); }
                        am.setMode(android.media.AudioManager.MODE_NORMAL);
                    } catch (Exception e) { }
                }
            });
        }

        @JavascriptInterface
        public void minimize() { runOnUiThread(() -> moveTaskToBack(true)); }

        @JavascriptInterface
        public void openUrl(final String url) {
            runOnUiThread(() -> { try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (Exception e) { } });
        }

        @JavascriptInterface
        public void setMic(final String v) {
            prefs.edit().putString("micsrc", v).apply();
            runOnUiThread(() -> { routeBt(); });
        }

        @JavascriptInterface
        public String getMic() { return micPref(); }

        @JavascriptInterface
        public void setBarge(boolean b) { bargeIn = b; }

        @JavascriptInterface
        public void micOff() {
            runOnUiThread(() -> { voskWant = false; micPause(true); });
        }

        @JavascriptInterface
        public void stopListening() {
            runOnUiThread(() -> { voskWant = false; if (sr != null) sr.stopListening(); });
        }

        @JavascriptInterface
        public void restartMic() {
            runOnUiThread(() -> { needReset = true; if (!speaking) micPaused = false; hdBusy = false; if (voskReady) startRec(); });
        }

        @JavascriptInterface
        public void cancelListening() {
            runOnUiThread(() -> { voskWant = false; if (sr != null) sr.cancel(); });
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
        public String engines() {
            JSONArray arr = new JSONArray();
            try {
                String cur = prefs.getString("engine", "");
                if (cur.isEmpty() && tts != null) cur = tts.getDefaultEngine();
                for (TextToSpeech.EngineInfo e : tts.getEngines()) {
                    JSONObject o = new JSONObject();
                    o.put("name", e.name);
                    o.put("label", e.label);
                    o.put("selected", e.name.equals(cur));
                    arr.put(o);
                }
            } catch (Exception e) { }
            return arr.toString();
        }

        @JavascriptInterface
        public void setEngine(final String pkg) {
            prefs.edit().putString("engine", pkg == null ? "" : pkg).putString("voice", "").apply();
            runOnUiThread(() -> initTts());
        }

        @JavascriptInterface
        public void openTtsSettings() {
            runOnUiThread(() -> {
                try {
                    Intent i = new Intent("com.android.settings.TTS_SETTINGS");
                    i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(i);
                } catch (Exception e) {
                    try { startActivity(new Intent(android.provider.Settings.ACTION_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); } catch (Exception x) { }
                }
            });
        }

        @JavascriptInterface
        public void setVoice(final String name) {
            prefs.edit().putString("voice", name == null ? "" : name).apply();
            runOnUiThread(() -> applyVoice());
        }

        /** Fala com a voz natural do Gemini (com cache). Sem rede e sem cache, cai na voz do aparelho. */
        @JavascriptInterface
        public void speakAI(final int id, final String text, final String key, final String model, final String voice) {
            nStop();
            stopAi();
            runOnUiThread(() -> { if (tts != null) tts.stop(); });
            final int gen = playGen;
            activeAiId = id;
            speaking = true;
            if (!bargeIn) micPause(true);
            new Thread(() -> {
                Object[] r = loadOrFetchVoice(text, key, model, voice, true);
                if (gen != playGen) return;
                if (r == null) {
                    activeAiId = -1;
                    js("window.__vsrc&&__vsrc(" + JSONObject.quote("Voz offline: " + aiWhy) + ")");
                    speakNeural(text, id);
                    return;
                }
                js("window.__vsrc&&__vsrc('Voz online ativa')");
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
