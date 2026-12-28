package org.wafaalturath.watconnect.staging.pilote;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.atomic.AtomicBoolean;

@CapacitorPlugin(name = "WatExport")
public class WatExport extends Plugin {
    private final AtomicBoolean pending = new AtomicBoolean();

    @PluginMethod
    public void save(PluginCall call) {
        String name = call.getString("name", "");
        String text = call.getString("text", "");
        boolean calendar = name.equals("planning.ics") && text.startsWith("BEGIN:VCALENDAR\r\n");
        boolean single = name.equals("WAT-brouillon.json") && text.startsWith("{\"format\":\"WAT-draft-1\",");
        boolean shelf = name.equals("WAT-copies.json") && text.startsWith("{\"format\":\"WAT-shelf-1\",");
        if (!(calendar || single || shelf) || text.length() > (calendar ? 32768 : single ? 1500000 : 12500000)) {
            call.reject("invalid_export");
            return;
        }
        if (!pending.compareAndSet(false, true)) {
            call.reject("busy");
            return;
        }
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType(calendar ? "text/calendar" : "application/json")
            .putExtra(Intent.EXTRA_LOCAL_ONLY, true)
            .putExtra(Intent.EXTRA_TITLE, name);
        try {
            startActivityForResult(call, intent, "saveResult");
        } catch (RuntimeException ex) {
            pending.set(false);
            call.reject("picker_unavailable");
        }
    }

    @ActivityCallback
    private void saveResult(PluginCall call, ActivityResult result) {
        if (call == null) { pending.set(false); return; }
        Uri uri = result.getData() == null ? null : result.getData().getData();
        String text = call.getString("text");
        if (result.getResultCode() != Activity.RESULT_OK || uri == null ||
                !"content".equals(uri.getScheme()) || text == null) {
            pending.set(false);
            call.reject("cancelled");
            return;
        }
        bridge.execute(() -> {
            try {
                try (OutputStream out = getContext().getContentResolver().openOutputStream(uri, "wt")) {
                    if (out == null) throw new java.io.IOException();
                    out.write(text.getBytes(StandardCharsets.UTF_8));
                }
                call.resolve();
            } catch (Exception ex) {
                call.reject("export_failed");
            } finally {
                pending.set(false);
            }
        });
    }
}
