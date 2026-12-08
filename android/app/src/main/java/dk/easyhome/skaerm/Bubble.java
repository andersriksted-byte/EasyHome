package dk.easyhome.skaerm;

import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.PixelFormat;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.provider.Settings;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.widget.FrameLayout;
import android.widget.ImageView;

/**
 * "Tilbage til easyHome": en lille rund knap, der svæver nederst til venstre, når easyHome ikke er i forgrunden
 * (fx i Android-indstillinger eller Chrome). Skærme uden knapper/bevægelser kan ellers ikke komme tilbage.
 * Kræver tilladelsen "Vis over andre apps". Knappen kan flyttes ved at trække i den.
 */
final class Bubble {
    private static View view;
    static int ours = 0; // antal af easyHomes egne skærmbilleder, der er fremme (så knappen ikke vises over dem)

    static boolean allowed(Context c) { return Settings.canDrawOverlays(c); }

    static void show(Context ctx) {
        Context c = ctx.getApplicationContext();
        if (view != null || !allowed(c) || ours > 0) return;
        WindowManager wm = (WindowManager) c.getSystemService(Context.WINDOW_SERVICE);
        float d = c.getResources().getDisplayMetrics().density;
        int size = Math.round(68 * d);

        FrameLayout f = new FrameLayout(c);
        GradientDrawable bg = new GradientDrawable(); bg.setShape(GradientDrawable.OVAL); bg.setColor(0xF01F6F5C); bg.setStroke(Math.round(3 * d), Color.WHITE);
        f.setBackground(bg); f.setElevation(12 * d);
        ImageView ic = new ImageView(c); ic.setImageResource(R.drawable.ic_house); ic.setColorFilter(Color.WHITE);
        int pad = Math.round(16 * d);
        FrameLayout.LayoutParams ip = new FrameLayout.LayoutParams(-1, -1); ip.setMargins(pad, pad, pad, pad);
        f.addView(ic, ip);
        f.setContentDescription("Tilbage til easyHome");

        WindowManager.LayoutParams lp = new WindowManager.LayoutParams(size, size,
                WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
                WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE | WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
                PixelFormat.TRANSLUCENT);
        lp.gravity = Gravity.BOTTOM | Gravity.START;
        lp.x = Math.round(24 * d); lp.y = Math.round(24 * d);

        // Tryk = tilbage til easyHome; træk = flyt knappen
        final float[] st = new float[4]; final boolean[] moved = { false };
        f.setOnTouchListener((v, e) -> {
            switch (e.getActionMasked()) {
                case MotionEvent.ACTION_DOWN: st[0] = e.getRawX(); st[1] = e.getRawY(); st[2] = lp.x; st[3] = lp.y; moved[0] = false; return true;
                case MotionEvent.ACTION_MOVE: {
                    float dx = e.getRawX() - st[0], dy = e.getRawY() - st[1];
                    if (Math.abs(dx) + Math.abs(dy) > 12 * d) moved[0] = true;
                    if (moved[0]) { lp.x = Math.round(st[2] + dx); lp.y = Math.round(st[3] - dy); try { wm.updateViewLayout(v, lp); } catch (Exception ignored) { } }
                    return true;
                }
                case MotionEvent.ACTION_UP: if (!moved[0]) home(c); return true;
                default: return false;
            }
        });
        try { wm.addView(f, lp); view = f; } catch (Exception ignored) { view = null; }
    }

    static void hide(Context ctx) {
        if (view == null) return;
        try { ((WindowManager) ctx.getApplicationContext().getSystemService(Context.WINDOW_SERVICE)).removeView(view); } catch (Exception ignored) { }
        view = null;
    }

    static void home(Context c) {
        Intent it = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        try { c.startActivity(it); } catch (Exception ignored) { }
    }
}
