package com.edward.homeplanner;

import android.util.Base64;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URI;
import java.net.URL;
import java.net.URLEncoder;

/** Reads the title, channel, picture and description of a YouTube or TikTok video. */
final class VideoInfo {
    private VideoInfo() {}

    static String load(String url, String tag) {
        JSONObject out = new JSONObject();
        try {
            out.put("tag", tag);
            boolean tiktok = hostIs(url, "tiktok.com");
            if (!tiktok && !hostIs(url, "youtube.com") && !hostIs(url, "youtu.be")) throw new Exception("not a video link");
            String q = URLEncoder.encode(url, "UTF-8");
            JSONObject o = new JSONObject(new String(get(tiktok ? "https://www.tiktok.com/oembed?url=" + q
                    : "https://www.youtube.com/oembed?format=json&url=" + q, 200_000), "UTF-8"));
            out.put("title", o.optString("title"));
            out.put("author", o.optString("author_name"));
            // new recipes keep their own copy of the picture, so it also shows without internet
            if ("new".equals(tag)) {
                try {
                    String t = o.optString("thumbnail_url");
                    if (hostIs(t, "ytimg.com") || hostHas(t, "tiktokcdn")) out.put("thumb", "data:image/jpeg;base64," + Base64.encodeToString(get(t, 400_000), Base64.NO_WRAP));
                } catch (Exception ignored) {}
            }
            if (!tiktok) {
                try { out.put("desc", description(new String(get(url, 3_000_000), "UTF-8"))); } catch (Exception ignored) {}
            }
        } catch (Exception e) {
            try { out.put("error", 1); } catch (Exception ignored) {}
        }
        return out.toString();
    }

    private static String description(String page) throws Exception {
        String mark = "\"shortDescription\":\"";
        int a = page.indexOf(mark);
        if (a < 0) return "";
        a += mark.length();
        int b = a;
        while (b < page.length() && page.charAt(b) != '"') b += page.charAt(b) == '\\' ? 2 : 1;
        String s = new JSONArray("[\"" + page.substring(a, Math.min(b, page.length())) + "\"]").getString(0);
        return s.length() > 5000 ? s.substring(0, 5000) : s;
    }

    private static String host(String url) {
        try { URI u = new URI(url); return "https".equals(u.getScheme()) && u.getHost() != null ? u.getHost().toLowerCase() : ""; }
        catch (Exception e) { return ""; }
    }
    private static boolean hostIs(String url, String h) { String x = host(url); return x.equals(h) || x.endsWith("." + h); }
    private static boolean hostHas(String url, String part) { return host(url).matches("([a-z0-9-]+\\.)*" + part + "[a-z0-9-]*\\.com"); }

    private static byte[] get(String url, int max) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(12000);
        c.setReadTimeout(15000);
        c.setRequestProperty("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126 Safari/537.36");
        c.setRequestProperty("Accept-Language", "en");
        try (InputStream in = c.getInputStream()) {
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            byte[] buf = new byte[16384]; int n;
            while ((n = in.read(buf)) > 0 && o.size() < max) o.write(buf, 0, n);
            return o.toByteArray();
        } finally { c.disconnect(); }
    }
}
