package dk.easyhome.skaerm;

import android.content.Context;
import android.net.wifi.WifiManager;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.InetAddress;
import java.net.InterfaceAddress;
import java.net.NetworkInterface;
import java.net.SocketTimeoutException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Enumeration;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * WiZ-lamper styres direkte på det lokale net: små JSON-beskeder over UDP til port 38899.
 * Siden sender {id, op, ...} og får {id, ok, ...} tilbage.
 *   hello                      → app-version
 *   discover                   → alle lamper på nettet (ip, mac, tilstand, model)
 *   get  {ips:[…]}             → tilstand for de lamper
 *   set  {ips:[…], params:{…}} → setPilot (state, dimming, temp, r/g/b, sceneId)
 */
final class Wiz {
    interface Reply { void send(String json); }

    private static final int PORT = 38899;
    private final Context ctx;
    private final ExecutorService pool = Executors.newFixedThreadPool(3);

    Wiz(Context c) { ctx = c.getApplicationContext(); }

    void close() { pool.shutdownNow(); }

    void handle(String data, Reply reply) {
        pool.execute(() -> {
            JSONObject out = new JSONObject();
            try {
                JSONObject in = new JSONObject(data);
                out.put("id", in.opt("id"));
                String op = in.optString("op");
                switch (op) {
                    case "hello":
                        out.put("app", BuildConfigInfo.version(ctx));
                        break;
                    case "discover":
                        out.put("lamps", discover(in.optInt("ms", 3000)));
                        break;
                    case "get": {
                        List<String> tw = ips(in, "tips"); List<String> wz = ips(in); wz.removeAll(tw);
                        JSONArray l = get(wz, in.optInt("ms", 1500)); JSONArray t = Twinkly.get(tw);
                        for (int i = 0; i < t.length(); i++) l.put(t.get(i));
                        out.put("lamps", l);
                        break;
                    }
                    case "set": {
                        List<String> tw = ips(in, "tips"); List<String> wz = ips(in); wz.removeAll(tw);
                        JSONObject pr = in.optJSONObject("params"); if (pr == null) throw new IllegalArgumentException("Mangler params");
                        JSONArray d = wz.isEmpty() ? new JSONArray() : set(wz, pr); JSONArray t = Twinkly.set(tw, pr);
                        for (int i = 0; i < t.length(); i++) d.put(t.get(i));
                        out.put("done", d);
                        break;
                    }
                    case "sonosFind":
                        out.put("players", SonosLocal.find(ctx, in.optInt("ms", 2500)));
                        break;
                    case "sonosArt":
                        out.put("data", SonosLocal.art(in.optString("url")));
                        break;
                    case "sonosSoap":
                        out.put("xml", SonosLocal.soap(in.optString("ip"), in.optString("path"), in.optString("svc"), in.optString("action"), in.optJSONObject("args"), in.optInt("ms", 2500)));
                        break;
                    default:
                        throw new IllegalArgumentException("Ukendt: " + op);
                }
                out.put("ok", true);
            } catch (Exception e) {
                try { out.put("ok", false); out.put("error", String.valueOf(e.getMessage())); } catch (JSONException ignored) { }
            }
            reply.send(out.toString());
        });
    }

    private static List<String> ips(JSONObject in) { return ips(in, "ips"); }
    static List<String> ips(JSONObject in, String key) {
        List<String> l = new ArrayList<>();
        JSONArray a = in.optJSONArray(key);
        if (a != null) for (int i = 0; i < a.length(); i++) {
            String ip = a.optString(i);
            if (ip.matches("^\\d{1,3}(\\.\\d{1,3}){3}$")) l.add(ip);
        }
        return l;
    }

    private static String msg(String method, JSONObject params) throws JSONException {
        JSONObject j = new JSONObject();
        j.put("method", method);
        j.put("params", params == null ? new JSONObject() : params);
        return j.toString();
    }

    private static void send(DatagramSocket s, InetAddress to, String m) {
        try {
            byte[] b = m.getBytes(StandardCharsets.UTF_8);
            s.send(new DatagramPacket(b, b.length, to, PORT));
        } catch (Exception ignored) { }
    }

    /** Sender hver besked til sin lampe og venter på svar; sender igen til dem, der ikke har svaret. */
    private static Map<String, JSONObject> ask(Map<String, String> msgs, int timeoutMs) throws Exception {
        Map<String, JSONObject> out = new LinkedHashMap<>();
        if (msgs.isEmpty()) return out;
        try (DatagramSocket s = new DatagramSocket()) {
            s.setSoTimeout(120);
            byte[] buf = new byte[4096];
            long end = System.currentTimeMillis() + timeoutMs, next = 0;
            while (System.currentTimeMillis() < end && out.size() < msgs.size()) {
                if (System.currentTimeMillis() >= next) {
                    for (Map.Entry<String, String> e : msgs.entrySet())
                        if (!out.containsKey(e.getKey())) send(s, InetAddress.getByName(e.getKey()), e.getValue());
                    next = System.currentTimeMillis() + 350;
                }
                try {
                    DatagramPacket p = new DatagramPacket(buf, buf.length);
                    s.receive(p);
                    String ip = p.getAddress().getHostAddress();
                    if (!msgs.containsKey(ip)) continue;
                    out.put(ip, new JSONObject(new String(p.getData(), 0, p.getLength(), StandardCharsets.UTF_8)));
                } catch (SocketTimeoutException | JSONException ignored) { }
            }
        }
        return out;
    }

    private static List<InetAddress> broadcasts() {
        List<InetAddress> l = new ArrayList<>();
        try {
            for (Enumeration<NetworkInterface> en = NetworkInterface.getNetworkInterfaces(); en.hasMoreElements(); ) {
                NetworkInterface ni = en.nextElement();
                if (!ni.isUp() || ni.isLoopback()) continue;
                for (InterfaceAddress ia : ni.getInterfaceAddresses())
                    if (ia.getBroadcast() != null && !l.contains(ia.getBroadcast())) l.add(ia.getBroadcast());
            }
        } catch (Exception ignored) { }
        try { l.add(InetAddress.getByName("255.255.255.255")); } catch (Exception ignored) { }
        return l;
    }

    private JSONArray discover(int ms) throws Exception {
        Map<String, String> macs = new LinkedHashMap<>();
        WifiManager wm = (WifiManager) ctx.getSystemService(Context.WIFI_SERVICE);
        WifiManager.MulticastLock lock = wm != null ? wm.createMulticastLock("easyhome-wiz") : null;
        if (lock != null) { lock.setReferenceCounted(false); lock.acquire(); }
        try (DatagramSocket s = new DatagramSocket()) {
            s.setBroadcast(true);
            s.setSoTimeout(150);
            JSONObject reg = new JSONObject();
            reg.put("phoneMac", "AAAAAAAAAAAA");
            reg.put("register", false);
            reg.put("phoneIp", "1.2.3.4");
            reg.put("id", "1");
            String[] probes = { msg("getPilot", null), msg("registration", reg) };
            List<InetAddress> bcs = broadcasts();
            byte[] buf = new byte[4096];
            long end = System.currentTimeMillis() + Math.max(1000, Math.min(ms, 8000)), next = 0;
            while (System.currentTimeMillis() < end) {
                if (System.currentTimeMillis() >= next) {
                    for (InetAddress b : bcs) for (String p : probes) send(s, b, p);
                    next = System.currentTimeMillis() + 700;
                }
                try {
                    DatagramPacket p = new DatagramPacket(buf, buf.length);
                    s.receive(p);
                    JSONObject j = new JSONObject(new String(p.getData(), 0, p.getLength(), StandardCharsets.UTF_8));
                    JSONObject r = j.optJSONObject("result");
                    if (r != null && r.has("mac")) macs.put(p.getAddress().getHostAddress(), r.optString("mac"));
                } catch (SocketTimeoutException | JSONException ignored) { }
            }
        } finally {
            if (lock != null) lock.release();
        }
        // Twinkly-julelys findes på samme tur (deres egen søgning på port 5555)
        JSONArray tw = Twinkly.discover(broadcasts(), 1500);
        List<String> ips = new ArrayList<>(macs.keySet());
        JSONArray lamps = get(ips, 2000);
        Map<String, String> cfg = new LinkedHashMap<>();
        for (String ip : ips) cfg.put(ip, msg("getSystemConfig", null));
        Map<String, JSONObject> sys = ask(cfg, 2000);
        for (int i = 0; i < lamps.length(); i++) {
            JSONObject l = lamps.getJSONObject(i);
            JSONObject r = sys.containsKey(l.getString("ip")) ? sys.get(l.getString("ip")).optJSONObject("result") : null;
            if (r != null) { l.put("module", r.optString("moduleName")); l.put("fw", r.optString("fwVersion")); }
        }
        for (int i = 0; i < tw.length(); i++) lamps.put(tw.get(i));
        return lamps;
    }

    private JSONArray get(List<String> ips, int ms) throws Exception {
        Map<String, String> m = new LinkedHashMap<>();
        for (String ip : ips) m.put(ip, msg("getPilot", null));
        Map<String, JSONObject> res = ask(m, ms);
        JSONArray out = new JSONArray();
        for (Map.Entry<String, JSONObject> e : res.entrySet()) {
            JSONObject r = e.getValue().optJSONObject("result");
            if (r == null) continue;
            JSONObject l = new JSONObject();
            l.put("ip", e.getKey());
            for (Iterator<String> it = r.keys(); it.hasNext(); ) { String k = it.next(); l.put(k, r.get(k)); }
            out.put(l);
        }
        return out;
    }

    private JSONArray set(List<String> ips, JSONObject params) throws Exception {
        if (params == null) throw new IllegalArgumentException("Mangler params");
        JSONObject p = new JSONObject();
        for (String k : new String[] { "state", "dimming", "temp", "r", "g", "b", "c", "w", "sceneId", "speed" })
            if (params.has(k)) p.put(k, params.get(k));
        Map<String, String> m = new LinkedHashMap<>();
        for (String ip : ips) m.put(ip, msg("setPilot", p));
        Map<String, JSONObject> res = ask(m, 2000);
        JSONArray done = new JSONArray();
        for (String ip : res.keySet()) done.put(ip);
        return done;
    }
}
