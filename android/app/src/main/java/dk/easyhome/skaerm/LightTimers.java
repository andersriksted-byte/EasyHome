package dk.easyhome.skaerm;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.PowerManager;

import org.json.JSONArray;
import org.json.JSONObject;

import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.InetAddress;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

/**
 * Timere for lys, udført af appen selv – også når skærmen er slukket.
 * Siden regner de næste tidspunkter ud (klokkeslæt, sol, ugedage, scener) og sender dem som en liste:
 *   {events: [{at: ms, ips: [...], tips: [...], params: {...}}]}   (tips = Twinkly-IP'er)
 * Appen gemmer listen og bestiller en vækning hos Android til det første tidspunkt. Ved vækning tændes/slukkes
 * lamperne direkte (WiZ over UDP, Twinkly over http) uden at skærmen tændes, og næste vækning bestilles.
 */
final class LightTimers {
    private LightTimers() { }
    private static final String PREF = "lyt";

    static int save(Context c, JSONArray events) {
        c.getSharedPreferences("app", Context.MODE_PRIVATE).edit().putString(PREF, events == null ? "[]" : events.toString()).apply();
        return schedule(c);
    }

    private static JSONArray load(Context c) {
        try { return new JSONArray(c.getSharedPreferences("app", Context.MODE_PRIVATE).getString(PREF, "[]")); } catch (Exception e) { return new JSONArray(); }
    }

    /** Bestiller vækning til det første kommende tidspunkt. Svarer med antallet af kommende tidspunkter. */
    static int schedule(Context c) {
        JSONArray ev = load(c); long now = System.currentTimeMillis(), next = Long.MAX_VALUE; int n = 0;
        for (int i = 0; i < ev.length(); i++) { long at = ev.optJSONObject(i) == null ? 0 : ev.optJSONObject(i).optLong("at"); if (at > now - 60_000) { n++; if (at < next) next = at; } }
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        PendingIntent pi = PendingIntent.getBroadcast(c, 4711, new Intent(c, Alarm.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        if (am == null) return n;
        am.cancel(pi);
        if (next == Long.MAX_VALUE) return 0;
        long at = Math.max(next, now + 1000);
        try {
            if (am.canScheduleExactAlarms()) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
            else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
        } catch (Exception e) { try { am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi); } catch (Exception ignored) { } }
        return n;
    }

    /** Udfører alle tidspunkter, der er nået (højst 10 min. gamle), fjerner dem og bestiller den næste vækning. */
    static void runDue(Context c) {
        JSONArray ev = load(c), keep = new JSONArray(); long now = System.currentTimeMillis();
        List<JSONObject> due = new ArrayList<>();
        for (int i = 0; i < ev.length(); i++) {
            JSONObject e = ev.optJSONObject(i); if (e == null) continue; long at = e.optLong("at");
            if (at <= now + 30_000) { if (at > now - 10 * 60_000) due.add(e); } else keep.put(e);
        }
        c.getSharedPreferences("app", Context.MODE_PRIVATE).edit().putString(PREF, keep.toString()).apply();
        for (JSONObject e : due) {
            try {
                JSONObject p = e.optJSONObject("params"); if (p == null) continue;
                List<String> tw = Wiz.ips(e, "tips"), wz = Wiz.ips(e, "ips"); wz.removeAll(tw);
                wiz(wz, p);
                if (!tw.isEmpty()) Twinkly.set(tw, p);
            } catch (Exception ignored) { }
        }
        schedule(c);
    }

    /** WiZ: setPilot over UDP – sendt tre gange med lidt mellemrum, da der ikke ventes på svar. */
    private static void wiz(List<String> ips, JSONObject params) {
        if (ips.isEmpty()) return;
        try (DatagramSocket s = new DatagramSocket()) {
            JSONObject p = new JSONObject();
            for (String k : new String[] { "state", "dimming", "temp", "r", "g", "b", "c", "w", "sceneId", "speed" }) if (params.has(k)) p.put(k, params.get(k));
            byte[] b = new JSONObject().put("method", "setPilot").put("params", p).toString().getBytes(StandardCharsets.UTF_8);
            for (int round = 0; round < 3; round++) {
                for (String ip : ips) { try { s.send(new DatagramPacket(b, b.length, InetAddress.getByName(ip), 38899)); } catch (Exception ignored) { } }
                Thread.sleep(300);
            }
        } catch (Exception ignored) { }
    }

    /** Vækningen fra Android: arbejdet sker i baggrunden (højst ca. 10 sek.), skærmen forbliver slukket. */
    public static class Alarm extends BroadcastReceiver {
        @Override
        public void onReceive(Context c, Intent i) {
            final PendingResult pr = goAsync(); final Context app = c.getApplicationContext();
            PowerManager pm = (PowerManager) app.getSystemService(Context.POWER_SERVICE);
            final PowerManager.WakeLock wl = pm != null ? pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "easyhome:lyt") : null;
            if (wl != null) wl.acquire(20_000);
            new Thread(() -> {
                try { runDue(app); } catch (Exception ignored) { }
                finally { try { if (wl != null && wl.isHeld()) wl.release(); } catch (Exception ignored) { } pr.finish(); }
            }, "lyt").start();
        }
    }
}
