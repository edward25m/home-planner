package com.edward.homeplanner;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Matrix;
import android.graphics.Point;
import android.net.Uri;
import android.util.Log;

import com.google.android.gms.common.moduleinstall.ModuleInstall;
import com.google.android.gms.common.moduleinstall.ModuleInstallClient;
import com.google.android.gms.common.moduleinstall.ModuleInstallRequest;
import com.google.android.gms.tasks.Tasks;
import com.google.mlkit.vision.common.InputImage;
import com.google.mlkit.vision.text.Text;
import com.google.mlkit.vision.text.TextRecognition;
import com.google.mlkit.vision.text.TextRecognizer;
import com.google.mlkit.vision.text.latin.TextRecognizerOptions;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.InputStream;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Reads the words on a receipt photo, on the phone. The page (receipt.js) turns them into items. */
final class ReceiptReader {
    private static final int MAX = 3200;
    private static final Pattern PRICE = Pattern.compile("\\d[.,]\\s?\\d{2}(?!\\d)|\\d[.,]\\s?\\d{3}");

    private ReceiptReader() {}

    /** Returns {lines:[{t,x,y,h}]} with the receipt turned upright, or {error}. */
    static String read(Context c, Uri uri) {
        TextRecognizer r = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS);
        try {
            Bitmap b = load(c, uri);
            if (b == null) return "{\"error\":1}";
            if (!ready(c, r)) return "{\"error\":2}";
            // Receipts are often photographed sideways, and the photo doesn't say so. Keep the turn that shows the most prices.
            Text best = null;
            int top = -1;
            for (int turn : new int[]{0, 90, 270, 180}) {
                Bitmap t = b;
                if (turn != 0) { Matrix m = new Matrix(); m.postRotate(turn); t = Bitmap.createBitmap(b, 0, 0, b.getWidth(), b.getHeight(), m, true); }
                Text x = Tasks.await(r.process(InputImage.fromBitmap(t, 0)));
                if (t != b) t.recycle();
                int n = 0;
                for (Text.TextBlock k : x.getTextBlocks()) for (Text.Line l : k.getLines()) if (Math.abs(tilt(l)) < 0.5) { Matcher p = PRICE.matcher(l.getText()); while (p.find()) n++; }
                if (n > top) { top = n; best = x; }
            }
            return json(best);
        } catch (Throwable e) { Log.w("homeplanner", "receipt", e); return "{\"error\":1}"; }
        finally { r.close(); }
    }

    /** The first time, the phone fetches the reading part once. After that it works without internet. */
    private static boolean ready(Context c, TextRecognizer r) throws Exception {
        ModuleInstallClient m = ModuleInstall.getClient(c);
        if (Tasks.await(m.areModulesAvailable(r)).areModulesAvailable()) return true;
        Tasks.await(m.installModules(ModuleInstallRequest.newBuilder().addApi(r).build()));
        for (int i = 0; i < 60; i++) { if (Tasks.await(m.areModulesAvailable(r)).areModulesAvailable()) return true; Thread.sleep(2000); }
        return false;
    }

    private static double tilt(Text.Line l) {
        Point[] p = l.getCornerPoints();
        return p == null || p.length < 4 ? 0 : Math.atan2(p[1].y - p[0].y, p[1].x - p[0].x);
    }

    private static String json(Text t) throws Exception {
        List<Text.Line> lines = new ArrayList<>();
        List<Double> tilts = new ArrayList<>();
        for (Text.TextBlock k : t.getTextBlocks()) for (Text.Line l : k.getLines()) {
            if (l.getCornerPoints() == null || Math.abs(tilt(l)) > 0.6) continue;
            lines.add(l);
            if (l.getText().length() > 7) tilts.add(tilt(l));
        }
        Collections.sort(tilts);
        double a = tilts.isEmpty() ? 0 : -tilts.get(tilts.size() / 2), cos = Math.cos(a), sin = Math.sin(a);
        JSONArray out = new JSONArray();
        for (Text.Line l : lines) {
            Point[] p = l.getCornerPoints();
            double x = p[0].x, y = (p[0].y + p[3].y) / 2.0, h = Math.hypot(p[3].x - p[0].x, p[3].y - p[0].y);
            out.put(new JSONObject().put("t", l.getText()).put("x", x * cos - y * sin).put("y", x * sin + y * cos).put("h", h));
        }
        return new JSONObject().put("lines", out).toString();
    }

    private static Bitmap load(Context c, Uri uri) throws Exception {
        BitmapFactory.Options o = new BitmapFactory.Options();
        o.inJustDecodeBounds = true;
        try (InputStream in = c.getContentResolver().openInputStream(uri)) { BitmapFactory.decodeStream(in, null, o); }
        int big = Math.max(o.outWidth, o.outHeight);
        o.inJustDecodeBounds = false;
        o.inSampleSize = 1;
        while (big / o.inSampleSize > MAX * 1.5) o.inSampleSize *= 2;
        try (InputStream in = c.getContentResolver().openInputStream(uri)) { return BitmapFactory.decodeStream(in, null, o); }
    }
}
