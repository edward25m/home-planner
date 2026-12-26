package com.edward.homeplanner;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONObject;

/** Turns the list of upcoming reminders from the page into Android alarms. */
public final class Reminders {
    static final int TIMER_ID = 777;
    private static final String PREFS = "reminders";

    private Reminders() {}

    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE); }

    /** json: [{id, at (ms), title, text, route}, ...]. Replaces everything scheduled before. */
    public static synchronized void schedule(Context c, String json) {
        AlarmManager am = c.getSystemService(AlarmManager.class);
        if (am == null) return;
        SharedPreferences p = prefs(c);
        // cancel the old ones
        try {
            JSONArray old = new JSONArray(p.getString("list", "[]"));
            for (int i = 0; i < old.length(); i++) {
                JSONObject o = old.getJSONObject(i);
                am.cancel(pending(c, o.getInt("id"), o.optString("title"), o.optString("text"), o.optString("route"), o.optString("key"), false));
            }
        } catch (Exception ignored) {}
        p.edit().putString("list", json).apply();
        setAll(c, json);
    }

    /** After a restart or an app update the alarms are gone, so set them again. */
    public static void rescheduleAll(Context c) { setAll(c, prefs(c).getString("list", "[]")); }

    private static void setAll(Context c, String json) {
        long now = System.currentTimeMillis();
        try {
            JSONArray a = new JSONArray(json);
            for (int i = 0; i < a.length(); i++) {
                JSONObject o = a.getJSONObject(i);
                long at = o.getLong("at");
                if (at <= now) continue;
                set(c, at, pending(c, o.getInt("id"), o.optString("title"), o.optString("text"), o.optString("route"), o.optString("key"), false));
            }
        } catch (Exception ignored) {}
    }

    public static void startTimer(Context c, int seconds, String label) {
        set(c, System.currentTimeMillis() + seconds * 1000L, pending(c, TIMER_ID, "⏰ Time's up", label, "timer", "", true));
    }

    public static void cancelTimer(Context c) {
        AlarmManager am = c.getSystemService(AlarmManager.class);
        if (am != null) am.cancel(pending(c, TIMER_ID, "", "", "timer", "", true));
    }

    private static PendingIntent pending(Context c, int id, String title, String text, String route, String key, boolean timer) {
        Intent i = new Intent(c, ReminderReceiver.class)
                .setAction("com.edward.homeplanner.REMIND." + id)
                .putExtra("id", id).putExtra("title", title).putExtra("text", text)
                .putExtra("route", route).putExtra("key", key).putExtra("timer", timer);
        return PendingIntent.getBroadcast(c, id, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static void set(Context c, long at, PendingIntent pi) {
        AlarmManager am = c.getSystemService(AlarmManager.class);
        if (am == null) return;
        try {
            if (Build.VERSION.SDK_INT >= 31 && !am.canScheduleExactAlarms()) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
            else am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
        } catch (SecurityException e) {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
        }
    }
}
