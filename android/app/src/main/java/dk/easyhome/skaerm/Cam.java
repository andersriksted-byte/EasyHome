package dk.easyhome.skaerm;

import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.util.Base64;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.DataInputStream;
import java.net.SocketTimeoutException;
import java.security.SecureRandom;
import java.util.concurrent.ConcurrentHashMap;
import javax.net.ssl.SSLSocket;
import javax.net.ssl.SSLSocketFactory;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.cert.X509Certificate;
import java.util.ArrayList;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

import javax.net.ssl.HttpsURLConnection;
import javax.net.ssl.SSLContext;
import javax.net.ssl.TrustManager;
import javax.net.ssl.X509TrustManager;

/**
 * UniFi Protect-kameraer via Protects officielle Integration API (kun på det lokale net).
 * API-nøgle og adresse gemmes KUN i appen på denne skærm – de sendes aldrig tilbage til siden eller videre.
 * NVR'en har et selvsigneret certifikat: første gang huskes dets fingeraftryk, og derefter godtages kun det (TOFU).
 *   camStatus                 → {configured, host}
 *   camSetup {host, key}      → gemmer og tester, svarer med kameraerne
 *   camForget                 → glemmer adresse, nøgle og certifikat
 *   camList                   → kameraerne (id, navn, tilstand)
 *   camSnap {id, hq}          → stillbillede som data-URL
 *   camLive {ids:[…]}         → åbner livevideo i fuld skærm (et eller flere kameraer)
 */
final class Cam {
    interface Reply { void send(String json); }

    private static final String BASE = "/proxy/protect/integration/v1";
    private final Activity act;
    private final SharedPreferences p;
    private final ExecutorService pool = Executors.newFixedThreadPool(4);

    Cam(Activity a) { act = a; p = a.getSharedPreferences("cam", Activity.MODE_PRIVATE); }

    void close() { pool.shutdownNow(); wsStop = true; try { if (wsSock != null) wsSock.close(); } catch (Exception ignored) { } }

    static boolean isCam(String op) { return op != null && op.startsWith("cam"); }

    void handle(JSONObject in, Reply reply) {
        pool.execute(() -> {
            JSONObject out = new JSONObject();
            try {
                out.put("id", in.opt("id"));
                switch (in.optString("op")) {
                    case "camStatus":
                        out.put("configured", !p.getString("key", "").isEmpty());
                        out.put("host", p.getString("host", ""));
                        break;
                    case "camSetup": {
                        String host = in.optString("host").trim().replaceAll("^https?://", "").replaceAll("/.*$", "");
                        String key = in.optString("key").trim();
                        if (!host.matches("^[A-Za-z0-9.\\-:\\[\\]]{1,100}$")) throw new IllegalArgumentException("Ugyldig adresse");
                        if (key.isEmpty()) key = p.getString("key", "");
                        if (key.isEmpty()) throw new IllegalArgumentException("Mangler API-nøgle");
                        // Ny adresse: lær certifikatet at kende igen
                        boolean newHost = !host.equals(p.getString("host", ""));
                        JSONArray cams = cameras(host, key, newHost ? "" : p.getString("pin", ""), true);
                        p.edit().putString("host", host).putString("key", key).putString("pin", learned).apply();
                        out.put("cameras", cams);
                        break;
                    }
                    case "camForget":
                        p.edit().clear().apply();
                        break;
                    case "camList":
                        out.put("cameras", cameras(host(), key(), p.getString("pin", ""), false));
                        ensureWs();
                        out.put("ws", wsState + " · " + wsN + " beskeder" + (wsLast.isEmpty() ? "" : " · " + wsLast));
                        break;
                    case "camMotion": {
                        ensureWs();
                        JSONObject mo = new JSONObject(); for (java.util.Map.Entry<String, Long> e : motionAt.entrySet()) mo.put(e.getKey(), e.getValue());
                        JSONObject kd = new JSONObject(); for (java.util.Map.Entry<String, String> e : motionKind.entrySet()) kd.put(e.getKey(), e.getValue()); out.put("kind", kd);
                        out.put("motion", mo); out.put("ws", wsState + " · " + wsN + " beskeder" + (wsLast.isEmpty() ? "" : " · " + wsLast));
                        break;
                    }
                    case "camSnap": {
                        String id = safeId(in.optString("cid"));
                        byte[] img = http("GET", BASE + "/cameras/" + id + "/snapshot?highQuality=" + in.optBoolean("hq", false), null);
                        out.put("img", "data:image/jpeg;base64," + Base64.encodeToString(img, Base64.NO_WRAP));
                        break;
                    }
                    case "camLive": {
                        JSONArray ids = in.optJSONArray("ids");
                        JSONArray names = in.optJSONArray("names");
                        if (ids == null || ids.length() == 0) throw new IllegalArgumentException("Intet kamera valgt");
                        // Samme kvalitet som i gitteret (den virker på skærmen). Den høje kvalitet gav intet billede på vægskærmen.
                        String q = ids.length() <= 4 ? "medium" : "low";
                        ArrayList<String> urls = new ArrayList<>(); ArrayList<String> ns = new ArrayList<>(); ArrayList<String> alts = new ArrayList<>();
                        for (int i = 0; i < ids.length(); i++) {
                            // Begge kvaliteter oprettes i ét hug, FØR afspilningen starter: opretter man en strøm bagefter,
                            // laver NVR'en nye adresser, og den strøm, der allerede vises, lukkes (billedet blinkede og forsvandt)
                            String lower = q.equals("high") ? "medium" : q.equals("medium") ? "low" : "";
                            JSONObject st = streams(safeId(ids.optString(i)), lower.isEmpty() ? new String[]{ q } : new String[]{ q, lower });
                            String u = st.optString(q, ""); if (u.isEmpty() || "null".equals(u)) throw new IllegalStateException("Kameraet gav ingen videostrøm");
                            urls.add(u);
                            String alt = lower.isEmpty() ? "" : st.optString(lower, ""); alts.add("null".equals(alt) ? "" : alt);
                            ns.add(names != null ? names.optString(i, "") : "");
                        }
                        Intent it = new Intent(act, CamActivity.class);
                        it.putStringArrayListExtra("urls", urls);
                        it.putStringArrayListExtra("names", ns);
                        it.putStringArrayListExtra("alts", alts);
                        it.putExtra("start", in.optInt("start", -1));
                        act.runOnUiThread(() -> act.startActivity(it));
                        break;
                    }
                    default:
                        throw new IllegalArgumentException("Ukendt: " + in.optString("op"));
                }
                out.put("ok", true);
            } catch (Exception e) {
                try { out.put("ok", false); out.put("error", String.valueOf(e.getMessage())); } catch (Exception ignored) { }
            }
            reply.send(out.toString());
        });
    }

    private String host() { String h = p.getString("host", ""); if (h.isEmpty()) throw new IllegalStateException("Kameraerne er ikke sat op"); return h; }
    private String key() { return p.getString("key", ""); }
    private static String safeId(String id) { if (!id.matches("^[A-Za-z0-9_\\-]{1,64}$")) throw new IllegalArgumentException("Ugyldigt kamera"); return id; }

    private JSONArray cameras(String host, String key, String pin, boolean learn) throws Exception {
        JSONArray a = new JSONArray(new String(http(host, key, pin, learn, "GET", BASE + "/cameras", null), StandardCharsets.UTF_8));
        JSONArray out = new JSONArray();
        for (int i = 0; i < a.length(); i++) {
            JSONObject c = a.optJSONObject(i); if (c == null) continue;
            JSONObject o = new JSONObject();
            knownIds.add(c.optString("id"));
            o.put("id", c.optString("id")); o.put("name", c.optString("name")); o.put("state", c.optString("state"));
            o.put("model", c.optString("modelKey", c.optString("type", "")));
            // Sidste bevægelse ifølge Protect (ms) – så skærmen kan vise den, selv når den ikke selv har set bevægelsen
            long lm = Math.max(c.optLong("lastMotion", c.optLong("lastMotionAt", 0)), motionAt.containsKey(c.optString("id")) ? motionAt.get(c.optString("id")) : 0L); if (lm > 0) o.put("lastMotion", lm);
            // Protects officielle adgang giver ikke tidspunktet, men om der er bevægelse lige nu
            if (c.optBoolean("isMotionDetected", false)) o.put("motionNow", true);
            out.put(o);
        }
        return out;
    }

    // Videoadresse: hent eller opret Protects RTSPS-strøm og brug den ukrypterede RTSP-udgave på port 7447 (afspilleren kan ikke RTSPS)
    private JSONObject streams(String id, String[] want) throws Exception {
        JSONObject s = new JSONObject();
        try { s = new JSONObject(new String(http("GET", BASE + "/cameras/" + id + "/rtsps-stream", null), StandardCharsets.UTF_8)); } catch (Exception ignored) { }
        boolean missing = false;
        for (String q : want) { String u = s.optString(q, ""); if (u.isEmpty() || "null".equals(u)) missing = true; }
        if (missing) {
            // Alle ønskede + dem, der allerede findes, i én forespørgsel
            JSONArray qs = new JSONArray(); java.util.LinkedHashSet<String> all = new java.util.LinkedHashSet<>(java.util.Arrays.asList(want));
            for (String k : new String[]{ "high", "medium", "low" }) { String u0 = s.optString(k, ""); if (!u0.isEmpty() && !"null".equals(u0)) all.add(k); }
            for (String k : all) qs.put(k);
            JSONObject body = new JSONObject(); body.put("qualities", qs);
            s = new JSONObject(new String(http("POST", BASE + "/cameras/" + id + "/rtsps-stream", body.toString()), StandardCharsets.UTF_8));
        }
        return s;
    }

    private byte[] http(String method, String path, String body) throws Exception {
        return http(host(), key(), p.getString("pin", ""), false, method, path, body);
    }

    private volatile String learned = "";

    private byte[] http(String host, String key, String pin, boolean learn, String method, String path, String body) throws Exception {
        URL u = new URL("https://" + host + path);
        HttpsURLConnection c = (HttpsURLConnection) u.openConnection();
        SSLContext ctx = SSLContext.getInstance("TLS");
        ctx.init(null, new TrustManager[]{ new X509TrustManager() {
            public void checkClientTrusted(X509Certificate[] ch, String t) { }
            public void checkServerTrusted(X509Certificate[] ch, String t) throws java.security.cert.CertificateException {
                String fp;
                try { fp = hex(MessageDigest.getInstance("SHA-256").digest(ch[0].getEncoded())); } catch (Exception e) { throw new java.security.cert.CertificateException(e); }
                if (pin.isEmpty() && learn) { learned = fp; return; }
                if (!fp.equals(pin)) throw new java.security.cert.CertificateException("NVR'ens certifikat er skiftet – forbind igen under Indstillinger");
                learned = fp;
            }
            public X509Certificate[] getAcceptedIssuers() { return new X509Certificate[0]; }
        } }, null);
        c.setSSLSocketFactory(ctx.getSocketFactory());
        c.setHostnameVerifier((h, s) -> h.equalsIgnoreCase(u.getHost()));
        c.setConnectTimeout(6000); c.setReadTimeout(12000);
        c.setRequestMethod(method);
        c.setRequestProperty("X-API-KEY", key);
        c.setRequestProperty("Accept", "application/json, image/jpeg");
        if (body != null) {
            c.setDoOutput(true); c.setRequestProperty("Content-Type", "application/json");
            try (OutputStream os = c.getOutputStream()) { os.write(body.getBytes(StandardCharsets.UTF_8)); }
        }
        int code = c.getResponseCode();
        if (code == 401 || code == 403) throw new SecurityException("API-nøglen blev afvist");
        if (code >= 400) throw new IllegalStateException("Protect svarede " + code);
        try (InputStream is = c.getInputStream(); ByteArrayOutputStream bo = new ByteArrayOutputStream()) {
            byte[] b = new byte[16384]; int n;
            while ((n = is.read(b)) > 0) { bo.write(b, 0, n); if (bo.size() > 8_000_000) throw new IllegalStateException("For stort svar"); }
            return bo.toByteArray();
        } finally { c.disconnect(); }
    }

    // ---------- Bevægelse i realtid: Protects hændelser over WebSocket (subscribe/events) ----------
    // Protect melder hver bevægelse som en hændelse; tidspunktet gemmes pr. kamera og sendes med camList som lastMotion.
    private static final ConcurrentHashMap<String, Long> motionAt = new ConcurrentHashMap<>();
    private static final java.util.Set<String> knownIds = ConcurrentHashMap.newKeySet();
    private static final ConcurrentHashMap<String, String> eventDev = new ConcurrentHashMap<>();
    private static final ConcurrentHashMap<String, String> eventKind = new ConcurrentHashMap<>();
    private static final ConcurrentHashMap<String, String> motionKind = new ConcurrentHashMap<>();
    private volatile Thread wsThread; private volatile boolean wsStop = false; private volatile SSLSocket wsSock;
    private volatile String wsState = "ikke startet"; private volatile int wsN = 0; private volatile String wsLast = "";

    private synchronized void ensureWs() {
        if (wsThread != null && wsThread.isAlive()) return;
        if (p.getString("key", "").isEmpty()) return;
        wsStop = false;
        wsThread = new Thread(() -> {
            long wait = 5000;
            while (!wsStop) {
                try { wsRun(); wait = 5000; } catch (Exception e) { wsState = "fejl: " + e.getMessage(); }
                try { Thread.sleep(wait); } catch (InterruptedException ie) { return; }
                wait = Math.min(wait * 2, 60000);
            }
        }, "protect-ws");
        wsThread.setDaemon(true); wsThread.start();
    }

    private SSLSocketFactory sslFactory(String pin) throws Exception {
        SSLContext ctx = SSLContext.getInstance("TLS");
        ctx.init(null, new TrustManager[]{ new X509TrustManager() {
            public void checkClientTrusted(X509Certificate[] ch, String t) { }
            public void checkServerTrusted(X509Certificate[] ch, String t) throws java.security.cert.CertificateException {
                String fp; try { fp = hex(MessageDigest.getInstance("SHA-256").digest(ch[0].getEncoded())); } catch (Exception e) { throw new java.security.cert.CertificateException(e); }
                if (!fp.equals(pin)) throw new java.security.cert.CertificateException("NVR'ens certifikat er skiftet");
            }
            public X509Certificate[] getAcceptedIssuers() { return new X509Certificate[0]; }
        } }, null);
        return ctx.getSocketFactory();
    }

    private void wsRun() throws Exception {
        String h = host(); String hostOnly = h; int port = 443;
        int ci = h.lastIndexOf(':'); if (ci > 0 && !h.endsWith("]") && h.indexOf(':') == ci) { hostOnly = h.substring(0, ci); port = Integer.parseInt(h.substring(ci + 1)); }
        wsState = "forbinder";
        SSLSocket so = (SSLSocket) sslFactory(p.getString("pin", "")).createSocket(hostOnly, port);
        wsSock = so;
        try {
            so.setSoTimeout(15000); so.startHandshake();
            byte[] kb = new byte[16]; new SecureRandom().nextBytes(kb); String wkey = Base64.encodeToString(kb, Base64.NO_WRAP);
            String req = "GET " + BASE + "/subscribe/events HTTP/1.1\r\nHost: " + h + "\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: " + wkey
                + "\r\nSec-WebSocket-Version: 13\r\nX-API-KEY: " + key() + "\r\n\r\n";
            OutputStream os = so.getOutputStream(); os.write(req.getBytes(StandardCharsets.UTF_8)); os.flush();
            DataInputStream in = new DataInputStream(so.getInputStream());
            String status = readLine(in); String line;
            while ((line = readLine(in)) != null && !line.isEmpty()) { /* overskrifter */ }
            if (status == null || !status.contains(" 101")) throw new IllegalStateException("Protect svarede " + (status == null ? "intet" : status.replaceAll("^HTTP/\\S+\\s*", "")));
            wsState = "forbundet"; so.setSoTimeout(45000);
            ByteArrayOutputStream msg = new ByteArrayOutputStream(); int misses = 0;
            while (!wsStop) {
                int b0, b1;
                try { b0 = in.read(); } catch (SocketTimeoutException te) { if (++misses > 2) throw new IllegalStateException("ingen svar"); sendFrame(os, 0x9, new byte[0]); continue; }
                if (b0 < 0) throw new IllegalStateException("lukket");
                misses = 0; b1 = in.readUnsignedByte();
                int op = b0 & 0x0F; boolean fin = (b0 & 0x80) != 0; long len = b1 & 0x7F;
                if (len == 126) len = in.readUnsignedShort(); else if (len == 127) len = in.readLong();
                byte[] mask = null; if ((b1 & 0x80) != 0) { mask = new byte[4]; in.readFully(mask); }
                if (len > 2_000_000) throw new IllegalStateException("for stor besked");
                byte[] pl = new byte[(int) len]; in.readFully(pl);
                if (mask != null) for (int i = 0; i < pl.length; i++) pl[i] ^= mask[i % 4];
                if (op == 0x8) throw new IllegalStateException("lukket af Protect");
                if (op == 0x9) { sendFrame(os, 0xA, pl); continue; }
                if (op == 0xA) continue;
                if (op == 0x1 || op == 0x2 || op == 0x0) { msg.write(pl); if (fin) { onEvent(new String(msg.toByteArray(), StandardCharsets.UTF_8)); msg.reset(); } }
            }
        } finally { try { so.close(); } catch (Exception ignored) { } wsSock = null; }
    }

    private void onEvent(String txt) {
        wsN++;
        try {
            JSONObject m = new JSONObject(txt); JSONObject it = m.optJSONObject("item"); if (it == null) it = m;
            String type = it.optString("type", m.optString("type", "")); String dev = it.optString("device", it.optString("deviceId", it.optString("camera", "")));
            wsLast = (m.optString("type", "") + " " + type).trim();
            // "update"-beskeder har kun hændelsens id – kameraet slås op fra den "add", der startede hændelsen
            String evId = it.optString("id", "");
            if ((dev.isEmpty() || !knownIds.contains(dev)) && !evId.isEmpty() && eventDev.containsKey(evId)) dev = eventDev.get(evId);
            if (dev.isEmpty() || !knownIds.contains(dev)) { dev = ""; java.util.regex.Matcher mt = java.util.regex.Pattern.compile("\"([0-9a-fA-F]{20,40})\"").matcher(txt); while (mt.find()) if (knownIds.contains(mt.group(1))) { dev = mt.group(1); break; } }
            if (!dev.isEmpty() && !evId.isEmpty()) { if (eventDev.size() > 500) eventDev.clear(); eventDev.put(evId, dev); }
            // Kun UniFi's smarte genkendelse tæller (person, bil, dyr, pakke) og ringeklokken – ikke almindelig bevægelse (blade, regn, lys)
            String kind = "";
            JSONArray sd = it.optJSONArray("smartDetectTypes"); if (sd != null && sd.length() > 0) kind = sd.optString(0, "");
            if (kind.isEmpty() && "ring".equals(type)) kind = "ring";
            if (kind.isEmpty() && type.startsWith("smartDetect") && eventKind.get(evId) == null) kind = "smart";
            if (kind.isEmpty() && !evId.isEmpty() && eventKind.containsKey(evId)) kind = eventKind.get(evId);
            if (!kind.isEmpty() && !evId.isEmpty()) { if (eventKind.size() > 500) eventKind.clear(); eventKind.put(evId, kind); }
            if (!kind.isEmpty()) wsLast += " " + kind;
            if (!dev.isEmpty() && !kind.isEmpty() && !"remove".equals(m.optString("type"))) { motionAt.put(dev, System.currentTimeMillis()); motionKind.put(dev, kind); wsLast += " · " + dev.substring(Math.max(0, dev.length() - 4)); }
        } catch (Exception e) { wsLast = "ulæselig"; }
    }

    private static void sendFrame(OutputStream os, int op, byte[] pl) throws Exception {
        ByteArrayOutputStream f = new ByteArrayOutputStream(); f.write(0x80 | op);
        byte[] mk = new byte[4]; new SecureRandom().nextBytes(mk);
        if (pl.length < 126) f.write(0x80 | pl.length); else { f.write(0x80 | 126); f.write((pl.length >> 8) & 0xFF); f.write(pl.length & 0xFF); }
        f.write(mk); for (int i = 0; i < pl.length; i++) f.write(pl[i] ^ mk[i % 4]);
        synchronized (os) { os.write(f.toByteArray()); os.flush(); }
    }

    private static String readLine(DataInputStream in) throws Exception {
        StringBuilder sb = new StringBuilder(); int c;
        while ((c = in.read()) >= 0) { if (c == '\n') break; if (c != '\r') sb.append((char) c); if (sb.length() > 8192) break; }
        return c < 0 && sb.length() == 0 ? null : sb.toString();
    }

    private static String hex(byte[] b) { StringBuilder s = new StringBuilder(); for (byte x : b) s.append(String.format("%02x", x)); return s.toString(); }
}
