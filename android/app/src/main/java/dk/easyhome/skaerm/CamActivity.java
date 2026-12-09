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
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.widget.FrameLayout;
import android.widget.GridLayout;
import android.widget.TextView;

import androidx.media3.common.MediaItem;
import androidx.media3.common.PlaybackException;
import androidx.media3.common.Player;
import androidx.media3.exoplayer.ExoPlayer;
import androidx.media3.exoplayer.rtsp.RtspMediaSource;
import androidx.media3.ui.AspectRatioFrameLayout;
import androidx.media3.ui.PlayerView;

import java.util.ArrayList;

/**
 * Livevideo fra kameraerne i fuld skærm. Et eller flere kameraer i et gitter; tryk på et kamera for at se det alene,
 * tryk igen for at komme tilbage til alle. × eller Tilbage lukker. Lukker selv efter 10 minutter.
 */
public class CamActivity extends Activity {
    private final ArrayList<ExoPlayer> players = new ArrayList<>();
    private final ArrayList<View> tiles = new ArrayList<>();
    private GridLayout grid;
    private int solo = -1;
    private final Handler h = new Handler(Looper.getMainLooper());

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        ArrayList<String> urls = getIntent().getStringArrayListExtra("urls");
        ArrayList<String> names = getIntent().getStringArrayListExtra("names");
        ArrayList<String> alts = getIntent().getStringArrayListExtra("alts");
        if (urls == null || urls.isEmpty()) { finish(); return; }

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.BLACK);
        grid = new GridLayout(this);
        root.addView(grid, new FrameLayout.LayoutParams(-1, -1));
        for (int i = 0; i < urls.size(); i++) tiles.add(tile(urls.get(i), names != null && i < names.size() ? names.get(i) : "", i, alts != null && i < alts.size() ? alts.get(i) : ""));
        layoutGrid();

        TextView x = new TextView(this);
        x.setText("✕"); x.setTextColor(Color.WHITE); x.setTextSize(TypedValue.COMPLEX_UNIT_SP, 26); x.setGravity(Gravity.CENTER);
        GradientDrawable bg = new GradientDrawable(); bg.setShape(GradientDrawable.OVAL); bg.setColor(0x99000000); x.setBackground(bg);
        int s = dp(64);
        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(s, s, Gravity.TOP | Gravity.END); lp.setMargins(0, dp(20), dp(20), 0);
        x.setOnClickListener(v -> finish());
        root.addView(x, lp);
        setContentView(root);
        h.postDelayed(this::finish, 10 * 60_000);
    }

    private View tile(String url0, String name, int i, String alt) {
        FrameLayout f = new FrameLayout(this);
        PlayerView pv = new PlayerView(this);
        pv.setUseController(false);
        pv.setResizeMode(AspectRatioFrameLayout.RESIZE_MODE_FIT);
        pv.setShutterBackgroundColor(Color.BLACK);
        f.addView(pv, new FrameLayout.LayoutParams(-1, -1));
        TextView t = new TextView(this);
        t.setText(name); t.setTextColor(Color.WHITE); t.setTextSize(TypedValue.COMPLEX_UNIT_SP, 18);
        t.setPadding(dp(14), dp(8), dp(14), dp(8));
        GradientDrawable bg = new GradientDrawable(); bg.setCornerRadius(dp(12)); bg.setColor(0x88000000); t.setBackground(bg);
        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(-2, -2, Gravity.BOTTOM | Gravity.START); lp.setMargins(dp(16), 0, 0, dp(16));
        if (!name.isEmpty()) f.addView(t, lp);
        TextView err = new TextView(this);
        err.setTextColor(0xFFFFB4B4); err.setTextSize(TypedValue.COMPLEX_UNIT_SP, 16); err.setGravity(Gravity.CENTER); err.setVisibility(View.GONE);
        f.addView(err, new FrameLayout.LayoutParams(-1, -1));

        ExoPlayer pl = new ExoPlayer.Builder(this).build();
        pl.setVolume(0f);
        pv.setPlayer(pl);
        players.add(pl);
        final String[] cur = { url0 };
        final boolean[] triedTls = { false };
        final boolean[] shown = { false };
        final boolean[] usedAlt = { alt == null || alt.isEmpty() };
        // Kommer der intet billede (fx fordi skærmen ikke kan afspille kameraets højeste kvalitet), skiftes til en lavere kvalitet
        final Runnable fallback = new Runnable() { @Override public void run() {
            if (shown[0] || usedAlt[0]) return;
            usedAlt[0] = true; cur[0] = alt; triedTls[0] = false; play(pl, toRtsp(alt));
        } };
        h.postDelayed(fallback, 7000);
        pl.addListener(new Player.Listener() {
            @Override public void onPlayerError(PlaybackException e) {
                // Prøv den krypterede udgave, hvis den ukrypterede ikke virker – ellers vis fejlen og prøv igen om lidt
                String url = cur[0]; String plain = toRtsp(url);
                if (!triedTls[0] && !plain.equals(url)) { triedTls[0] = true; play(pl, url); return; }
                if (!usedAlt[0]) { h.removeCallbacks(fallback); fallback.run(); return; }
                err.setText("Kan ikke vise " + (name.isEmpty() ? "kameraet" : name) + "\n" + e.getErrorCodeName());
                err.setVisibility(View.VISIBLE);
                h.postDelayed(() -> { err.setVisibility(View.GONE); triedTls[0] = false; play(pl, plain); }, 8000);
            }
            @Override public void onPlaybackStateChanged(int st) { if (st == Player.STATE_READY) err.setVisibility(View.GONE); }
            @Override public void onRenderedFirstFrame() { shown[0] = true; }
        });
        play(pl, toRtsp(url0));
        f.setOnClickListener(v -> { solo = solo == i ? -1 : i; layoutGrid(); });
        return f;
    }

    private void play(ExoPlayer pl, String u) {
        pl.setMediaSource(new RtspMediaSource.Factory().setForceUseRtpTcp(true).setTimeoutMs(8000).createMediaSource(MediaItem.fromUri(Uri.parse(u))));
        pl.prepare();
        pl.setPlayWhenReady(true);
    }

    // rtsps://ip:7441/alias?enableSrtp → rtsp://ip:7447/alias
    static String toRtsp(String u) {
        if (!u.startsWith("rtsps://")) return u;
        return "rtsp://" + u.substring(8).replaceFirst(":7441/", ":7447/").replaceFirst("\\?enableSrtp$", "");
    }

    // Videovisningerne bliver hængende i gitteret hele tiden (bliver de taget ud og sat ind igen, mister de billedet og bliver sorte).
    // Ét kamera i stor: de andre skjules bare, og det valgte fylder hele skærmen.
    private void layoutGrid() {
        int n = solo >= 0 ? 1 : tiles.size();
        boolean land = getResources().getDisplayMetrics().widthPixels > getResources().getDisplayMetrics().heightPixels;
        int cols = n == 1 ? 1 : n == 2 ? (land ? 2 : 1) : n <= 4 ? 2 : (land ? 3 : 2);
        int rows = (n + cols - 1) / cols;
        int k = 0;
        for (int i = 0; i < tiles.size(); i++) {
            View t = tiles.get(i);
            boolean show = solo < 0 || solo == i;
            GridLayout.LayoutParams lp;
            if (show) { lp = new GridLayout.LayoutParams(GridLayout.spec(k / cols, 1f), GridLayout.spec(k % cols, 1f)); k++; }
            else lp = new GridLayout.LayoutParams(GridLayout.spec(0, 1f), GridLayout.spec(0, 1f));
            lp.width = 0; lp.height = 0; lp.setMargins(dp(2), dp(2), dp(2), dp(2));
            t.setLayoutParams(lp);
            t.setVisibility(show ? View.VISIBLE : View.GONE);
            if (t.getParent() == null) grid.addView(t);
            ExoPlayer pl = players.get(i);
            pl.setPlayWhenReady(true);
            // Et kamera, der var sat på pause, startes forfra (en livestrøm kan ikke fortsætte efter en pause)
            if (show && pl.getPlaybackState() == Player.STATE_IDLE) pl.prepare();
        }
        grid.setColumnCount(cols); grid.setRowCount(rows);
        grid.requestLayout();
    }

    private int dp(int v) { return Math.round(v * getResources().getDisplayMetrics().density); }

    @Override
    public void onWindowFocusChanged(boolean has) {
        super.onWindowFocusChanged(has);
        if (!has) return;
        WindowInsetsController c = getWindow().getInsetsController();
        if (c != null) { c.hide(WindowInsets.Type.statusBars() | WindowInsets.Type.navigationBars()); c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE); }
    }

    @Override
    public void onBackPressed() { if (solo >= 0) { solo = -1; layoutGrid(); } else finish(); }

    @Override
    protected void onStop() { super.onStop(); Bubble.ours = Math.max(0, Bubble.ours - 1); for (ExoPlayer p : players) p.setPlayWhenReady(false); }

    @Override
    protected void onStart() { super.onStart(); Bubble.ours++; Bubble.hide(this); if (grid != null) layoutGrid(); }

    @Override
    protected void onDestroy() { h.removeCallbacksAndMessages(null); for (ExoPlayer p : players) p.release(); super.onDestroy(); }
}
