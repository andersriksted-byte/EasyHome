package dk.easyhome.skaerm;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.admin.DevicePolicyManager;
import android.content.ComponentName;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;

import java.util.Collections;

/**
 * easyHome i fuld skærm: viser dashboardet, holder skærmen vågen og giver siden adgang til WiZ-lamperne
 * på det lokale net (via beskeder til "EasyHomeNative" – kun fra easyHomes egen adresse).
 */
public class MainActivity extends Activity {
    static final String ORIGIN = "https://andersriksted-byte.github.io";
    static final String APP_URL = ORIGIN + "/EasyHome/";
    private static final int FILE_REQ = 7;

    private WebView web;
    private Wiz wiz;
    private Cam cam;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private ValueCallback<Uri[]> fileCb;
    private boolean loadedOnce = false;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
                | WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED
                | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
        setShowWhenLocked(true);
        setTurnScreenOn(true);

        wiz = new Wiz(this);
        cam = new Cam(this);
        web = new WebView(this);
        applyBg(getSharedPreferences("app", MODE_PRIVATE).getInt("bg", 0xFF0E1014));
        setContentView(web);
        applyRender();

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setUserAgentString(s.getUserAgentString() + " EasyHomeApp/" + BuildConfigInfo.version(this));

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                String sch = r.getUrl().getScheme();
                if ("http".equals(sch) || "https".equals(sch)) return false;
                leftOnPurpose = true; // så kommer easyHome-knappen frem, og man kan komme tilbage
                try { startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl())); } catch (Exception ignored) { }
                return true;
            }

            @Override
            public void onPageFinished(WebView v, String url) { loadedOnce = true; }

            @Override
            public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                // Intet net endnu (fx lige efter strømsvigt): prøv igen om lidt
                if (r.isForMainFrame()) ui.postDelayed(() -> web.loadUrl(APP_URL), 15000);
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (fileCb != null) fileCb.onReceiveValue(null);
                fileCb = cb;
                try { startActivityForResult(p.createIntent(), FILE_REQ); } catch (Exception e) { fileCb = null; return false; }
                return true;
            }
        });
        web.setDownloadListener((url, ua, cd, mime, len) -> {
            leftOnPurpose = true; // en fil åbnes i en anden app: vis easyHome-knappen, så man kan komme tilbage
            try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (Exception ignored) { }
        });

        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            WebViewCompat.addWebMessageListener(web, "EasyHomeNative", Collections.singleton(ORIGIN),
                    (view, message, origin, isMainFrame, reply) -> {
                        if (!isMainFrame || message.getData() == null) return;
                        if (message.getData().contains("\"op\":\"close\"")) { ui.post(this::closeApp); return; }
                        if (message.getData().contains("\"op\":\"desktop\"")) { ui.post(this::openDesktop); return; }
                        // Kameraer (UniFi Protect) – ellers WiZ-lys
                        org.json.JSONObject in = null;
                        try { in = new org.json.JSONObject(message.getData()); } catch (Exception ignored) { }
                        // Sort skærm: har easyHome lov, slukkes skærmen helt (som afbryderknappen) – ellers skrues lyset helt ned
                        if (in != null && "dim".equals(in.optString("op"))) {
                            final boolean on = in.optBoolean("on"); final Object id = in.opt("id");
                            ui.post(() -> {
                                boolean off = false;
                                // "Tænd skærmen, når appen vises" skal slås fra først – ellers tænder Android skærmen igen med det samme (skærmen blinkede bare)
                                if (on && canLock()) { try { setTurnScreenOn(false); getWindow().clearFlags(WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON); dpm().lockNow(); off = true; } catch (Exception ignored) { } }
                                WindowManager.LayoutParams lp = getWindow().getAttributes();
                                lp.screenBrightness = on && !off ? 0.0f : WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE;
                                getWindow().setAttributes(lp);
                                try { reply.postMessage("{\"id\":" + org.json.JSONObject.wrap(id) + ",\"ok\":true,\"off\":" + off + "}"); } catch (Exception ignored) { }
                            });
                            return;
                        }
                        // Opdater appen: hent den nyeste udgave og lad Android installere den
                        if (in != null && "appUpdate".equals(in.optString("op"))) {
                            final Object id = in.opt("id");
                            ui.post(() -> AppUpdate.run(this, out -> ui.post(() -> {
                                try { org.json.JSONObject o = new org.json.JSONObject(out); o.put("id", id); reply.postMessage(o.toString()); } catch (Exception ignored) { }
                            })));
                            return;
                        }
                        // Må easyHome slukke skærmen? (status) / bed om lov (åbner Androids side, hvor man siger ja)
                        if (in != null && ("offStatus".equals(in.optString("op")) || "offAllow".equals(in.optString("op")))) {
                            final boolean ask = "offAllow".equals(in.optString("op")); final Object id = in.opt("id");
                            ui.post(() -> {
                                if (ask && !canLock()) {
                                    try {
                                        Intent it = new Intent(DevicePolicyManager.ACTION_ADD_DEVICE_ADMIN);
                                        it.putExtra(DevicePolicyManager.EXTRA_DEVICE_ADMIN, new ComponentName(this, AdminReceiver.class));
                                        it.putExtra(DevicePolicyManager.EXTRA_ADD_EXPLANATION, "Så kan easyHome slukke skærmen helt, når den ikke bruges. Et tryk tænder den igen.");
                                        startActivity(it);
                                    } catch (Exception ignored) { }
                                }
                                try { reply.postMessage("{\"id\":" + org.json.JSONObject.wrap(id) + ",\"ok\":true,\"admin\":" + canLock() + "}"); } catch (Exception ignored) { }
                            });
                            return;
                        }
                        // Øjet i easyHome: hold skærmen tændt (ellers bruges Androids egen slukketid)
                        if (in != null && "keepOn".equals(in.optString("op"))) {
                            final Object id = in.opt("id"); final boolean on = in.optBoolean("on");
                            ui.post(() -> {
                                /* skærmen holdes altid tændt af appen, som da det virkede – easyHome slukker selv */
                                try { reply.postMessage("{\"id\":" + org.json.JSONObject.wrap(id) + ",\"ok\":true}"); } catch (Exception ignored) { }
                            });
                            return;
                        }
                        // Temaets baggrundsfarve: vindue og WebView tegnes i den, så skærmen ikke blinker hvidt, når den tændes
                        if (in != null && "bg".equals(in.optString("op"))) {
                            final Object id = in.opt("id"); final String c = in.optString("c");
                            ui.post(() -> {
                                try { int col = android.graphics.Color.parseColor(c); getSharedPreferences("app", MODE_PRIVATE).edit().putInt("bg", col).apply(); applyBg(col); } catch (Exception ignored) { }
                                try { reply.postMessage("{\"id\":" + org.json.JSONObject.wrap(id) + ",\"ok\":true}"); } catch (Exception ignored) { }
                            });
                            return;
                        }
                        // Androids skærmindstillinger (her vælges slukketiden)
                        if (in != null && "displaySettings".equals(in.optString("op"))) {
                            final Object id = in.opt("id");
                            ui.post(() -> {
                                leftOnPurpose = true;
                                try { startActivity(new Intent(android.provider.Settings.ACTION_DISPLAY_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); } catch (Exception e) { openSettings(); }
                                try { reply.postMessage("{\"id\":" + org.json.JSONObject.wrap(id) + ",\"ok\":true}"); } catch (Exception ignored) { }
                            });
                            return;
                        }
                        // Tegning uden grafikkort (forsøg mod fejlprikker): gemmes på skærmen og bruges straks
                        if (in != null && "render".equals(in.optString("op"))) {
                            final Object id = in.opt("id"); final boolean set = in.has("sw"); final boolean sw = in.optBoolean("sw");
                            ui.post(() -> {
                                android.content.SharedPreferences sp = getSharedPreferences("app", MODE_PRIVATE);
                                if (set) { sp.edit().putBoolean("sw", sw).apply(); applyRender(); }
                                try { reply.postMessage("{\"id\":" + org.json.JSONObject.wrap(id) + ",\"ok\":true,\"sw\":" + sp.getBoolean("sw", false) + "}"); } catch (Exception ignored) { }
                            });
                            return;
                        }
                        // Oplæsning: Androids egen danske stemme siger en kort tekst ({text}) – fx Geminis bekræftelse
                        if (in != null && "speak".equals(in.optString("op"))) {
                            final Object id = in.opt("id"); final String txt = in.optString("text");
                            ui.post(() -> { boolean ok = speak(txt); try { reply.postMessage("{\"id\":" + org.json.JSONObject.wrap(id) + ",\"ok\":" + ok + "}"); } catch (Exception ignored) { } });
                            return;
                        }
                        // Tal ind (fx indkøb i Madro): Androids egen talegenkendelse på dansk – svarer med det, der blev sagt
                        if (in != null && "listen".equals(in.optString("op"))) {
                            final Object id = in.opt("id");
                            ui.post(() -> listen(id, reply));
                            return;
                        }
                        // Festlys: mikrofonen lytter, og de valgte lamper følger musikken ({on, ips, mode})
                        if (in != null && "disco".equals(in.optString("op"))) {
                            final Object id = in.opt("id"); final boolean want = in.optBoolean("on"); final org.json.JSONArray ips = in.optJSONArray("ips"); final String md = in.optString("mode", "color"); final boolean hasOn = in.has("on"); final org.json.JSONArray tips = in.optJSONArray("tips");
                            ui.post(() -> {
                                if (want && checkSelfPermission(android.Manifest.permission.RECORD_AUDIO) != android.content.pm.PackageManager.PERMISSION_GRANTED) {
                                    requestPermissions(new String[]{ android.Manifest.permission.RECORD_AUDIO }, 77);
                                    listenReply(reply, id, "{\"ok\":false,\"error\":\"Tillad mikrofonen, og tryk igen\",\"need\":\"permission\"}"); return;
                                }
                                if (want && ips != null) disco.start(ips, md, tips); else if (hasOn) disco.stop();
                                listenReply(reply, id, "{\"ok\":true,\"on\":" + disco.isOn() + "}");
                            });
                            return;
                        }
                        // Timere for lys: siden sender de næste tidspunkter; appen udfører dem selv – også når skærmen er slukket
                        if (in != null && "lytStatus".equals(in.optString("op"))) {
                            final Object id = in.opt("id");
                            new Thread(() -> { org.json.JSONObject st = LightTimers.status(getApplicationContext()); try { st.put("id", id); st.put("ok", true); } catch (Exception ignored) { } final String msg = st.toString(); ui.post(() -> { try { reply.postMessage(msg); } catch (Exception ignored) { } }); }).start();
                            return;
                        }
                        if (in != null && "lytSched".equals(in.optString("op"))) {
                            final Object id = in.opt("id"); final org.json.JSONArray ev = in.optJSONArray("events");
                            new Thread(() -> { int n = LightTimers.save(getApplicationContext(), ev); ui.post(() -> { try { reply.postMessage("{\"id\":" + org.json.JSONObject.wrap(id) + ",\"ok\":true,\"n\":" + n + "}"); } catch (Exception ignored) { } }); }).start();
                            return;
                        }
                        // Intern browser til sider med login (fx avisabonnementer) – login huskes på skærmen
                        if (in != null && "web".equals(in.optString("op"))) {
                            final Object id = in.opt("id"); final String url = in.optString("url");
                            ui.post(() -> {
                                try { startActivity(new Intent(this, WebActivity.class).putExtra("url", url)); } catch (Exception ignored) { }
                                try { reply.postMessage("{\"id\":" + org.json.JSONObject.wrap(id) + ",\"ok\":true}"); } catch (Exception ignored) { }
                            });
                            return;
                        }
                        if (in != null && Cam.isCam(in.optString("op"))) {
                            cam.handle(in, out -> ui.post(() -> { try { reply.postMessage(out); } catch (Exception ignored) { } }));
                            return;
                        }
                        wiz.handle(message.getData(), out -> ui.post(() -> {
                            try { reply.postMessage(out); } catch (Exception ignored) { }
                        }));
                    });
        }

        if (saved != null) web.restoreState(saved);
        else web.loadUrl(APP_URL);
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        if (req == FILE_REQ && fileCb != null) {
            fileCb.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(res, data));
            fileCb = null;
            return;
        }
        super.onActivityResult(req, res, data);
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    private DevicePolicyManager dpm() { return (DevicePolicyManager) getSystemService(DEVICE_POLICY_SERVICE); }
    private void applyKeepOn() {
        if (getSharedPreferences("app", MODE_PRIVATE).getBoolean("keepOn", true)) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    }
    private void applyRender() { boolean sw = getSharedPreferences("app", MODE_PRIVATE).getBoolean("sw", false); web.setLayerType(sw ? View.LAYER_TYPE_SOFTWARE : View.LAYER_TYPE_HARDWARE, null); }
    private boolean canLock() { try { return dpm().isAdminActive(new ComponentName(this, AdminReceiver.class)); } catch (Exception e) { return false; } }

    private void applyBg(int col) {
        try { getWindow().setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(col)); } catch (Exception ignored) { }
        try { if (web != null) web.setBackgroundColor(col); } catch (Exception ignored) { }
    }

    @Override
    protected void onResume() {
        super.onResume();
        // Skærmen er tændt igen: easyHome må igen selv tænde skærmen (fx efter strømsvigt)
        try { if (((android.os.PowerManager) getSystemService(POWER_SERVICE)).isInteractive()) { setTurnScreenOn(true); getWindow().addFlags(WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON); } } catch (Exception ignored) { }
        hideBars();
        web.onResume();
        bubbleH.removeCallbacksAndMessages(null); Bubble.hide(this);
        // Skærmen er tændt igen (fx med et tryk): siden vågner og viser forsiden
        if (loadedOnce) web.evaluateJavascript("window.__easyWake && window.__easyWake()", null);
        if (!loadedOnce) web.loadUrl(APP_URL);
    }

    @Override
    public void onWindowFocusChanged(boolean has) {
        super.onWindowFocusChanged(has);
        // easyHome er fremme igen (fx efter en Android-dialog): den runde hjem-knap skal væk
        if (has) { hideBars(); bubbleH.removeCallbacksAndMessages(null); Bubble.hide(this); }
    }

    private void hideBars() {
        WindowInsetsController c = getWindow().getInsetsController();
        if (c != null) {
            c.hide(WindowInsets.Type.statusBars() | WindowInsets.Type.navigationBars());
            c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                    | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION);
        }
    }

    // "Luk app" fra siden: åbner Androids indstillinger, mens easyHome bliver liggende i baggrunden.
    // En lille rund easyHome-knap svæver så nederst til venstre, så man altid kan komme tilbage – også på skærme uden knapper/bevægelser.
    // Første gang skal appen have lov til at "Vise over andre apps": så åbnes den side, og easyHome kommer selv tilbage, når der er sagt ja.
    private final Handler bubbleH = new Handler(Looper.getMainLooper());
    private void closeApp() {
        if (!Bubble.allowed(this)) {
            leftOnPurpose = true;
            try { startActivity(new Intent(android.provider.Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + getPackageName())).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); } catch (Exception e) { openSettings(); return; }
            final long until = System.currentTimeMillis() + 120000;
            bubbleH.postDelayed(new Runnable() { public void run() {
                if (Bubble.allowed(MainActivity.this)) { leftOnPurpose = true; Bubble.home(MainActivity.this); return; }
                if (System.currentTimeMillis() < until) bubbleH.postDelayed(this, 600);
            } }, 600);
            return;
        }
        openSettings();
    }
    // Knappen vises kun, når man selv har forladt easyHome med "Åbn Android-indstillinger" – aldrig når skærmen slukkes eller vækkes
    private boolean leftOnPurpose = false;
    // "Andre apps": åbner skærmens egen startskærm (skrivebordet med de andre apps). easyHome-knappen svæver i hjørnet, så man kan komme tilbage.
    private void openDesktop() {
        if (!Bubble.allowed(this)) { closeApp(); return; }
        try {
            Intent home = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME);
            for (android.content.pm.ResolveInfo ri : getPackageManager().queryIntentActivities(home, 0)) {
                if (ri.activityInfo == null || getPackageName().equals(ri.activityInfo.packageName)) continue;
                if ("com.android.settings".equals(ri.activityInfo.packageName)) continue; // "FallbackHome" er ikke et skrivebord
                leftOnPurpose = true;
                startActivity(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME)
                        .setComponent(new ComponentName(ri.activityInfo.packageName, ri.activityInfo.name)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
                return;
            }
        } catch (Exception ignored) { }
        openSettings(); // intet andet skrivebord fundet: Androids indstillinger
    }
    private void openSettings() {
        leftOnPurpose = true;
        try { startActivity(new Intent(android.provider.Settings.ACTION_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); } catch (Exception ignored) { }
    }

    @Override
    protected void onStart() { super.onStart(); leftOnPurpose = false; bubbleH.removeCallbacksAndMessages(null); Bubble.hide(this); }

    @Override
    protected void onStop() {
        super.onStop();
        // Vis knappen, når easyHome ikke længere er fremme (men ikke over easyHomes egne skærme, fx kameraerne)
        // Ikke når skærmen er slukket (sort skærm / afbryderknap) – så ville knappen ligge der, når skærmen tændes igen
        bubbleH.postDelayed(() -> {
            boolean screenOn = true; try { screenOn = ((android.os.PowerManager) getSystemService(POWER_SERVICE)).isInteractive(); } catch (Exception ignored) { }
            if (leftOnPurpose && !isFinishing() && !hasWindowFocus() && Bubble.ours == 0 && screenOn) Bubble.show(this);
        }, 600);
    }

    @Override
    public void onBackPressed() {
        // Tilbage går kun tilbage inde i easyHome – lukker aldrig appen ved et uheld
        if (web.canGoBack()) web.goBack();
        else if (!String.valueOf(web.getUrl()).startsWith(APP_URL)) web.loadUrl(APP_URL);
    }

    // ---------- Oplæsning (TextToSpeech på dansk) ----------
    private android.speech.tts.TextToSpeech tts; private boolean ttsReady; private String ttsPending;
    private boolean speak(String txt) {
        if (txt == null || txt.trim().isEmpty()) return false;
        if (tts == null) {
            ttsPending = txt;
            tts = new android.speech.tts.TextToSpeech(getApplicationContext(), st -> {
                ttsReady = st == android.speech.tts.TextToSpeech.SUCCESS;
                if (ttsReady) { try { tts.setLanguage(new java.util.Locale("da", "DK")); } catch (Exception ignored) { } if (ttsPending != null) { tts.speak(ttsPending, android.speech.tts.TextToSpeech.QUEUE_FLUSH, null, "eh"); ttsPending = null; } }
            });
            return true;
        }
        if (!ttsReady) { ttsPending = txt; return true; }
        return tts.speak(txt, android.speech.tts.TextToSpeech.QUEUE_FLUSH, null, "eh") == android.speech.tts.TextToSpeech.SUCCESS;
    }

    // ---------- Talegenkendelse ----------
    private android.speech.SpeechRecognizer speech;
    private final Disco disco = new Disco();
    private void listenReply(androidx.webkit.JavaScriptReplyProxy reply, Object id, String json) {
        try { org.json.JSONObject o = new org.json.JSONObject(json); o.put("id", id); reply.postMessage(o.toString()); } catch (Exception ignored) { }
    }
    private void listen(Object id, androidx.webkit.JavaScriptReplyProxy reply) {
        if (checkSelfPermission(android.Manifest.permission.RECORD_AUDIO) != android.content.pm.PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{ android.Manifest.permission.RECORD_AUDIO }, 77);
            listenReply(reply, id, "{\"ok\":false,\"error\":\"Tillad mikrofonen, og tryk igen\",\"need\":\"permission\"}");
            return;
        }
        if (!android.speech.SpeechRecognizer.isRecognitionAvailable(this) && !(android.os.Build.VERSION.SDK_INT >= 31 && android.speech.SpeechRecognizer.isOnDeviceRecognitionAvailable(this))) {
            listenReply(reply, id, "{\"ok\":false,\"error\":\"Skærmen har ingen talegenkendelse (Google-appen mangler)\"}");
            return;
        }
        // Genkenderen laves én gang og genbruges (en ny hver gang gav en fejl ved første tryk)
        if (speech == null) {
            boolean cloud = android.speech.SpeechRecognizer.isRecognitionAvailable(this);
            if (!cloud && android.os.Build.VERSION.SDK_INT >= 31) speech = android.speech.SpeechRecognizer.createOnDeviceSpeechRecognizer(this);
            else speech = android.speech.SpeechRecognizer.createSpeechRecognizer(this);
        } else { try { speech.cancel(); } catch (Exception ignored) { } }
        final boolean[] done = { false }; final boolean[] retried = { false }; final Intent[] lastIntent = { null };
        disco.pause(); // festlyset slipper mikrofonen, mens der tales
        speech.setRecognitionListener(new android.speech.RecognitionListener() {
            public void onReadyForSpeech(Bundle b) { }
            public void onBeginningOfSpeech() { }
            public void onRmsChanged(float v) { }
            public void onBufferReceived(byte[] b) { }
            public void onEndOfSpeech() { }
            public void onPartialResults(Bundle b) { }
            public void onEvent(int t, Bundle b) { }
            public void onError(int e) {
                if (done[0]) return;
                // Første gang kan genkendelsen melde "optaget"/"klientfejl", før den er klar – prøv selv igen én gang
                if (!retried[0] && (e == android.speech.SpeechRecognizer.ERROR_CLIENT || e == android.speech.SpeechRecognizer.ERROR_RECOGNIZER_BUSY || e == 11)) {
                    retried[0] = true; ui.postDelayed(() -> { try { speech.cancel(); speech.startListening(lastIntent[0]); } catch (Exception ignored) { } }, 400); return;
                }
                done[0] = true;
                String msg = e == android.speech.SpeechRecognizer.ERROR_NO_MATCH || e == android.speech.SpeechRecognizer.ERROR_SPEECH_TIMEOUT ? "Jeg hørte ikke noget – prøv igen" : e == android.speech.SpeechRecognizer.ERROR_NETWORK || e == android.speech.SpeechRecognizer.ERROR_NETWORK_TIMEOUT ? "Talegenkendelsen kræver internet" : e == android.speech.SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS ? "Tillad mikrofonen, og tryk igen" : "Talegenkendelsen fejlede (" + e + ")";
                listenReply(reply, id, "{\"ok\":false,\"error\":" + org.json.JSONObject.quote(msg) + "}");
                ui.postDelayed(disco::resume, 300);
            }
            public void onResults(Bundle b) {
                if (done[0]) return; done[0] = true;
                java.util.ArrayList<String> r = b.getStringArrayList(android.speech.SpeechRecognizer.RESULTS_RECOGNITION);
                org.json.JSONArray a = new org.json.JSONArray(); if (r != null) for (String x : r) a.put(x);
                ui.postDelayed(disco::resume, 300);
                listenReply(reply, id, "{\"ok\":true,\"text\":" + org.json.JSONObject.quote(r != null && !r.isEmpty() ? r.get(0) : "") + ",\"alts\":" + a + "}");
            }
        });
        Intent it = new Intent(android.speech.RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        it.putExtra(android.speech.RecognizerIntent.EXTRA_LANGUAGE_MODEL, android.speech.RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        it.putExtra(android.speech.RecognizerIntent.EXTRA_LANGUAGE, "da-DK");
        it.putExtra(android.speech.RecognizerIntent.EXTRA_MAX_RESULTS, 3);
        it.putExtra(android.speech.RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 2000L);
        it.putExtra(android.speech.RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS, 2000L);
        lastIntent[0] = it;
        try { speech.startListening(it); } catch (Exception e) { listenReply(reply, id, "{\"ok\":false,\"error\":" + org.json.JSONObject.quote("Mikrofonen kunne ikke startes") + "}"); }
    }

    @Override
    protected void onDestroy() {
        try { if (speech != null) speech.destroy(); } catch (Exception ignored) { }
        try { if (tts != null) tts.shutdown(); } catch (Exception ignored) { }
        disco.stop();
        wiz.close();
        cam.close();
        web.destroy();
        super.onDestroy();
    }
}
