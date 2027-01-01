package com.edward.homeplanner;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Home screen widget: the rest of today, in time order, with ticks.
 * The page works out the next 14 days and stores them here. Ticks made on the widget are kept
 * until the app opens, which then does the real work (amounts at home, lunch boxes and so on).
 */
public class DayWidget extends AppWidgetProvider {
    private static final String TICK = "com.edward.homeplanner.TICK", REFRESH = "com.edward.homeplanner.REFRESH";
    private static final long MIN = 60_000L;

    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences("widget", Context.MODE_PRIVATE); }

    // ---- used by the page
    static void setItems(Context c, String json) { prefs(c).edit().putString("items", json).apply(); refresh(c); }

    static synchronized String takeTicks(Context c) {
        String t = prefs(c).getString("ticks", "[]");
        prefs(c).edit().remove("ticks").apply();
        return t;
    }

    static boolean canPin(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        return m != null && m.isRequestPinAppWidgetSupported() && ids(c, m).length == 0;
    }

    static void pin(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        if (m == null || !m.requestPinAppWidget(new ComponentName(c, DayWidget.class), null, null))
            Ui.toast(c, "Hold an empty spot on the home screen, tap Widgets, then Home Planner");
    }

    // ---- ticks
    private static JSONArray ticks(Context c) {
        try { return new JSONArray(prefs(c).getString("ticks", "[]")); } catch (Exception e) { return new JSONArray(); }
    }

    private static JSONObject tickFor(JSONArray ticks, String key) {
        for (int i = 0; i < ticks.length(); i++) {
            JSONObject t = ticks.optJSONObject(i);
            if (t != null && key.equals(t.optString("d") + "|" + t.optString("u"))) return t;
        }
        return null;
    }

    /** key is "date|item". */
    static boolean ticked(Context c, String key) { JSONObject t = tickFor(ticks(c), key); return t != null && t.optBoolean("v"); }

    private static synchronized void toggle(Context c, String d, String u, boolean wasDone) {
        try {
            JSONArray a = ticks(c);
            JSONObject t = tickFor(a, d + "|" + u);
            if (t == null) { t = new JSONObject().put("d", d).put("u", u); a.put(t); }
            t.put("v", !wasDone).put("ts", System.currentTimeMillis());
            prefs(c).edit().putString("ticks", a.toString()).apply();
        } catch (Exception ignored) {}
    }

    // ---- system events
    @Override public void onReceive(Context c, Intent i) {
        if (TICK.equals(i.getAction())) { toggle(c, i.getStringExtra("d"), i.getStringExtra("u"), i.getBooleanExtra("done", false)); refresh(c); }
        else if (REFRESH.equals(i.getAction())) refresh(c);
        else super.onReceive(c, i);
    }
    @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { refresh(c); }
    @Override public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle o) { refresh(c); }

    private static int[] ids(Context c, AppWidgetManager m) { return m.getAppWidgetIds(new ComponentName(c, DayWidget.class)); }

    static void refresh(Context c) {
        try {
            AppWidgetManager m = AppWidgetManager.getInstance(c);
            if (m == null) return;
            int[] ids = ids(c, m);
            if (ids.length == 0) return;
            JSONArray items;
            try { items = new JSONArray(prefs(c).getString("items", "[]")); } catch (Exception e) { items = new JSONArray(); }
            long next = 0;
            for (int id : ids) {
                Bundle o = m.getAppWidgetOptions(id);
                boolean land = c.getResources().getConfiguration().orientation == Configuration.ORIENTATION_LANDSCAPE;
                int h = o.getInt(land ? AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT : AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 180);
                RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_day);
                next = fill(c, v, items, Math.max(46, h - 60));
                m.updateAppWidget(id, v);
            }
            AlarmManager am = c.getSystemService(AlarmManager.class);
            if (am != null && next > 0) am.set(AlarmManager.RTC, next, PendingIntent.getBroadcast(c, 0,
                    new Intent(c, DayWidget.class).setAction(REFRESH), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        } catch (Exception ignored) {} // a widget must never crash the app
    }

    /** Draws the rows that fit in the given height (dp) and returns when to draw again. */
    private static long fill(Context c, RemoteViews v, JSONArray items, int room) {
        long now = System.currentTimeMillis();
        LocalDate day = LocalDate.now();
        String today = day.toString(), tomorrow = day.plusDays(1).toString();
        long next = day.plusDays(1).atStartOfDay(ZoneId.systemDefault()).toInstant().toEpochMilli() + 1000;
        JSONArray ticks = ticks(c);
        List<JSONObject> a = new ArrayList<>(), b = new ArrayList<>();
        int total = 0, done = 0;
        boolean covered = false;
        for (int i = 0; i < items.length(); i++) {
            JSONObject o = items.optJSONObject(i);
            if (o == null) continue;
            String d = o.optString("d");
            boolean isToday = today.equals(d);
            if (!isToday && !tomorrow.equals(d)) continue;
            covered |= isToday;
            JSONObject t = tickFor(ticks, d + "|" + o.optString("u"));
            boolean is = t != null ? t.optBoolean("v") : o.optBoolean("done");
            // a fresh tick stays visible for a minute, so a slip can be undone
            boolean fresh = t != null && is && now - t.optLong("ts") < MIN;
            if (fresh) next = Math.min(next, t.optLong("ts") + MIN + 500);
            long at = o.optLong("at"), end = o.optLong("end");
            if (isToday && o.optBoolean("c")) { total++; if (is) done++; }
            if (isToday) for (long x : new long[]{at, end, Math.max(end, at + 60 * MIN)}) if (x > now) next = Math.min(next, x + 1000);
            if (is && !fresh) continue;
            if (isToday && !o.optBoolean("k") && Math.max(end, at + 60 * MIN) < now) continue;
            try { o.put("is", is); } catch (Exception ignored) {}
            (isToday ? a : b).add(o);
        }
        v.setTextViewText(R.id.w_date, day.format(DateTimeFormatter.ofPattern("EEE d MMM", Locale.ENGLISH)));
        v.setTextViewText(R.id.w_count, total > 0 ? done + " of " + total + " done" : "");
        v.setOnClickPendingIntent(R.id.w_head, open(c, "today"));
        v.setOnClickPendingIntent(R.id.w_empty, open(c, "today"));
        v.removeAllViews(R.id.w_rows);
        int shown = 0;
        for (JSONObject o : a) { if (room < 46) break; v.addView(R.id.w_rows, row(c, o, now, true)); room -= 46; shown++; }
        if (!b.isEmpty() && room >= 72) {
            RemoteViews l = new RemoteViews(c.getPackageName(), R.layout.widget_label);
            l.setTextViewText(R.id.l_text, a.isEmpty() ? "All done today. Tomorrow:" : "Tomorrow");
            v.addView(R.id.w_rows, l);
            room -= 26;
            for (JSONObject o : b) { if (room < 46) break; v.addView(R.id.w_rows, row(c, o, now, false)); room -= 46; shown++; }
        }
        v.setViewVisibility(R.id.w_empty, shown == 0 ? View.VISIBLE : View.GONE);
        v.setTextViewText(R.id.w_empty, covered ? "All done for today" : "Open Home Planner to load your day");
        return next;
    }

    private static RemoteViews row(Context c, JSONObject o, long now, boolean today) {
        RemoteViews r = new RemoteViews(c.getPackageName(), R.layout.widget_row);
        String d = o.optString("d"), u = o.optString("u"), name = o.optString("n");
        boolean is = o.optBoolean("is"), late = today && !is && o.optBoolean("k") && o.optLong("end") < now;
        r.setTextViewText(R.id.r_time, o.optString("t"));
        r.setTextColor(R.id.r_time, c.getColor(late ? R.color.w_late : R.color.w_text));
        r.setTextViewText(R.id.r_name, name);
        String sub = o.optString("s");
        r.setTextViewText(R.id.r_sub, late ? "Late · " + sub : sub);
        r.setViewVisibility(R.id.r_sub, sub.isEmpty() && !late ? View.GONE : View.VISIBLE);
        r.setOnClickPendingIntent(R.id.r_open, open(c, "see:" + d + ":" + u));
        if (today && o.optBoolean("c")) {
            r.setImageViewResource(R.id.r_check, is ? R.drawable.w_on : R.drawable.w_off);
            r.setContentDescription(R.id.r_check, (is ? "Undo " : "Done: ") + name);
            Intent i = new Intent(c, DayWidget.class).setAction(TICK).setData(Uri.fromParts("tick", d + "|" + u, null))
                    .putExtra("d", d).putExtra("u", u).putExtra("done", is);
            r.setOnClickPendingIntent(R.id.r_check, PendingIntent.getBroadcast(c, 0, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        } else r.setViewVisibility(R.id.r_check, View.INVISIBLE);
        return r;
    }

    private static PendingIntent open(Context c, String route) {
        Intent i = new Intent(c, MainActivity.class).setAction("com.edward.homeplanner.WIDGET").setData(Uri.fromParts("open", route, null))
                .putExtra("route", route).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(c, 0, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}
