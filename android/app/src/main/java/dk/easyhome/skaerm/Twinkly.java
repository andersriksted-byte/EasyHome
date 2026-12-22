package dk.easyhome.skaerm;

import android.util.Base64;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.HttpURLConnection;
import java.net.InetAddress;
import java.net.SocketTimeoutException;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Twinkly-julelys på det lokale net (uofficiel, men velbeskrevet protokol – se xled-docs):
 *   find   UDP-broadcast til port 5555 (0x01 "discover"); hvert lys svarer med sin IP
 *   login  POST /xled/v1/login {challenge} → token, derefter /xled/v1/verify (ingen kode – kun et håndtryk)
 *   styr   /xled/v1/led/mode (off, movie = lysets egne effekter, color, rt), /led/out/brightness, /led/color
 *   live   festlys: tilstand "rt" og billeder over UDP til port 7777 (format 3, 900 byte pr. stykke)
 * Lysene vises for siden som lamper med samme felter som WiZ (ip, mac, state, dimming, r/g/b), module "TWINKLY RGB".
 */
final class Twinkly {
    private Twinkly() { }

    private static final class Tok { String b64; byte[] raw; long until; }
    private static final class Info { int leds = 0; boolean rgbw = false; String name = ""; String mac = ""; }
    private static final Map<String, Tok> TOK = new ConcurrentHashMap<>();
    private static final Map<String, Info> INFO = new ConcurrentHashMap<>();
    private static final Map<String, String> LAST = new ConcurrentHashMap<>(); // tilstanden før vi slukkede (movie/playlist/effect/color)

    // ---------- HTTP ----------
    private static JSONObject http(String ip, String method, String path, JSONObject body, boolean auth) throws Exception {
        for (int attempt = 0; attempt < 2; attempt++) {
            HttpURLConnection c = (HttpURLConnection) new URL("http://" + ip + "/xled/v1/" + path).openConnection();
            c.setConnectTimeout(1500); c.setReadTimeout(2500); c.setRequestMethod(method);
            if (auth) c.setRequestProperty("X-Auth-Token", token(ip).b64);
            if (body != null) {
                c.setDoOutput(true); c.setRequestProperty("Content-Type", "application/json");
                try (OutputStream o = c.getOutputStream()) { o.write(body.toString().getBytes(StandardCharsets.UTF_8)); }
            }
            int code = c.getResponseCode();
            if (code == 401 && auth && attempt == 0) { TOK.remove(ip); c.disconnect(); continue; } // nøglen er udløbet: log ind igen
            InputStream in = code >= 400 ? c.getErrorStream() : c.getInputStream();
            String txt = in == null ? "" : read(in);
            c.disconnect();
            if (code >= 400) throw new Exception("Twinkly svarede " + code);
            return txt.isEmpty() ? new JSONObject() : new JSONObject(txt);
        }
        throw new Exception("Twinkly afviste login");
    }

    private static String read(InputStream in) throws Exception {
        ByteArrayOutputStream b = new ByteArrayOutputStream(); byte[] buf = new byte[2048]; int n;
        while ((n = in.read(buf)) > 0) b.write(buf, 0, n);
        in.close(); return b.toString("UTF-8");
    }

    private static Tok token(String ip) throws Exception {
        Tok t = TOK.get(ip);
        if (t != null && System.currentTimeMillis() < t.until) return t;
        byte[] ch = new byte[32]; new SecureRandom().nextBytes(ch);
        JSONObject r = http(ip, "POST", "login", new JSONObject().put("challenge", Base64.encodeToString(ch, Base64.NO_WRAP)), false);
        Tok n = new Tok(); n.b64 = r.getString("authentication_token");
        n.raw = Base64.decode(n.b64, Base64.DEFAULT);
        n.until = System.currentTimeMillis() + Math.max(60, r.optInt("authentication_token_expires_in", 14400) - 300) * 1000L;
        TOK.put(ip, n); // skal stå her, så verify kan bruge den
        JSONObject v = new JSONObject(); if (r.has("challenge-response")) v.put("challenge-response", r.getString("challenge-response"));
        http(ip, "POST", "verify", v, true);
        return n;
    }

    private static Info info(String ip) throws Exception {
        Info i = INFO.get(ip);
        if (i != null && i.leds > 0) return i;
        JSONObject g = http(ip, "GET", "gestalt", null, false);
        i = new Info(); i.leds = g.optInt("number_of_led", 0); i.rgbw = "RGBW".equalsIgnoreCase(g.optString("led_profile"));
        i.name = g.optString("device_name", "Twinkly"); i.mac = g.optString("mac", "").replace(":", "").toLowerCase();
        INFO.put(ip, i); return i;
    }

    // ---------- Find ----------
    static List<String> find(List<InetAddress> broadcasts, int ms) {
        List<String> ips = new ArrayList<>();
        byte[] probe = new byte[9]; probe[0] = 1; System.arraycopy("discover".getBytes(StandardCharsets.US_ASCII), 0, probe, 1, 8);
        try (DatagramSocket s = new DatagramSocket()) {
            s.setBroadcast(true); s.setSoTimeout(150);
            byte[] buf = new byte[512]; long end = System.currentTimeMillis() + ms, next = 0;
            while (System.currentTimeMillis() < end) {
                if (System.currentTimeMillis() >= next) {
                    for (InetAddress b : broadcasts) { try { s.send(new DatagramPacket(probe, probe.length, b, 5555)); } catch (Exception ignored) { } }
                    next = System.currentTimeMillis() + 700;
                }
                try {
                    DatagramPacket p = new DatagramPacket(buf, buf.length); s.receive(p);
                    if (p.getLength() < 6 || buf[4] != 'O' || buf[5] != 'K') continue; // svaret er IP (baglæns) + "OK" + navn
                    String ip = p.getAddress().getHostAddress();
                    if (!ips.contains(ip)) ips.add(ip);
                } catch (SocketTimeoutException ignored) { }
            }
        } catch (Exception ignored) { }
        return ips;
    }

    static JSONArray discover(List<InetAddress> broadcasts, int ms) {
        return get(find(broadcasts, ms));
    }

    // ---------- Tilstand ----------
    static JSONArray get(List<String> ips) {
        JSONArray out = new JSONArray();
        for (String ip : ips) {
            try {
                Info i = info(ip);
                String mode = http(ip, "GET", "led/mode", null, true).optString("mode", "off");
                int bri = http(ip, "GET", "led/out/brightness", null, true).optInt("value", 100);
                JSONObject l = new JSONObject();
                l.put("ip", ip); l.put("mac", i.mac.isEmpty() ? "tw" + ip.replace(".", "") : i.mac); l.put("module", "TWINKLY RGB"); l.put("name", i.name);
                l.put("state", !"off".equals(mode)); l.put("dimming", Math.max(10, Math.min(100, bri))); l.put("twMode", mode);
                if ("color".equals(mode)) {
                    try { JSONObject c = http(ip, "GET", "led/color", null, true); l.put("r", c.optInt("red")); l.put("g", c.optInt("green")); l.put("b", c.optInt("blue")); } catch (Exception ignored) { }
                }
                out.put(l);
            } catch (Exception ignored) { /* svarer ikke lige nu – siden ser lampen som væk efter et minut */ }
        }
        return out;
    }

    /** Samme felter som WiZ' setPilot: state, dimming, r/g/b, temp (laves om til en varm farve), sceneId (= lysets egne effekter). */
    static JSONArray set(List<String> ips, JSONObject p) {
        JSONArray done = new JSONArray();
        for (String ip : ips) {
            try {
                if (p.has("state") && !p.optBoolean("state")) { remember(ip); if (mode(ip, "off")) done.put(ip); continue; }
                if (p.has("dimming")) http(ip, "POST", "led/out/brightness", new JSONObject().put("mode", "enabled").put("type", "A").put("value", Math.max(1, Math.min(100, p.optInt("dimming")))), true);
                int[] rgb = null;
                if (p.has("r")) rgb = new int[] { p.optInt("r"), p.optInt("g"), p.optInt("b") };
                else if (p.has("temp")) rgb = kelvin(p.optInt("temp"));
                if (rgb != null) {
                    http(ip, "POST", "led/color", new JSONObject().put("red", rgb[0]).put("green", rgb[1]).put("blue", rgb[2]), true);
                    if (!mode(ip, "color")) continue;
                } else if (p.has("sceneId")) {
                    if (!turnOn(ip, true)) continue;
                } else if (p.optBoolean("state") || p.has("dimming")) {
                    String cur = http(ip, "GET", "led/mode", null, true).optString("mode", "off");
                    if (("off".equals(cur) || "rt".equals(cur)) && !turnOn(ip, false)) continue; // tænd: som det var før, ellers lysets egne effekter
                }
                done.put(ip);
            } catch (Exception ignored) { }
        }
        return done;
    }

    /** true, når lyset har taget imod (svarkode 1000). Forkert tilstand for lysets udgave giver en anden kode. */
    private static boolean mode(String ip, String m) throws Exception {
        JSONObject r = http(ip, "POST", "led/mode", new JSONObject().put("mode", m), true);
        return r.optInt("code", 1000) == 1000;
    }

    private static void remember(String ip) {
        try { String cur = http(ip, "GET", "led/mode", null, true).optString("mode", ""); if (!cur.isEmpty() && !"off".equals(cur) && !"rt".equals(cur)) LAST.put(ip, cur); } catch (Exception ignored) { }
    }

    /** Tænd: først det, lyset viste før vi slukkede, så de tilstande, lysene har i forskellige udgaver. Effekter = ikke ensfarvet. */
    private static boolean turnOn(String ip, boolean effects) throws Exception {
        List<String> tries = new ArrayList<>();
        String last = LAST.get(ip); if (last != null && !(effects && "color".equals(last))) tries.add(last);
        for (String m : new String[] { "movie", "playlist", "effect" }) if (!tries.contains(m)) tries.add(m);
        if (!effects) tries.add("color");
        for (String m : tries) { try { if (mode(ip, m)) return true; } catch (Exception ignored) { } }
        return false;
    }

    /** Hvid farvetemperatur som RGB (tilnærmet) – Twinkly har ingen hvid-tilstand. */
    static int[] kelvin(int k) {
        int[][] t = { { 2200, 255, 147, 44 }, { 2700, 255, 169, 87 }, { 3000, 255, 180, 107 }, { 4000, 255, 209, 163 }, { 5000, 255, 228, 206 }, { 6500, 255, 249, 253 } };
        if (k <= t[0][0]) return new int[] { t[0][1], t[0][2], t[0][3] };
        for (int i = 1; i < t.length; i++) if (k <= t[i][0]) {
            double f = (k - t[i - 1][0]) / (double) (t[i][0] - t[i - 1][0]);
            return new int[] { (int) (t[i - 1][1] + f * (t[i][1] - t[i - 1][1])), (int) (t[i - 1][2] + f * (t[i][2] - t[i - 1][2])), (int) (t[i - 1][3] + f * (t[i][3] - t[i - 1][3])) };
        }
        int[] e = t[t.length - 1]; return new int[] { e[1], e[2], e[3] };
    }

    // ---------- Live (festlys) ----------
    /** Skifter lyset til "rt", så det tager imod billeder over UDP. */
    static void live(String ip) { try { info(ip); mode(ip, "rt"); } catch (Exception ignored) { } }

    /** Hele kæden i én farve (r,g,b 0–255) – sendes i stykker á 900 byte (format 3). */
    static void frame(DatagramSocket s, String ip, int r, int g, int b) {
        try {
            Info i = INFO.get(ip); Tok t = TOK.get(ip);
            if (i == null || t == null || t.raw == null || t.raw.length < 8 || i.leds <= 0) return;
            int bpl = i.rgbw ? 4 : 3; byte[] body = new byte[i.leds * bpl];
            for (int n = 0; n < i.leds; n++) {
                int o = n * bpl;
                if (i.rgbw) { body[o] = 0; body[o + 1] = (byte) r; body[o + 2] = (byte) g; body[o + 3] = (byte) b; }
                else { body[o] = (byte) r; body[o + 1] = (byte) g; body[o + 2] = (byte) b; }
            }
            InetAddress to = InetAddress.getByName(ip);
            for (int off = 0, frag = 0; off < body.length; off += 900, frag++) {
                int len = Math.min(900, body.length - off);
                byte[] pk = new byte[12 + len];
                pk[0] = 3; System.arraycopy(t.raw, 0, pk, 1, 8); pk[9] = 0; pk[10] = 0; pk[11] = (byte) frag;
                System.arraycopy(body, off, pk, 12, len);
                s.send(new DatagramPacket(pk, pk.length, to, 7777));
            }
        } catch (Exception ignored) { }
    }
}
