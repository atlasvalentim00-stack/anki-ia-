package app.revisaonoite;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import java.util.Calendar;
import java.util.TimeZone;

public class Lembrete {
    static final String CANAL = "revisao";

    public static void agendar(Context c, boolean on, int h, int m) {
        c.getSharedPreferences("rn", 0).edit().putBoolean("on", on).putInt("h", h).putInt("m", m).apply();
        reagendar(c);
    }

    public static void reagendar(Context c) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        PendingIntent pi = PendingIntent.getBroadcast(c, 1, new Intent(c, AlarmeReceiver.class),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        am.cancel(pi);
        SharedPreferences p = c.getSharedPreferences("rn", 0);
        if (!p.getBoolean("on", true)) return;
        Calendar cal = Calendar.getInstance();
        cal.set(Calendar.HOUR_OF_DAY, p.getInt("h", 19));
        cal.set(Calendar.MINUTE, p.getInt("m", 0));
        cal.set(Calendar.SECOND, 0);
        cal.set(Calendar.MILLISECOND, 0);
        if (cal.getTimeInMillis() <= System.currentTimeMillis() + 1000) cal.add(Calendar.DAY_OF_YEAR, 1);
        am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, cal.getTimeInMillis(), pi);
    }

    // Mesmo rodízio da tela: 2026-12-17 (dia 20804) = DRE
    static String demoDeHoje() {
        long agora = System.currentTimeMillis();
        long dia = (agora + TimeZone.getTimeZone("America/Sao_Paulo").getOffset(agora)) / 86400000L;
        String[] o = {"DRE", "DVA", "DFC", "DMPL"};
        return o[(int) (((dia - 20804) % 4 + 4) % 4)];
    }

    public static void notificar(Context c) {
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        Notification.Builder b;
        if (Build.VERSION.SDK_INT >= 26) {
            nm.createNotificationChannel(new NotificationChannel(CANAL, "Revisão diária", NotificationManager.IMPORTANCE_DEFAULT));
            b = new Notification.Builder(c, CANAL);
        } else {
            b = new Notification.Builder(c);
        }
        PendingIntent pi = PendingIntent.getActivity(c, 2, new Intent(c, MainActivity.class),
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        b.setSmallIcon(R.drawable.ic_notif)
                .setContentTitle("Revisão da Noite")
                .setContentText("Hoje é " + demoDeHoje() + ". Cinco minutos antes de dormir.")
                .setContentIntent(pi)
                .setAutoCancel(true);
        nm.notify(1, b.build());
    }
}
