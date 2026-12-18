package app.revisaonoite;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class AlarmeReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        Lembrete.notificar(c);
        Lembrete.reagendar(c);
    }
}
