package dk.easyhome.skaerm;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInstaller;
import android.net.Uri;
import android.provider.Settings;

import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/**
 * Opdaterer easyHome-appen fra skærmen selv: henter den nyeste APK fra GitHub og beder Android installere den.
 * Android spørger altid én gang om lov ("Installér"). Første gang skal appen også have lov til at installere apps.
 */
final class AppUpdate {
    static final String APK = "https://github.com/andersriksted-byte/EasyHome/releases/download/app/easyHome.apk";

    interface Done { void done(String json); }

    static void run(Activity act, Done cb) {
        if (!act.getPackageManager().canRequestPackageInstalls()) {
            try { act.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + act.getPackageName()))); } catch (Exception ignored) { }
            cb.done("{\"ok\":true,\"need\":\"permission\"}");
            return;
        }
        new Thread(() -> {
            try {
                PackageInstaller pi = act.getPackageManager().getPackageInstaller();
                PackageInstaller.SessionParams sp = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
                sp.setAppPackageName(act.getPackageName());
                int sid = pi.createSession(sp);
                try (PackageInstaller.Session s = pi.openSession(sid)) {
                    HttpURLConnection c = (HttpURLConnection) new URL(APK).openConnection();
                    c.setInstanceFollowRedirects(true); c.setConnectTimeout(20000); c.setReadTimeout(60000);
                    // GitHub sender videre til en anden adresse (https → https følges af sig selv)
                    int code = c.getResponseCode();
                    for (int i = 0; i < 5 && (code == 301 || code == 302 || code == 303 || code == 307 || code == 308); i++) {
                        String loc = c.getHeaderField("Location"); c.disconnect();
                        c = (HttpURLConnection) new URL(loc).openConnection(); c.setConnectTimeout(20000); c.setReadTimeout(60000); code = c.getResponseCode();
                    }
                    if (code != 200) throw new IllegalStateException("Kunne ikke hente appen (" + code + ")");
                    try (InputStream in = c.getInputStream(); OutputStream out = s.openWrite("easyHome.apk", 0, -1)) {
                        byte[] buf = new byte[65536]; int n; while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
                        s.fsync(out);
                    }
                    Intent it = new Intent(act, Receiver.class);
                    PendingIntent p = PendingIntent.getBroadcast(act, sid, it, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_MUTABLE);
                    s.commit(p.getIntentSender());
                }
                cb.done("{\"ok\":true}");
            } catch (Exception e) {
                cb.done("{\"ok\":false,\"error\":" + org.json.JSONObject.quote(String.valueOf(e.getMessage())) + "}");
            }
        }).start();
    }

    /** Android svarer her: skal brugeren bekræfte, vises Androids "Installér"-vindue. */
    public static class Receiver extends BroadcastReceiver {
        @Override public void onReceive(Context c, Intent i) {
            int st = i.getIntExtra(PackageInstaller.EXTRA_STATUS, -999);
            if (st == PackageInstaller.STATUS_PENDING_USER_ACTION) {
                Intent confirm = i.getParcelableExtra(Intent.EXTRA_INTENT, Intent.class);
                if (confirm != null) { confirm.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); try { c.startActivity(confirm); } catch (Exception ignored) { } }
            }
        }
    }
}
