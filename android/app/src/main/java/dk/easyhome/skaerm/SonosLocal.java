package dk.easyhome.skaerm;

import android.content.Context;
import android.net.wifi.WifiManager;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.DatagramPacket;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.MulticastSocket;
import java.net.Socket;
import java.net.SocketTimeoutException;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Sonos direkte på husets net (UPnP), så vægskærmen ikke skal gå via serveren for at styre og følge musikken.
 *   sonosFind               → højttalerne: [{id: RINCON_…, ip, room}]
 *   sonosSoap {ip, path, svc, action, args:{…}} → svaret som tekst (XML), som siden selv læser
 * Kun adresser på det lokale net (192.168.x, 10.x, 172.16–31.x) og port 1400.
 */
final class SonosLocal {
    private SonosLocal() { }

    static boolean localIp(String ip) {
        return ip != null && (ip.matches("^192\\.168\\.\\d{1,3}\\.\\d{1,3}$") || ip.matches("^10\\.\\d{1,3}\\.\\d{1,3}\\.\\d{1,3}$") || ip.matches("^172\\.(1[6-9]|2\\d|3[01])\\.\\d{1,3}\\.\\d{1,3}$"));
    }

    static JSONArray find(Context ctx, int ms) throws Exception {
        WifiManager wm = (WifiManager) ctx.getApplicationContext().getSystemService(Context.WIFI_SERVICE);
        WifiManager.MulticastLock lock = wm != null ? wm.createMulticastLock("easyhome-sonos") : null;
        Map<String, String> ips = new LinkedHashMap<>();
        if (lock != null) lock.acquire();
        try (MulticastSocket s = new MulticastSocket()) {
            s.setSoTimeout(400);
            String q = "M-SEARCH * HTTP/1.1\r\nHOST: 239.255.255.250:1900\r\nMAN: \"ssdp:discover\"\r\nMX: 1\r\nST: urn:schemas-upnp-org:device:ZonePlayer:1\r\n\r\n";
            byte[] b = q.getBytes(StandardCharsets.US_ASCII);
            InetAddress grp = InetAddress.getByName("239.255.255.250");
            for (int i = 0; i < 2; i++) s.send(new DatagramPacket(b, b.length, grp, 1900));
            long end = System.currentTimeMillis() + ms; byte[] buf = new byte[2048];
            while (System.currentTimeMillis() < end) {
                DatagramPacket p = new DatagramPacket(buf, buf.length);
                try { s.receive(p); } catch (SocketTimeoutException t) { continue; }
                String r = new String(p.getData(), 0, p.getLength(), StandardCharsets.US_ASCII);
                if (!r.contains("Sonos") && !r.contains("ZonePlayer")) continue;
                String ip = p.getAddress().getHostAddress();
                if (localIp(ip)) ips.put(ip, ip);
            }
        } finally { if (lock != null && lock.isHeld()) lock.release(); }
        JSONArray out = new JSONArray();
        for (String ip : ips.keySet()) {
            try {
                String x = http(ip, "GET", "/xml/device_description.xml", null, null, 1500);
                String udn = tag(x, "UDN"); String room = tag(x, "roomName");
                if (udn == null) continue;
                out.put(new JSONObject().put("id", udn.replace("uuid:", "")).put("ip", ip).put("room", room == null ? "" : room));
            } catch (Exception ignored) { }
        }
        return out;
    }

    static String soap(String ip, String path, String svc, String action, JSONObject args) throws Exception { return soap(ip, path, svc, action, args, 2500); }
    static String soap(String ip, String path, String svc, String action, JSONObject args, int ms) throws Exception {
        if (!localIp(ip)) throw new IllegalArgumentException("Ikke en lokal adresse");
        if (!path.matches("^/MediaRenderer/[A-Za-z]+/Control$") && !path.matches("^/MediaServer/[A-Za-z]+/Control$")) throw new IllegalArgumentException("Ukendt tjeneste");
        if (!svc.matches("^[A-Za-z]+$") || !action.matches("^[A-Za-z]+$")) throw new IllegalArgumentException("Ugyldig handling");
        StringBuilder a = new StringBuilder();
        if (args != null) { java.util.Iterator<String> it = args.keys(); while (it.hasNext()) { String k = it.next(); if (!k.matches("^[A-Za-z]+$")) continue; a.append('<').append(k).append('>').append(esc(args.optString(k))).append("</").append(k).append('>'); } }
        String ns = "urn:schemas-upnp-org:service:" + svc + ":1";
        String body = "<?xml version=\"1.0\" encoding=\"utf-8\"?><s:Envelope xmlns:s=\"http://schemas.xmlsoap.org/soap/envelope/\" s:encodingStyle=\"http://schemas.xmlsoap.org/soap/encoding/\"><s:Body><u:" + action + " xmlns:u=\"" + ns + "\">" + a + "</u:" + action + "></s:Body></s:Envelope>";
        return http(ip, "POST", path, body, "\"" + ns + "#" + action + "\"", Math.max(1000, Math.min(15000, ms)));
    }

    /** Cover fra højttaleren (http på husets net) som data-URL, så siden (https) kan vise det. Kun http://<lokal ip>:1400/… */
    static String art(String url) throws Exception {
        Matcher m = Pattern.compile("^http://([0-9.]+):1400(/[^\\s]*)$").matcher(url == null ? "" : url);
        if (!m.find() || !localIp(m.group(1))) throw new IllegalArgumentException("Ikke et lokalt cover");
        try (Socket so = new Socket()) {
            so.connect(new InetSocketAddress(m.group(1), 1400), 2500); so.setSoTimeout(4000);
            OutputStream os = so.getOutputStream();
            os.write(("GET " + m.group(2) + " HTTP/1.0\r\nHost: " + m.group(1) + ":1400\r\nConnection: close\r\n\r\n").getBytes(StandardCharsets.US_ASCII)); os.flush();
            InputStream in = so.getInputStream(); ByteArrayOutputStream all = new ByteArrayOutputStream(); byte[] buf = new byte[8192]; int n;
            while ((n = in.read(buf)) > 0) { all.write(buf, 0, n); if (all.size() > 3_000_000) break; }
            byte[] b = all.toByteArray(); int i = -1;
            for (int k = 0; k + 3 < b.length; k++) if (b[k] == 13 && b[k + 1] == 10 && b[k + 2] == 13 && b[k + 3] == 10) { i = k; break; }
            if (i < 0) throw new Exception("Tomt svar");
            String head = new String(b, 0, i, StandardCharsets.US_ASCII);
            if (!head.matches("(?s)^HTTP/1\\.[01] 200.*")) throw new Exception(head.split("\r\n")[0]);
            Matcher ct = Pattern.compile("(?i)content-type:\\s*([^\\r\\n;]+)").matcher(head);
            String type = ct.find() ? ct.group(1).trim() : "image/jpeg";
            byte[] body = java.util.Arrays.copyOfRange(b, i + 4, b.length);
            return "data:" + type + ";base64," + android.util.Base64.encodeToString(body, android.util.Base64.NO_WRAP);
        }
    }

    private static String esc(String s) { return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\"", "&quot;"); }
    private static String tag(String x, String t) { Matcher m = Pattern.compile("<" + t + ">([^<]*)</" + t + ">").matcher(x); return m.find() ? m.group(1) : null; }

    /** Lille HTTP-klient over en almindelig forbindelse (appen tillader ellers ikke http). */
    private static String http(String ip, String method, String path, String body, String soapAction, int timeout) throws Exception {
        try (Socket so = new Socket()) {
            so.connect(new InetSocketAddress(ip, 1400), timeout); so.setSoTimeout(timeout);
            byte[] bb = body == null ? new byte[0] : body.getBytes(StandardCharsets.UTF_8);
            StringBuilder h = new StringBuilder();
            h.append(method).append(' ').append(path).append(" HTTP/1.1\r\nHost: ").append(ip).append(":1400\r\nConnection: close\r\n");
            if (body != null) h.append("Content-Type: text/xml; charset=\"utf-8\"\r\nContent-Length: ").append(bb.length).append("\r\n");
            if (soapAction != null) h.append("SOAPACTION: ").append(soapAction).append("\r\n");
            h.append("\r\n");
            OutputStream os = so.getOutputStream(); os.write(h.toString().getBytes(StandardCharsets.US_ASCII)); os.write(bb); os.flush();
            InputStream in = so.getInputStream(); ByteArrayOutputStream all = new ByteArrayOutputStream(); byte[] buf = new byte[8192]; int n;
            while ((n = in.read(buf)) > 0) { all.write(buf, 0, n); if (all.size() > 2_000_000) break; }
            // Pak svaret ud som bytes (chunk-længder er i bytes – æ, ø og å fylder to), og lav det først til tekst bagefter
            byte[] b = all.toByteArray(); int i = -1;
            for (int k = 0; k + 3 < b.length; k++) if (b[k] == 13 && b[k + 1] == 10 && b[k + 2] == 13 && b[k + 3] == 10) { i = k; break; }
            if (i < 0) throw new Exception("Tomt svar");
            String head = new String(b, 0, i, StandardCharsets.ISO_8859_1);
            byte[] restB = java.util.Arrays.copyOfRange(b, i + 4, b.length);
            if (head.toLowerCase().contains("transfer-encoding: chunked")) restB = unchunk(restB);
            String rest = new String(restB, StandardCharsets.UTF_8);
            if (!head.startsWith("HTTP/1.1 200") && !head.startsWith("HTTP/1.0 200")) throw new Exception(head.split("\r\n")[0] + " " + rest.replaceAll("<[^>]+>", " ").trim());
            return rest;
        }
    }
    private static byte[] unchunk(byte[] s) {
        ByteArrayOutputStream o = new ByteArrayOutputStream(); int p = 0;
        while (p < s.length) {
            int e = -1; for (int k = p; k + 1 < s.length; k++) if (s[k] == 13 && s[k + 1] == 10) { e = k; break; }
            if (e < 0) break; int len;
            try { len = Integer.parseInt(new String(s, p, e - p, StandardCharsets.ISO_8859_1).trim().split(";")[0], 16); } catch (Exception x) { break; }
            if (len == 0) break; int st = e + 2; int en = Math.min(s.length, st + len); o.write(s, st, en - st); p = en + 2;
        }
        return o.toByteArray();
    }
}
