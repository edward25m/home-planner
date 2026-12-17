package com.edward.homeplanner;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;

/** Builds the notifications you see on the phone. */
public final class Notify {
    static final String REMIND = "reminders", TIMER = "timers";

    private Notify() {}

    public static void channels(Context c) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        if (nm == null) return;
        NotificationChannel r = new NotificationChannel(REMIND, "Reminders", NotificationManager.IMPORTANCE_HIGH);
        r.setDescription("Meal prep, cooking, shopping and chore reminders");
        nm.createNotificationChannel(r);
        NotificationChannel t = new NotificationChannel(TIMER, "Cooking timers", NotificationManager.IMPORTANCE_HIGH);
        t.setDescription("When a cooking timer finishes");
        t.enableVibration(true);
        t.setVibrationPattern(new long[]{0, 600, 300, 600, 300, 600});
        nm.createNotificationChannel(t);
    }

    public static void show(Context c, int id, String title, String text, String route, boolean timer) {
        channels(c);
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        if (nm == null) return;
        Intent open = new Intent(c, MainActivity.class).putExtra("route", route)
                .setAction("com.edward.homeplanner.OPEN." + id)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pi = PendingIntent.getActivity(c, id, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification n = new Notification.Builder(c, timer ? TIMER : REMIND)
                .setSmallIcon(R.drawable.ic_notif)
                .setColor(0xFF1D4ED8)
                .setContentTitle(title)
                .setContentText(text)
                .setStyle(new Notification.BigTextStyle().bigText(text))
                .setContentIntent(pi)
                .setAutoCancel(true)
                .setCategory(timer ? Notification.CATEGORY_ALARM : Notification.CATEGORY_REMINDER)
                .build();
        try { nm.notify(id, n); } catch (SecurityException ignored) {}
    }
}
