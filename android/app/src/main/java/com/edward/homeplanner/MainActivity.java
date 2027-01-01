package com.edward.homeplanner;

import android.Manifest;
import android.app.Activity;
import android.app.AlarmManager;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import android.provider.Settings;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.core.content.FileProvider;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;

/** The whole app is a page in assets/ shown in a WebView. This class gives that page phone powers. */
public class MainActivity extends Activity {
    private static final int REQ_SAVE = 11, REQ_OPEN = 12, REQ_NOTIF = 13, REQ_SNAP = 14, REQ_PHOTO = 15;

    private WebView web;
    private boolean pageReady = false;
    private String pendingRoute = null;
    private String pendingSave = null;
    private Uri pendingPhoto = null;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        web = new WebView(this);
        web.setBackgroundColor(Color.TRANSPARENT);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setTextZoom(100);
        web.setWebChromeClient(new WebChromeClient()); // needed for confirm() boxes
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                String u = r.getUrl().toString();
                if (u.startsWith("http")) { openUrl(u); return true; }
                return false;
            }
            @Override public void onPageFinished(WebView v, String url) {
                pageReady = true;
                if (pendingRoute != null) { route(pendingRoute); pendingRoute = null; }
                if (pendingPhoto != null) { readReceipt(pendingPhoto); pendingPhoto = null; }
            }
        });
        web.addJavascriptInterface(new Bridge(), "Android");
        setContentView(web);
        pendingRoute = routeOf(getIntent());
        pendingPhoto = photoOf(getIntent());
        web.loadUrl("file:///android_asset/index.html");

        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, REQ_NOTIF);
        }
        Notify.channels(this);
    }

    @Override protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        Uri photo = photoOf(i);
        if (photo != null) { if (pageReady) readReceipt(photo); else pendingPhoto = photo; return; }
        String r = routeOf(i);
        if (r == null) return;
        if (pageReady) route(r); else pendingRoute = r;
    }

    /** A tapped reminder, or a video link shared from another app. */
    private static String routeOf(Intent i) {
        if (Intent.ACTION_SEND.equals(i.getAction())) {
            String t = i.getStringExtra(Intent.EXTRA_TEXT);
            return t == null ? null : "video:" + t;
        }
        return i.getStringExtra("route");
    }

    /** A receipt photo shared from the gallery. */
    @SuppressWarnings("deprecation")
    private static Uri photoOf(Intent i) {
        return Intent.ACTION_SEND.equals(i.getAction()) && i.getType() != null && i.getType().startsWith("image/") ? i.getParcelableExtra(Intent.EXTRA_STREAM) : null;
    }

    private File photoFile() { return new File(getCacheDir(), "receipt.jpg"); }

    private void readReceipt(Uri uri) {
        js("window.onReceiptBusy && window.onReceiptBusy()");
        new Thread(() -> {
            String json = ReceiptReader.read(this, uri);
            runOnUiThread(() -> js("window.onReceipt(" + JSONObject.quote(json) + ")"));
        }, "receipt").start();
    }

    private void js(String code) { web.evaluateJavascript(code, null); }

    private void route(String r) {
        web.evaluateJavascript("window.openRoute && window.openRoute(" + JSONObject.quote(r) + ")", null);
    }

    @Override public void onBackPressed() {
        web.evaluateJavascript("window.onBack ? window.onBack() : false", v -> {
            if (!"true".equals(v)) finish();
        });
    }

    @Override protected void onResume() {
        super.onResume();
        // settings like "allow notifications" may have changed while we were away
        if (pageReady) web.evaluateJavascript("window.dispatchEvent && document.dispatchEvent(new Event('visibilitychange'))", null);
    }

    private void openUrl(String u) {
        try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(u))); }
        catch (ActivityNotFoundException e) { Ui.toast(this, "No app can open that link"); }
    }

    @Override protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req == REQ_SNAP) { if (res == RESULT_OK && photoFile().length() > 0) readReceipt(Uri.fromFile(photoFile())); return; }
        if (res != RESULT_OK || data == null || data.getData() == null) { pendingSave = null; return; }
        Uri uri = data.getData();
        if (req == REQ_SAVE && pendingSave != null) {
            try (OutputStream out = getContentResolver().openOutputStream(uri, "wt")) {
                out.write(pendingSave.getBytes(StandardCharsets.UTF_8));
                Ui.toast(this, "Saved");
            } catch (Exception e) { Ui.toast(this, "Couldn't save the file"); }
            pendingSave = null;
        } else if (req == REQ_PHOTO) {
            readReceipt(uri);
        } else if (req == REQ_OPEN) {
            try (InputStream in = getContentResolver().openInputStream(uri)) {
                ByteArrayOutputStream bo = new ByteArrayOutputStream();
                byte[] buf = new byte[8192]; int n;
                while ((n = in.read(buf)) > 0) bo.write(buf, 0, n);
                String text = bo.toString("UTF-8");
                web.evaluateJavascript("window.onBackupLoaded(" + JSONObject.quote(text) + ")", null);
            } catch (Exception e) { Ui.toast(this, "Couldn't open that file"); }
        }
    }

    /** Everything the page can ask the phone to do. Called from JavaScript as Android.name(...). */
    private class Bridge {
        private File stateFile() { return new File(getFilesDir(), "state.json"); }

        @JavascriptInterface public String loadState() {
            try { File f = stateFile(); return f.exists() ? new String(Files.readAllBytes(f.toPath()), StandardCharsets.UTF_8) : ""; }
            catch (Exception e) { return ""; }
        }

        @JavascriptInterface public void saveState(String json) {
            try {
                File tmp = new File(getFilesDir(), "state.tmp");
                try (FileOutputStream o = new FileOutputStream(tmp)) { o.write(json.getBytes(StandardCharsets.UTF_8)); o.getFD().sync(); }
                if (!tmp.renameTo(stateFile())) { Files.copy(tmp.toPath(), stateFile().toPath(), java.nio.file.StandardCopyOption.REPLACE_EXISTING); tmp.delete(); }
            } catch (Exception ignored) {}
        }

        @JavascriptInterface public void schedule(String json) { Reminders.schedule(MainActivity.this, json); }
        @JavascriptInterface public void widget(String json) { DayWidget.setItems(MainActivity.this, json); }
        @JavascriptInterface public String takeTicks() { return DayWidget.takeTicks(MainActivity.this); }
        @JavascriptInterface public boolean canPin() { return DayWidget.canPin(MainActivity.this); }
        @JavascriptInterface public void pinWidget() { runOnUiThread(() -> DayWidget.pin(MainActivity.this)); }

        @JavascriptInterface public void startTimer(int seconds, String label) { Reminders.startTimer(MainActivity.this, seconds, label); }
        @JavascriptInterface public void cancelTimer() { Reminders.cancelTimer(MainActivity.this); }

        @JavascriptInterface public void openUrl(String u) { runOnUiThread(() -> MainActivity.this.openUrl(u)); }

        @JavascriptInterface public void fetchVideo(String url, String tag) {
            new Thread(() -> {
                String json = VideoInfo.load(url, tag);
                runOnUiThread(() -> web.evaluateJavascript("window.onVideo(" + JSONObject.quote(json) + ")", null));
            }).start();
        }

        @JavascriptInterface public void share(String text) {
            runOnUiThread(() -> {
                Intent i = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text);
                startActivity(Intent.createChooser(i, "Share list"));
            });
        }

        /** Opens WhatsApp with the list, or any other app when WhatsApp isn't there. */
        @JavascriptInterface public void whatsapp(String text) {
            runOnUiThread(() -> {
                for (String pkg : new String[]{"com.whatsapp", "com.whatsapp.w4b"}) {
                    try { startActivity(new Intent(Intent.ACTION_SEND).setType("text/plain").setPackage(pkg).putExtra(Intent.EXTRA_TEXT, text)); return; }
                    catch (ActivityNotFoundException ignored) {}
                }
                share(text);
            });
        }

        @JavascriptInterface public void receipt(boolean camera) {
            runOnUiThread(() -> {
                try {
                    if (camera) {
                        photoFile().delete();
                        Uri out = FileProvider.getUriForFile(MainActivity.this, getPackageName() + ".files", photoFile());
                        startActivityForResult(new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, out)
                                .addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION), REQ_SNAP);
                    } else startActivityForResult(new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*"), REQ_PHOTO);
                } catch (Exception e) { Ui.toast(MainActivity.this, camera ? "No camera app found" : "No gallery app found"); }
            });
        }

        /** Colours the phone's own bars to match the section. */
        @JavascriptInterface public void bars(String top, String bottom) {
            runOnUiThread(() -> {
                int a = Color.parseColor(top), b = Color.parseColor(bottom);
                getWindow().setStatusBarColor(a);
                getWindow().setNavigationBarColor(b);
                int f = getWindow().getDecorView().getSystemUiVisibility() & ~(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
                if (Color.luminance(a) > 0.35) f |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
                if (Color.luminance(b) > 0.35) f |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
                getWindow().getDecorView().setSystemUiVisibility(f);
            });
        }

        @JavascriptInterface public void saveFile(String content, String name, String mime) {
            runOnUiThread(() -> {
                pendingSave = content;
                Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(mime).putExtra(Intent.EXTRA_TITLE, name);
                try { startActivityForResult(i, REQ_SAVE); } catch (Exception e) { Ui.toast(MainActivity.this, "No file app found"); }
            });
        }

        @JavascriptInterface public void loadBackup() {
            runOnUiThread(() -> {
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                try { startActivityForResult(i, REQ_OPEN); } catch (Exception e) { Ui.toast(MainActivity.this, "No file app found"); }
            });
        }

        @JavascriptInterface public void keepScreenOn(boolean on) {
            runOnUiThread(() -> {
                if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }

        @JavascriptInterface public boolean notifOk() {
            return Build.VERSION.SDK_INT < 33 || checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED;
        }

        @JavascriptInterface public void askNotif() {
            runOnUiThread(() -> {
                Intent i = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName());
                try { startActivity(i); } catch (Exception e) { Ui.toast(MainActivity.this, "Open Settings > Apps > Home Planner > Notifications"); }
            });
        }

        @JavascriptInterface public boolean exactOk() {
            if (Build.VERSION.SDK_INT < 31) return true;
            AlarmManager am = getSystemService(AlarmManager.class);
            return am != null && am.canScheduleExactAlarms();
        }

        @JavascriptInterface public void askExact() {
            if (Build.VERSION.SDK_INT < 31) return;
            runOnUiThread(() -> {
                try { startActivity(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:" + getPackageName()))); }
                catch (Exception e) { Ui.toast(MainActivity.this, "Open Settings > Apps > Home Planner > Alarms & reminders"); }
            });
        }

        @JavascriptInterface public void checkUpdates() { runOnUiThread(() -> Updater.check(MainActivity.this, false)); }
        @JavascriptInterface public String version() { return Updater.currentVersion(MainActivity.this); }
        @JavascriptInterface public void toast(String msg) { runOnUiThread(() -> Ui.toast(MainActivity.this, msg)); }
    }
}
