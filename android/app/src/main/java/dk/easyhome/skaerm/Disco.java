package dk.easyhome.skaerm;

import android.media.AudioFormat;
import android.media.AudioRecord;
import android.media.MediaRecorder;

import org.json.JSONArray;

import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.InetAddress;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

/**
 * Festlys: skærmens mikrofon lytter til musikken, og de valgte WiZ-lamper følger takten.
 * Alt foregår på skærmen og det lokale net (UDP til lamperne) – intet sendes ud på nettet, og lyden gemmes ikke.
 * Tilstande: "color" = ny farve på hvert slag (og lyset falder lidt mellem slagene), "pulse" = lysstyrken følger musikken.
 * Lamperne kan ikke tage imod beskeder meget hurtigere end ca. 10 i sekundet, så der sendes højst hver 100. ms.
 */
class Disco {
    private static final int RATE = 22050, FRAME = 1024; // ca. 46 ms pr. måling
    private static final int[][] COLORS = { {255, 0, 60}, {255, 120, 0}, {255, 220, 0}, {0, 220, 90}, {0, 170, 255}, {90, 40, 255}, {230, 0, 255} };
    private final Object lock = new Object();
    private volatile boolean on = false, paused = false;
    private volatile String mode = "color";
    private final List<InetAddress> lamps = new ArrayList<>();
    private final List<String> tws = new ArrayList<>(); // Twinkly-julelys: får hele billeder over UDP (tilstand "rt")
    private Thread th;
    private long startedAt = 0;

    boolean isOn() { return on; }

    void start(JSONArray ips, String md, JSONArray tips) {
        synchronized (lock) {
            lamps.clear(); tws.clear();
            for (int i = 0; tips != null && i < tips.length(); i++) tws.add(tips.optString(i));
            for (int i = 0; i < ips.length(); i++) { if (tws.contains(ips.optString(i))) continue; try { lamps.add(InetAddress.getByName(ips.optString(i))); } catch (Exception ignored) { } }
            mode = "pulse".equals(md) ? "pulse" : "color";
            on = !lamps.isEmpty() || !tws.isEmpty(); paused = false; startedAt = System.currentTimeMillis();
            if (on && (th == null || !th.isAlive())) { th = new Thread(this::run, "disco"); th.start(); }
        }
    }

    void stop() { on = false; }
    /** Mens talegenkendelsen lytter, må festlyset ikke bruge mikrofonen. */
    void pause() { paused = true; }
    void resume() { paused = false; }

    private void run() {
        AudioRecord rec = null; DatagramSocket sock = null;
        try {
            sock = new DatagramSocket();
            List<String> twl; synchronized (lock) { twl = new ArrayList<>(tws); }
            for (String ip : twl) Twinkly.live(ip);
            int[] twc = { 255, 0, 60 }; int tcol = 0; double twLvl = 1, twSent = 0, twLvlSent = -1;
            short[] buf = new short[FRAME];
            double[] hist = new double[43]; int hi = 0, hn = 0; // ca. 2 sek. bas-historik
            double lp = 0, peak = 1500, lastSend = 0, lastBeat = 0; int col = 0; boolean dimmed = true;
            while (on) {
                if (System.currentTimeMillis() - startedAt > 3 * 3600_000L) { on = false; break; } // sikkerhed: højst 3 timer
                if (paused) { if (rec != null) { try { rec.stop(); rec.release(); } catch (Exception ignored) { } rec = null; } Thread.sleep(200); continue; }
                if (rec == null) {
                    int min = AudioRecord.getMinBufferSize(RATE, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT);
                    rec = new AudioRecord(MediaRecorder.AudioSource.MIC, RATE, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT, Math.max(min, FRAME * 4));
                    if (rec.getState() != AudioRecord.STATE_INITIALIZED) { try { rec.release(); } catch (Exception ignored) { } rec = null; Thread.sleep(1000); continue; }
                    rec.startRecording();
                }
                int n = rec.read(buf, 0, FRAME);
                if (n <= 0) { Thread.sleep(20); continue; }
                // Samlet lydstyrke og bas (enkelt lavpasfilter ved ca. 150 Hz)
                double sum = 0, bass = 0; double a = 0.042;
                for (int i = 0; i < n; i++) { double x = buf[i]; sum += x * x; lp += a * (x - lp); bass += lp * lp; }
                double rms = Math.sqrt(sum / n); bass = bass / n;
                peak = Math.max(rms, peak * 0.995); if (peak < 800) peak = 800;
                double lvl = Math.min(1, rms / peak);
                double avg = 0; for (int i = 0; i < hn; i++) avg += hist[i]; avg = hn > 0 ? avg / hn : bass;
                hist[hi] = bass; hi = (hi + 1) % hist.length; if (hn < hist.length) hn++;
                double now = System.currentTimeMillis();
                boolean beat = hn > 10 && bass > avg * 1.45 && rms > 300 && now - lastBeat > 180;
                if (beat) lastBeat = now;
                // Twinkly: farve og styrke følger samme slag; sendes mindst hvert sekund, ellers går lyset ud af live-tilstand
                if (!twl.isEmpty()) {
                    if ("color".equals(mode)) { if (beat) { tcol = (tcol + 1 + (int) (Math.random() * 2)) % COLORS.length; twc = COLORS[tcol]; twLvl = 1; } else if (now - lastBeat > 260) twLvl = Math.max(0.35, twLvl * 0.9); }
                    else twLvl = beat ? 1 : Math.max(0.12, 0.12 + 0.7 * lvl);
                    if (now - twSent > 50 && (Math.abs(twLvl - twLvlSent) > 0.04 || beat || now - twSent > 1000)) {
                        for (String ip : twl) Twinkly.frame(sock, ip, (int) (twc[0] * twLvl), (int) (twc[1] * twLvl), (int) (twc[2] * twLvl));
                        twSent = now; twLvlSent = twLvl;
                    }
                }
                if (now - lastSend < 100) continue;
                String msg = null;
                if ("color".equals(mode)) {
                    if (beat) { col = (col + 1 + (int) (Math.random() * 2)) % COLORS.length; int[] c = COLORS[col];
                        msg = "{\"method\":\"setPilot\",\"params\":{\"state\":true,\"r\":" + c[0] + ",\"g\":" + c[1] + ",\"b\":" + c[2] + ",\"dimming\":100}}"; dimmed = false; }
                    else if (!dimmed && now - lastBeat > 260) { msg = "{\"method\":\"setPilot\",\"params\":{\"dimming\":35}}"; dimmed = true; }
                } else {
                    int dim = beat ? 100 : (int) Math.round(12 + 70 * lvl);
                    msg = "{\"method\":\"setPilot\",\"params\":{\"state\":true,\"dimming\":" + Math.max(10, Math.min(100, dim)) + "}}";
                }
                if (msg != null) {
                    byte[] b = msg.getBytes(StandardCharsets.UTF_8);
                    synchronized (lock) { for (InetAddress ip : lamps) { try { sock.send(new DatagramPacket(b, b.length, ip, 38899)); } catch (Exception ignored) { } } }
                    lastSend = now;
                }
            }
        } catch (Exception ignored) {
        } finally {
            on = false;
            if (rec != null) { try { rec.stop(); } catch (Exception ignored) { } try { rec.release(); } catch (Exception ignored) { } }
            if (sock != null) sock.close();
        }
    }
}
