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
public final class LightTimers {
    private LightTimers() { }
    private static final String PREF = "lyt";

    /** Fast nøgle for et tidspunkt, så det aldrig udføres to gange – heller ikke når siden sender listen igen. */
    private static String key(JSONObject e) { return e.optLong("at") + ":" + String.valueOf(e.optJSONObject("params")).hashCode() + ":" + String.valueOf(e.optJSONArray("ips")).hashCode(); }

    private static JSONObject done(Context c) {
        try { return new JSONObject(c.getSharedPreferences("app", Context.MODE_PRIVATE).getString("lytDone", "{}")); } catch (Exception e) { return new JSONObject(); }
    }

    static int save(Context c, JSONArray events) {
        // Allerede udførte tidspunkter (siden sender også dem fra de sidste minutter med, så et sent tidspunkt ikke tabes) springes over
        JSONObject dn = done(c); JSONArray keep = new JSONArray();
        for (int i = 0; events != null && i < events.length(); i++) { JSONObject e = events.optJSONObject(i); if (e != null && !dn.has(key(e))) keep.put(e); }
        c.getSharedPreferences("app", Context.MODE_PRIVATE).edit().putString(PREF, keep.toString()).apply();
        return schedule(c);
    }

    /** Til siden: hvor mange tidspunkter appen har, det næste, og hvad der skete sidst. */
    static JSONObject status(Context c) {
        JSONObject o = new JSONObject();
        try {
            JSONArray ev = load(c); long next = 0; int n = 0; long now = System.currentTimeMillis();
            for (int i = 0; i < ev.length(); i++) { long at = ev.optJSONObject(i) == null ? 0 : ev.optJSONObject(i).optLong("at"); if (at > now - 60_000) { n++; if (next == 0 || at < next) next = at; } }
            o.put("n", n); o.put("next", next);
            o.put("log", new JSONArray(c.getSharedPreferences("app", Context.MODE_PRIVATE).getString("lytLog", "[]")));
            AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE); o.put("exact", am != null && am.canScheduleExactAlarms());
        } catch (Exception ignored) { }
        return o;
    }

    private static void log(Context c, JSONObject entry) {
        try {
            SharedPreferences sp = c.getSharedPreferences("app", Context.MODE_PRIVATE);
            JSONArray old = new JSONArray(sp.getString("lytLog", "[]")), out = new JSONArray(); out.put(entry);
            for (int i = 0; i < old.length() && i < 9; i++) out.put(old.get(i));
            sp.edit().putString("lytLog", out.toString()).apply();
        } catch (Exception ignored) { }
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
        JSONObject dn = done(c); JSONObject dn2 = new JSONObject();
        try { java.util.Iterator<String> it = dn.keys(); while (it.hasNext()) { String k = it.next(); if (dn.optLong(k) > now - 86_400_000L) dn2.put(k, dn.optLong(k)); } } catch (Exception ignored) { }
        List<JSONObject> todo = new ArrayList<>();
        for (JSONObject e : due) { String k = key(e); if (dn2.has(k)) continue; try { dn2.put(k, now); } catch (Exception ignored) { } todo.add(e); }
        c.getSharedPreferences("app", Context.MODE_PRIVATE).edit().putString(PREF, keep.toString()).putString("lytDone", dn2.toString()).apply();
        boolean net = waitWifi(c, 8000);
        for (JSONObject e : todo) {
            try {
                JSONObject p = e.optJSONObject("params"); if (p == null) continue;
                List<String> tw = Wiz.ips(e, "tips"), wz = Wiz.ips(e, "ips"); wz.removeAll(tw);
                wiz(wz, p);
                int tdone = tw.isEmpty() ? 0 : Twinkly.set(tw, p).length();
                JSONObject l = new JSONObject(); l.put("at", e.optLong("at")); l.put("ran", System.currentTimeMillis()); l.put("on", p.optBoolean("state")); l.put("wiz", wz.size()); l.put("tw", tw.size()); l.put("twOk", tdone); l.put("net", net);
                log(c, l);
            } catch (Exception ignored) { }
        }
        schedule(c);
    }

    /** Venter (højst ms) på, at wifi er forbundet – efter dvale kan det tage et øjeblik. */
    private static boolean waitWifi(Context c, long ms) {
        long end = System.currentTimeMillis() + ms;
        try {
            android.net.ConnectivityManager cm = (android.net.ConnectivityManager) c.getSystemService(Context.CONNECTIVITY_SERVICE);
            while (cm != null) {
                android.net.Network n = cm.getActiveNetwork(); android.net.NetworkCapabilities nc = n == null ? null : cm.getNetworkCapabilities(n);
                if (nc != null && (nc.hasTransport(android.net.NetworkCapabilities.TRANSPORT_WIFI) || nc.hasTransport(android.net.NetworkCapabilities.TRANSPORT_ETHERNET))) return true;
                if (System.currentTimeMillis() > end) return false;
                Thread.sleep(400);
            }
        } catch (Exception ignored) { }
        return false;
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
            if (wl != null) wl.acquire(25_000);
            android.net.wifi.WifiManager wm = (android.net.wifi.WifiManager) app.getSystemService(Context.WIFI_SERVICE);
            final android.net.wifi.WifiManager.WifiLock wfl = wm != null ? wm.createWifiLock(android.net.wifi.WifiManager.WIFI_MODE_FULL_HIGH_PERF, "easyhome:lyt") : null;
            try { if (wfl != null) wfl.acquire(); } catch (Exception ignored) { }
            new Thread(() -> {
                try { runDue(app); } catch (Exception ignored) { }
                finally { try { if (wfl != null && wfl.isHeld()) wfl.release(); } catch (Exception ignored) { } try { if (wl != null && wl.isHeld()) wl.release(); } catch (Exception ignored) { } pr.finish(); }
            }, "lyt").start();
        }
    }
}
