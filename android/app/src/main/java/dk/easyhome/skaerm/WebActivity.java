package dk.easyhome.skaerm;

import android.app.Activity;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;

/**
 * Intern browser til sider, der kræver login (fx avisabonnementer som Jyllands-Posten).
 * Siden vises som i en almindelig browser, og login (cookies) huskes på skærmen, så man kun logger ind én gang.
 * Brugeren skriver selv sit login – easyHome ser det aldrig. ← går tilbage, × lukker. Lukker selv efter 20 min uden berøring.
 */
public class WebActivity extends Activity {
    private WebView web;
    private TextView host;
    private ProgressBar bar;
    private final Handler h = new Handler(Looper.getMainLooper());
    private final Runnable idle = this::finish;

    private int dp(float v) { return (int) TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, getResources().getDisplayMetrics()); }

    private TextView btn(String t) {
        TextView b = new TextView(this);
        b.setText(t); b.setTextColor(Color.WHITE); b.setTextSize(TypedValue.COMPLEX_UNIT_SP, 24); b.setGravity(Gravity.CENTER);
        GradientDrawable bg = new GradientDrawable(); bg.setColor(0x33FFFFFF); bg.setCornerRadius(dp(26)); b.setBackground(bg);
        b.setLayoutParams(new LinearLayout.LayoutParams(dp(52), dp(52)));
        return b;
    }

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        String url = getIntent().getStringExtra("url");
        if (url == null || !(url.startsWith("https://") || url.startsWith("http://"))) { finish(); return; }

        LinearLayout root = new LinearLayout(this); root.setOrientation(LinearLayout.VERTICAL); root.setBackgroundColor(0xFF111318);
        LinearLayout top = new LinearLayout(this); top.setOrientation(LinearLayout.HORIZONTAL); top.setGravity(Gravity.CENTER_VERTICAL);
        top.setPadding(dp(16), dp(12), dp(16), dp(12));
        TextView back = btn("←"); TextView close = btn("×");
        host = new TextView(this); host.setTextColor(0xCCFFFFFF); host.setTextSize(TypedValue.COMPLEX_UNIT_SP, 17); host.setSingleLine(true);
        host.setPadding(dp(16), 0, dp(16), 0);
        top.addView(back);
        top.addView(host, new LinearLayout.LayoutParams(0, -2, 1f));
        top.addView(close);
        root.addView(top, new LinearLayout.LayoutParams(-1, -2));
        bar = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal); bar.setMax(100);
        root.addView(bar, new LinearLayout.LayoutParams(-1, dp(3)));

        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setDatabaseEnabled(true);
        s.setLoadWithOverviewMode(true); s.setUseWideViewPort(true); s.setSupportZoom(true); s.setBuiltInZoomControls(true); s.setDisplayZoomControls(false);
        s.setMediaPlaybackRequiresUserGesture(true);
        CookieManager cm = CookieManager.getInstance(); cm.setAcceptCookie(true); cm.setAcceptThirdPartyCookies(web, true);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                String sc = r.getUrl().getScheme();
                return !("https".equals(sc) || "http".equals(sc)); // kun almindelige websider – ikke andre apps
            }
            @Override public void onPageStarted(WebView v, String u, android.graphics.Bitmap f) { setHost(u); }
            @Override public void onPageFinished(WebView v, String u) { setHost(u); CookieManager.getInstance().flush(); } // login gemmes med det samme
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onProgressChanged(WebView v, int p) { bar.setProgress(p); bar.setVisibility(p >= 100 ? View.INVISIBLE : View.VISIBLE); }
        });
        root.addView(web, new LinearLayout.LayoutParams(-1, 0, 1f));
        setContentView(root);

        back.setOnClickListener(v -> { if (web.canGoBack()) web.goBack(); else finish(); });
        close.setOnClickListener(v -> finish());
        web.setOnTouchListener((v, e) -> { bump(); return false; });
        web.loadUrl(url);
        bump();
    }

    private void setHost(String u) { try { String hh = Uri.parse(u).getHost(); host.setText(hh == null ? "" : hh.replaceFirst("^www\\.", "")); } catch (Exception ignored) { } }
    private void bump() { h.removeCallbacks(idle); h.postDelayed(idle, 20 * 60 * 1000); }

    @Override public void onBackPressed() { if (web != null && web.canGoBack()) web.goBack(); else super.onBackPressed(); }

    @Override protected void onDestroy() {
        h.removeCallbacksAndMessages(null);
        CookieManager.getInstance().flush();
        if (web != null) { web.stopLoading(); web.destroy(); }
        super.onDestroy();
    }
}
