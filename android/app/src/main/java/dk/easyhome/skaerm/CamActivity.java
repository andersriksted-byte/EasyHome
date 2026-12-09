package dk.easyhome.skaerm;

import android.app.Activity;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.TypedValue;
import android.view.GestureDetector;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.widget.FrameLayout;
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
    private final ArrayList<Runnable> restarts = new ArrayList<>();
    private FrameLayout grid;
    private int solo = -1;
    private GestureDetector swipe;
    private boolean swiped = false;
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
        grid = new FrameLayout(this);
        root.addView(grid, new FrameLayout.LayoutParams(-1, -1));
        // Placeringen regnes ud fra skærmens størrelse (og igen, hvis den ændrer sig)
        grid.addOnLayoutChangeListener((gv, gl, gt, gr, gb, gol, got, gor, gob) -> { if (gr - gl != gor - gol || gb - gt != gob - got) grid.post(this::layoutGrid); });
        for (int i = 0; i < urls.size(); i++) tiles.add(tile(urls.get(i), names != null && i < names.size() ? names.get(i) : "", i, alts != null && i < alts.size() ? alts.get(i) : ""));
        int st = getIntent().getIntExtra("start", -1);
        if (st >= 0 && st < tiles.size() && tiles.size() > 1) solo = st; else if (tiles.size() == 1) solo = -1;
        layoutGrid();
        // Swipe til siden: næste/forrige kamera (i stor visning)
        swipe = new GestureDetector(this, new GestureDetector.SimpleOnGestureListener() {
            @Override public boolean onFling(MotionEvent a, MotionEvent b, float vx, float vy) {
                if (a == null || solo < 0 || tiles.size() < 2) return false;
                float dx = b.getX() - a.getX(), dy = b.getY() - a.getY();
                if (Math.abs(dx) < dp(80) || Math.abs(dx) < Math.abs(dy) * 1.5f) return false;
                int n = tiles.size(); solo = ((solo + (dx < 0 ? 1 : -1)) % n + n) % n; swiped = true; layoutGrid();
                return true;
            }
        });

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
        PlayerView pv = (PlayerView) getLayoutInflater().inflate(R.layout.cam_player, f, false);
        pv.setUseController(false);
        pv.setResizeMode(AspectRatioFrameLayout.RESIZE_MODE_FIT);
        f.addView(pv, new FrameLayout.LayoutParams(-1, -1));
        TextView t = new TextView(this);
        t.setText(name); t.setTextColor(Color.WHITE); t.setTextSize(TypedValue.COMPLEX_UNIT_SP, 18);
        t.setPadding(dp(14), dp(8), dp(14), dp(8));
        GradientDrawable bg = new GradientDrawable(); bg.setCornerRadius(dp(12)); bg.setColor(0x88000000); t.setBackground(bg);
        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(-2, -2, Gravity.BOTTOM | Gravity.START); lp.setMargins(dp(16), 0, 0, dp(16));
        if (!name.isEmpty()) f.addView(t, lp);
        TextView info = new TextView(this);
        info.setTextColor(0xCCFFFFFF); info.setTextSize(TypedValue.COMPLEX_UNIT_SP, 14); info.setPadding(dp(12), dp(8), dp(12), dp(8));
        GradientDrawable ib = new GradientDrawable(); ib.setCornerRadius(dp(10)); ib.setColor(0x66000000); info.setBackground(ib);
        FrameLayout.LayoutParams ilp = new FrameLayout.LayoutParams(-2, -2, Gravity.TOP | Gravity.START); ilp.setMargins(dp(16), dp(16), 0, 0);
        info.setText("Forbinder …");
        TextView err = new TextView(this);
        err.setTextColor(0xFFFFB4B4); err.setTextSize(TypedValue.COMPLEX_UNIT_SP, 16); err.setGravity(Gravity.CENTER); err.setVisibility(View.GONE);
        f.addView(err, new FrameLayout.LayoutParams(-1, -1));
        f.addView(info, ilp);

        ExoPlayer pl = new ExoPlayer.Builder(this).build();
        pl.setVolume(0f);
        pv.setPlayer(pl);
        players.add(pl);
        final String[] cur = { url0 };
        final boolean[] triedTls = { false };
        final boolean[] shown = { false };
        final int[] tries = { 0 };
        final boolean[] usedAlt = { alt == null || alt.isEmpty() };
        // Kommer der intet billede (fx fordi skærmen ikke kan afspille kameraets højeste kvalitet), skiftes til en lavere kvalitet
        final Runnable fallback = new Runnable() { @Override public void run() {
            if (shown[0] || usedAlt[0]) return;
            usedAlt[0] = true; cur[0] = alt; triedTls[0] = false; info.setText("Intet billede – prøver lavere kvalitet …"); play(pl, toRtsp(alt));
        } };
        // Ingen automatisk nedgradering på tid: det tager bare et øjeblik at få forbindelse (især med flere kameraer)
        pl.addListener(new Player.Listener() {
            @Override public void onPlayerError(PlaybackException e) {
                tries[0]++; long wait = Math.min(15000, 1500L * tries[0]);
                info.setVisibility(View.VISIBLE); info.setText("Afbrudt – forbinder igen (" + tries[0] + ") · " + e.getErrorCodeName() + (e.getCause() != null ? " · " + e.getCause().getClass().getSimpleName() + ": " + e.getCause().getMessage() : ""));
                h.postDelayed(() -> { shown[0] = false; if (f.getVisibility() == View.VISIBLE) play(pl, toRtsp(cur[0])); }, wait);
            }
            @Override public void onPlaybackStateChanged(int st) {
                if (st == Player.STATE_READY) err.setVisibility(View.GONE);
                // Strømmen sluttede (NVR'en lukkede den): forbind igen
                if (st == Player.STATE_ENDED) { info.setVisibility(View.VISIBLE); info.setText("Strømmen stoppede – forbinder igen …"); h.postDelayed(() -> play(pl, toRtsp(cur[0])), 1500); }
                if (st == Player.STATE_BUFFERING && shown[0]) { info.setVisibility(View.VISIBLE); info.setText("Venter på billede …"); }
                if (st == Player.STATE_READY && shown[0]) info.setVisibility(View.GONE);
            }
            @Override public void onRenderedFirstFrame() { shown[0] = true; info.setText(info.getText() + " ✓"); h.postDelayed(() -> { if (shown[0]) info.setVisibility(View.GONE); }, 4000); }
            @Override public void onVideoSizeChanged(androidx.media3.common.VideoSize v) { if (v.width > 0) info.setText(v.width + "×" + v.height + (usedAlt[0] && alt != null && !alt.isEmpty() ? " · lavere kvalitet" : "")); }
            @Override public void onTracksChanged(androidx.media3.common.Tracks t) {
                // Kan skærmen ikke afspille videoen (fx for høj opløsning), siges det – og der skiftes til lavere kvalitet
                boolean hasVideo = false, playable = false;
                for (androidx.media3.common.Tracks.Group g : t.getGroups()) if (g.getType() == androidx.media3.common.C.TRACK_TYPE_VIDEO) { hasVideo = true; for (int k = 0; k < g.length; k++) if (g.isTrackSupported(k)) playable = true; }
                if (hasVideo && !playable) { info.setText("Skærmen kan ikke vise denne kvalitet"); if (!usedAlt[0]) { h.removeCallbacks(fallback); fallback.run(); } }
            }
        });
        play(pl, toRtsp(url0));
        // Vagthund: står billedet stille (ingen fejl, men videoen går ikke videre), forbindes der igen
        final long[] last = { -1 }; final int[] still = { 0 }; final long[] waitSince = { System.currentTimeMillis() };
        h.postDelayed(new Runnable() { @Override public void run() {
            if (isFinishing() || isDestroyed()) return;
            try { if (f.getVisibility() == View.VISIBLE && pl.getPlayWhenReady() && shown[0]) {
                long pos = pl.getCurrentPosition();
                if (pos == last[0]) still[0]++; else still[0] = 0;
                last[0] = pos;
                if (still[0] >= 2) { still[0] = 0; last[0] = -1; info.setVisibility(View.VISIBLE); info.setText("Billedet frøs – forbinder igen …"); shown[0] = false; play(pl, toRtsp(cur[0])); }
            } else if (f.getVisibility() == View.VISIBLE && !shown[0] && System.currentTimeMillis() - waitSince[0] > 12000) {
                waitSince[0] = System.currentTimeMillis(); info.setVisibility(View.VISIBLE); info.setText("Intet billede – forbinder igen …"); play(pl, toRtsp(cur[0]));
            } else { still[0] = 0; last[0] = -1; } } catch (Exception ignored) { }
            h.postDelayed(this, 2500);
        } }, 4000);
        // Start forfra med en helt ny forbindelse (bruges når kameraet vises igen efter et swipe)
        restarts.add(() -> { shown[0] = false; still[0] = 0; last[0] = -1; waitSince[0] = System.currentTimeMillis(); info.setVisibility(View.VISIBLE); info.setText("Forbinder …"); play(pl, toRtsp(cur[0])); });
        f.setOnClickListener(v -> { solo = solo == i ? -1 : i; layoutGrid(); });
        return f;
    }

    private void play(ExoPlayer pl, String u) {
        // TCP gennem RTSP-forbindelsen (mest stabilt med UniFi), længere ventetid, og ingen lyd (lydsporet gav afbrydelser)
        pl.setTrackSelectionParameters(pl.getTrackSelectionParameters().buildUpon().setTrackTypeDisabled(androidx.media3.common.C.TRACK_TYPE_AUDIO, true).build());
        pl.setMediaSource(new RtspMediaSource.Factory().setForceUseRtpTcp(true).setTimeoutMs(20000).createMediaSource(MediaItem.fromUri(Uri.parse(u))));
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
        int W = grid.getWidth(), H = grid.getHeight();
        if (W == 0 || H == 0) { W = getResources().getDisplayMetrics().widthPixels; H = getResources().getDisplayMetrics().heightPixels; }
        boolean land = W > H;
        int cols = n == 1 ? 1 : n == 2 ? (land ? 2 : 1) : n <= 4 ? 2 : (land ? 3 : 2);
        int rows = (n + cols - 1) / cols;
        int m = dp(2); int cw = W / cols, ch = H / rows;
        int k = 0;
        for (int i = 0; i < tiles.size(); i++) {
            View t = tiles.get(i);
            boolean show = solo < 0 || solo == i;
            // Almindelig placering med marginer (ingen gitter-regler, der kan få appen til at gå ned)
            FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(cw - 2 * m, ch - 2 * m);
            int pos = show ? k++ : 0;
            lp.leftMargin = (pos % cols) * cw + m; lp.topMargin = (pos / cols) * ch + m;
            t.setLayoutParams(lp);
            t.setVisibility(show ? View.VISIBLE : View.GONE);
            if (t.getParent() == null) grid.addView(t);
            ExoPlayer pl = players.get(i);
            // Skjulte kameraer lukkes helt (forbindelsen til NVR'en frigives – ellers løb den tør efter nogle swipes)
            if (!show) { if (pl.getPlaybackState() != Player.STATE_IDLE || pl.getMediaItemCount() > 0) { pl.stop(); pl.clearMediaItems(); } continue; }
            pl.setPlayWhenReady(true);
            // Et kamera, der var lukket, startes med en ny forbindelse
            if (pl.getMediaItemCount() == 0 && i < restarts.size()) restarts.get(i).run();
        }
    }

    @Override
    public boolean dispatchTouchEvent(MotionEvent e) {
        if (swipe != null) swipe.onTouchEvent(e);
        // Et swipe må ikke samtidig tælle som et tryk (som ville skifte til alle kameraer)
        if (swiped) { if (e.getActionMasked() == MotionEvent.ACTION_UP || e.getActionMasked() == MotionEvent.ACTION_CANCEL) { swiped = false; MotionEvent c = MotionEvent.obtain(e); c.setAction(MotionEvent.ACTION_CANCEL); super.dispatchTouchEvent(c); c.recycle(); return true; } }
        return super.dispatchTouchEvent(e);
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
