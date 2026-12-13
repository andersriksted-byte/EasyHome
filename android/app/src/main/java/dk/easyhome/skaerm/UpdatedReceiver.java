package dk.easyhome.skaerm;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Når appen er opdateret, åbnes easyHome igen af sig selv. */
public class UpdatedReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context ctx, Intent intent) {
        if (!Intent.ACTION_MY_PACKAGE_REPLACED.equals(intent.getAction())) return;
        try {
            Intent it = new Intent(ctx, MainActivity.class);
            it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_REORDER_TO_FRONT);
            ctx.startActivity(it);
        } catch (Exception ignored) { }
    }
}
