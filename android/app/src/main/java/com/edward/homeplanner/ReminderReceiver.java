package com.edward.homeplanner;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Fires when a reminder or cooking timer is due. */
public class ReminderReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) {
        DayWidget.refresh(c);
        String key = i.getStringExtra("key");
        if (key != null && !key.isEmpty() && DayWidget.ticked(c, key)) return; // already ticked on the widget
        Notify.show(c, i.getIntExtra("id", 1), i.getStringExtra("title"), i.getStringExtra("text"),
                i.getStringExtra("route"), i.getBooleanExtra("timer", false));
    }
}
