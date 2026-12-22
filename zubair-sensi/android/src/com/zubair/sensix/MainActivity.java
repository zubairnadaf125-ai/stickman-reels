package com.zubair.sensix;

import android.annotation.TargetApi;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.Display;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.TextView;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;

/** One screen: the pages from assets/web shown in a WebView. */
public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String START = "https://" + HOST + "/index.html";
    private WebView web;
    private boolean asking;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        fastestScreen();
        try {
            web = new WebView(this);
        } catch (RuntimeException noWebView) {
            TextView t = new TextView(this);
            t.setText(R.string.no_webview);
            t.setTextSize(18);
            t.setPadding(60, 120, 60, 60);
            setContentView(t);
            return;
        }
        web.setBackgroundColor(0xFF0A0719);
        web.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setSupportZoom(false);
        s.setTextZoom(100);
        web.setWebViewClient(new Pages());
        web.addJavascriptInterface(new Bridge(this), "ZS");
        if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) WebView.setWebContentsDebuggingEnabled(true);
        FrameLayout frame = new FrameLayout(this);
        frame.setBackgroundColor(color(R.color.bar));
        frame.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(frame, new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        if (Build.VERSION.SDK_INT >= 35) keepClearOfBars(frame);
        if (state == null || web.restoreState(state) == null) web.loadUrl(START);
    }

    private int color(int id) { return getResources().getColor(id, getTheme()); }

    /** Android 15 and newer draw the app under the status bar, the buttons and the keyboard: keep the page out of there. */
    @TargetApi(30)
    private static void keepClearOfBars(View frame) {
        frame.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            @Override
            public WindowInsets onApplyWindowInsets(View v, WindowInsets all) {
                Insets i = all.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(i.left, i.top, i.right, i.bottom);
                return WindowInsets.CONSUMED;
            }
        });
    }

    /** Asks for the highest refresh rate the screen has, at the resolution it already uses. */
    private void fastestScreen() {
        Window w = getWindow();
        Display d = getWindowManager().getDefaultDisplay();
        Display.Mode now = d.getMode(), best = now;
        for (Display.Mode m : d.getSupportedModes())
            if (m.getPhysicalWidth() == now.getPhysicalWidth() && m.getPhysicalHeight() == now.getPhysicalHeight() && m.getRefreshRate() > best.getRefreshRate()) best = m;
        if (best != now) {
            WindowManager.LayoutParams p = w.getAttributes();
            p.preferredDisplayModeId = best.getModeId();
            w.setAttributes(p);
        }
    }

    /** The page decides: close a dialog, go one page back, or (answer false) leave the app. No answer from a stuck page: the second press leaves. */
    @Override
    public void onBackPressed() {
        if (web == null || asking) { finish(); return; }
        asking = true;
        web.evaluateJavascript("window.zsBack ? zsBack() : false", new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String handled) {
                asking = false;
                if (!"true".equals(handled)) finish();
            }
        });
    }
    @Override
    protected void onPause() { super.onPause(); if (web != null) web.onPause(); }
    @Override
    protected void onResume() { super.onResume(); if (web != null) web.onResume(); }
    @Override
    protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); if (web != null) web.saveState(out); }
    @Override
    protected void onDestroy() {
        drop();
        super.onDestroy();
    }
    private void drop() {
        if (web == null) return;
        ((ViewGroup) web.getParent()).removeView(web);
        web.destroy();
        web = null;
    }

    private final class Pages extends WebViewClient {
        private final Map<String, String> types = new HashMap<String, String>();
        Pages() {
            types.put("html", "text/html"); types.put("js", "text/javascript"); types.put("css", "text/css"); types.put("json", "application/json");
            types.put("woff2", "font/woff2"); types.put("png", "image/png"); types.put("svg", "image/svg+xml"); types.put("txt", "text/plain");
        }

        /** Files of the app come from the APK, everything else (photos) from the internet. */
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if (!HOST.equals(u.getHost())) return null;
            String path = u.getPath();
            if (path == null || path.equals("/") || path.contains("..")) path = "/index.html";
            String type = types.get(path.substring(path.lastIndexOf('.') + 1));
            boolean text = type != null && (type.startsWith("text/") || type.equals("application/json"));
            try {
                Map<String, String> head = new HashMap<String, String>();
                head.put("Cache-Control", "no-cache");
                WebResourceResponse res = new WebResourceResponse(type == null ? "application/octet-stream" : type, text ? "utf-8" : null, getAssets().open("web" + path));
                res.setStatusCodeAndReasonPhrase(200, "OK");
                res.setResponseHeaders(head);
                return res;
            } catch (IOException missing) {
                return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", new HashMap<String, String>(), new ByteArrayInputStream(new byte[0]));
            }
        }

        /** Links to other sites open in the browser. */
        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            if (HOST.equals(u.getHost())) return false;
            if ("https".equals(u.getScheme()) || "upi".equals(u.getScheme())) try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (ActivityNotFoundException noBrowser) { android.widget.Toast.makeText(MainActivity.this, "Ise kholne wala app nahi mila.", android.widget.Toast.LENGTH_LONG).show(); }
            return true;
        }

        /** The WebView process was killed (low memory): start the page again instead of crashing. */
        @Override
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            if (v == web) { drop(); recreate(); }
            return true;
        }
    }
}
