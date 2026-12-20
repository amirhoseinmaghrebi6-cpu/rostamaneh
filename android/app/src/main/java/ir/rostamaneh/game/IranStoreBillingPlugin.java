package ir.rostamaneh.game;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Native Capacitor Billing Bridge for Cafe Bazaar (Poolakey) & Myket IAB.
 *
 * Flavor-aware via BuildConfig.STORE_NAME ("cafebazaar" | "myket").
 * To activate real production purchases:
 *   1. Replace BAZAAR_RSA_KEY / MYKET_RSA_KEY in android/app/build.gradle.
 *   2. Add Poolakey (cafebazaarImplementation) and Myket Billing (myketImplementation).
 *   3. Invoke the store SDK inside purchaseProduct() and resolve with purchaseToken
 *      so the frontend forwards it to /api/purchases/verify on your Iran VPS.
 */
@CapacitorPlugin(name = "IranStoreBilling")
public class IranStoreBillingPlugin extends Plugin {

    @PluginMethod
    public void getStoreInfo(PluginCall call) {
        JSObject ret = new JSObject();
        ret.put("store", BuildConfig.STORE_NAME);
        ret.put("packageName", getContext().getPackageName());
        call.resolve(ret);
    }

    @PluginMethod
    public void purchaseProduct(PluginCall call) {
        String sku = call.getString("sku");
        if (sku == null || sku.trim().isEmpty()) {
            call.reject("Missing product SKU");
            return;
        }

        // Reject gracefully with clear message until the real Poolakey / Myket RSA key
        // and native SDK callback are wired during final Android Studio signing.
        String store = BuildConfig.STORE_NAME;
        call.reject("درگاه پرداخت بومی (" + store + ") برای محصول " + sku + " آماده اتصال نهایی SDK است.");
    }
}
