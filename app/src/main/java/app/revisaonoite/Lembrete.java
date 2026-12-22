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
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;
import java.util.TimeZone;
import org.json.JSONArray;
import org.json.JSONObject;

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

    public static void salvarBizus(Context c, String json) {
        c.getSharedPreferences("rn", 0).edit().putString("bz", json).apply();
    }

    static String hojeSP() {
        SimpleDateFormat f = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
        f.setTimeZone(TimeZone.getTimeZone("America/Sao_Paulo"));
        return f.format(new Date());
    }

    public static void notificar(Context c) {
        String titulo = "Revisão da Noite";
        String texto = "Hoje é " + demoDeHoje() + ". Cinco minutos antes de dormir.";
        String k = null;
        try {
            JSONArray a = new JSONArray(c.getSharedPreferences("rn", 0).getString("bz", "[]"));
            String h = hojeSP();
            for (int i = 0; i < a.length(); i++) {
                JSONObject o = a.getJSONObject(i);
                if (h.equals(o.getString("d"))) {
                    titulo = "Bizu do dia · " + o.getString("n");
                    texto = o.getString("t");
                    k = o.getString("k");
                    break;
                }
            }
        } catch (Exception e) { }
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        Notification.Builder b;
        if (Build.VERSION.SDK_INT >= 26) {
            nm.createNotificationChannel(new NotificationChannel(CANAL, "Revisão diária", NotificationManager.IMPORTANCE_DEFAULT));
            b = new Notification.Builder(c, CANAL);
        } else {
            b = new Notification.Builder(c);
        }
        Intent it = new Intent(c, MainActivity.class);
        if (k != null) it.putExtra("k", k);
        PendingIntent pi = PendingIntent.getActivity(c, 2, it, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        b.setSmallIcon(R.drawable.ic_notif)
                .setContentTitle(titulo)
                .setContentText(texto)
                .setStyle(new Notification.BigTextStyle().bigText(texto))
                .setContentIntent(pi)
                .setAutoCancel(true);
        nm.notify(1, b.build());
    }
}
