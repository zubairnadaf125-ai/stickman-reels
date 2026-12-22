package com.zubair.sensix;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.ActivityManager;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.net.Uri;
import android.os.BatteryManager;
import android.os.Build;
import android.os.PowerManager;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.util.Base64;
import android.util.DisplayMetrics;
import android.view.Display;
import android.webkit.JavascriptInterface;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;

/** What the pages may ask the phone for. Called as window.ZS from assets/web/js. Nothing here leaves the phone. */
public final class Bridge {
    private static final String[] MARKET_NAME = { "ro.product.marketname", "ro.vendor.oplus.market.name", "ro.oppo.market.name", "ro.vivo.market.name", "ro.config.marketing_name", "ro.product.vendor.marketname", "ro.product.odm.marketname" };
    private static final String[][] GAMES = { { "com.dts.freefiremax", "Free Fire MAX" }, { "com.dts.freefireth", "Free Fire" } };
    private static final double[] GB = { 1, 1.5, 2, 3, 4, 6, 8, 10, 12, 16, 18, 24, 32 };
    private final Activity app;

    Bridge(Activity a) { app = a; }

    @SuppressLint("PrivateApi")
    private static String property(String key) {
        try { return String.valueOf(Class.forName("android.os.SystemProperties").getMethod("get", String.class).invoke(null, key)).trim(); } catch (Exception e) { return ""; }
    }

    /** The phone in hand as JSON. */
    @JavascriptInterface
    public String device() {
        JSONObject o = new JSONObject();
        try {
            String name = "";
            for (String k : MARKET_NAME) { name = property(k); if (name.length() > 0) break; }
            o.put("model", Build.MODEL).put("brand", Build.BRAND).put("maker", Build.MANUFACTURER).put("device", Build.DEVICE).put("name", name).put("android", Build.VERSION.RELEASE);
            if (Build.VERSION.SDK_INT >= 31) o.put("chip", Build.SOC_MODEL);

            Display d = app.getWindowManager().getDefaultDisplay();
            Display.Mode now = d.getMode();
            float top = now.getRefreshRate();
            for (Display.Mode m : d.getSupportedModes()) top = Math.max(top, m.getRefreshRate());
            DisplayMetrics x = new DisplayMetrics();
            d.getRealMetrics(x);
            o.put("w", now.getPhysicalWidth()).put("h", now.getPhysicalHeight()).put("hz", Math.round(top)).put("hzNow", Math.round(d.getRefreshRate()));
            if (x.xdpi > 60 && x.ydpi > 60) o.put("inch", Math.round(Math.hypot(x.widthPixels / x.xdpi, x.heightPixels / x.ydpi) * 100) / 100.0);

            ActivityManager.MemoryInfo mem = new ActivityManager.MemoryInfo();
            ((ActivityManager) app.getSystemService(Context.ACTIVITY_SERVICE)).getMemoryInfo(mem);
            double gb = mem.totalMem / 1073741824.0;
            for (double g : GB) if (gb <= g) { o.put("ram", g); break; }

            o.put("saver", ((PowerManager) app.getSystemService(Context.POWER_SERVICE)).isPowerSaveMode());
            Intent b = app.registerReceiver(null, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
            if (b != null) o.put("temp", b.getIntExtra(BatteryManager.EXTRA_TEMPERATURE, 0) / 10.0);
        } catch (JSONException e) { /* the fields that are there still help */ }
        return o.toString();
    }

    /** Tells phones apart for the membership code. The page only ever shows a short hash of it. */
    @SuppressLint("HardwareIds")
    @JavascriptInterface
    public String id() { return android.provider.Settings.Secure.getString(app.getContentResolver(), android.provider.Settings.Secure.ANDROID_ID); }

    @JavascriptInterface
    public void copy(final String text) {
        app.runOnUiThread(new Runnable() { @Override public void run() { ((ClipboardManager) app.getSystemService(Context.CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("Sensi X Esports", text)); } });
    }

    @JavascriptInterface
    public void vibrate(int ms) {
        Vibrator v = (Vibrator) app.getSystemService(Context.VIBRATOR_SERVICE);
        if (v == null || !v.hasVibrator()) return;
        long t = Math.max(1, Math.min(ms, 200));
        if (Build.VERSION.SDK_INT >= 26) v.vibrate(VibrationEffect.createOneShot(t, VibrationEffect.DEFAULT_AMPLITUDE)); else v.vibrate(t);
    }

    /** Installed versions of the game: [{ "id": package, "name": label }] */
    @JavascriptInterface
    public String games() {
        JSONArray a = new JSONArray();
        for (String[] g : GAMES) if (app.getPackageManager().getLaunchIntentForPackage(g[0]) != null) try { a.put(new JSONObject().put("id", g[0]).put("name", g[1])); } catch (JSONException e) { /* skip */ }
        return a.toString();
    }

    @JavascriptInterface
    public void play(String id) {
        for (String[] g : GAMES) if (g[0].equals(id)) {
            Intent i = app.getPackageManager().getLaunchIntentForPackage(id);
            if (i != null) app.startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        }
    }

    /** Opens the share sheet with the picture (PNG as base64) and the numbers as text. */
    @JavascriptInterface
    public boolean share(String png, String text) {
        try {
            File f = CardProvider.file(app);
            FileOutputStream out = new FileOutputStream(f);
            try { out.write(Base64.decode(png, Base64.DEFAULT)); } finally { out.close(); }
            Uri u = CardProvider.uri();
            Intent i = new Intent(Intent.ACTION_SEND).setType("image/png").putExtra(Intent.EXTRA_STREAM, u).putExtra(Intent.EXTRA_TEXT, text).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            i.setClipData(ClipData.newRawUri(null, u));
            app.startActivity(Intent.createChooser(i, "Sensitivity bhejo"));
            return true;
        } catch (IOException e) { return false; }
    }
}
