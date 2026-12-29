package org.wafaalturath.watconnect.staging.pilote;

import android.net.ConnectivityManager;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "WatConnectivity")
public class WatConnectivity extends Plugin {
    @PluginMethod
    public void state(PluginCall call) {
        try {
            ConnectivityManager manager = getContext().getSystemService(ConnectivityManager.class);
            JSObject result = new JSObject();
            result.put("absent", manager.getActiveNetwork() == null);
            call.resolve(result);
        } catch (RuntimeException unavailable) {
            call.reject("Network status unavailable");
        }
    }
}
