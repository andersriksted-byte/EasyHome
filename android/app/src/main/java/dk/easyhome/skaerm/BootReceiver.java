package dk.easyhome.skaerm;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Starter easyHome, når skærmen er tændt (eller appen er opdateret). */
public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        try { LightTimers.schedule(c.getApplicationContext()); } catch (Exception ignored) { } // timerne for lys bestilles igen efter genstart
        try {
            Intent go = new Intent(c, MainActivity.class);
            go.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT);
            c.startActivity(go);
        } catch (Exception ignored) { }
    }
}
