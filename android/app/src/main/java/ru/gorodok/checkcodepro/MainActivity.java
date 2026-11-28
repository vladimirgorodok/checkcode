package ru.gorodok.checkcodepro;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.MimeTypeMap;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.Toast;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.io.DataInputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicInteger;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/**
 * CheckCode Pro — нативная оболочка вокруг офлайн-приложения из assets/www.
 * Свой package (ru.gorodok.checkcodepro), своя иконка и заставка.
 */
public class MainActivity extends Activity {

    private static final String APP_HOST = "appassets.androidplatform.net";
    private static final String APP_URL = "https://" + APP_HOST + "/assets/www/index.html?native=1";
    private static final int COLOR_BG = 0xff0b1020;

    private static final int REQ_FILE_CHOOSER = 1001;
    private static final int REQ_EXPORT = 1002;
    private static final int REQ_IMPORT = 1003;
    private static final int MAX_FETCH_SIZE = 2 * 1024 * 1024; // 2 MB
    private static final int FETCH_TIMEOUT = 15000;

    private static final Map<String, String> MIME = new HashMap<>();
    static {
        MIME.put("html", "text/html");
        MIME.put("js", "text/javascript");
        MIME.put("mjs", "text/javascript");
        MIME.put("css", "text/css");
        MIME.put("json", "application/json");
        MIME.put("webmanifest", "application/manifest+json");
        MIME.put("svg", "image/svg+xml");
        MIME.put("png", "image/png");
        MIME.put("jpg", "image/jpeg");
        MIME.put("jpeg", "image/jpeg");
        MIME.put("webp", "image/webp");
        MIME.put("ico", "image/x-icon");
        MIME.put("woff", "font/woff");
        MIME.put("woff2", "font/woff2");
        MIME.put("ttf", "font/ttf");
    }

    private WebView webView;
    private FrameLayout root;
    private FrameLayout teableOverlay;
    private View splash;
    private WindowInsets lastInsets;
    private ValueCallback<Uri[]> filePathCallback;
    private String pendingExport;
    private boolean pageReady = false;
    private boolean minElapsed = false;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final ExecutorService fetchExecutor = Executors.newCachedThreadPool();
    private final AtomicInteger fetchIdCounter = new AtomicInteger(0);

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        Window window = getWindow();
        window.setStatusBarColor(COLOR_BG);
        window.setNavigationBarColor(COLOR_BG);
        window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);

        root = new FrameLayout(this);
        root.setBackgroundColor(COLOR_BG);
        setContentView(root, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));

        if (android.os.Build.VERSION.SDK_INT >= 30) {
            window.setDecorFitsSystemWindows(false);
        } else {
            window.getDecorView().setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
        }

        webView = new WebView(this);
        webView.setBackgroundColor(COLOR_BG);
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        root.addView(webView, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
        settings.setTextZoom(100);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return serveLocal(request.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (uri == null) return true;
                if (APP_HOST.equals(uri.getHost())) return false;
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, uri));
                } catch (Exception ignored) {
                }
                return true;
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                pageReady = true;
                if (lastInsets != null) applySafeArea(lastInsets);
                maybeHideSplash();
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,
                                             FileChooserParams params) {
                if (filePathCallback != null) filePathCallback.onReceiveValue(null);
                filePathCallback = callback;
                Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("*/*");
                try {
                    startActivityForResult(intent, REQ_FILE_CHOOSER);
                } catch (Exception e) {
                    filePathCallback = null;
                    Toast.makeText(MainActivity.this, "Не удалось открыть выбор файла",
                            Toast.LENGTH_SHORT).show();
                    return false;
                }
                return true;
            }
        });

        webView.addJavascriptInterface(new Bridge(), "CheckCodeBridge");

        root.setOnApplyWindowInsetsListener((v, insets) -> {
            lastInsets = insets;
            applySafeArea(insets);
            return insets;
        });

        buildSplash();
        webView.loadUrl(APP_URL);
        handler.postDelayed(() -> { minElapsed = true; maybeHideSplash(); }, 1100);
    }

    private void buildSplash() {
        ImageView view = new ImageView(this);
        view.setBackgroundColor(COLOR_BG);
        view.setScaleType(ImageView.ScaleType.CENTER_INSIDE);
        int pad = Math.round(getResources().getDisplayMetrics().density * 28);
        view.setPadding(pad, pad, pad, pad);
        int logoId = getResources().getIdentifier("splash_mark", "drawable", getPackageName());
        if (logoId != 0) view.setImageResource(logoId);
        splash = view;
        root.addView(splash, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
    }

    private void maybeHideSplash() {
        if (splash == null || !pageReady || !minElapsed) return;
        final View s = splash;
        splash = null;
        s.animate().alpha(0f).setDuration(360).withEndAction(() -> {
            try { root.removeView(s); } catch (Exception ignored) {}
        }).start();
    }

    private void applySafeArea(WindowInsets insets) {
        if (webView == null) return;
        try {
            int top, right, bottom, left;
            if (android.os.Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets sys = insets.getInsets(
                        WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                top = sys.top; right = sys.right; bottom = sys.bottom; left = sys.left;
            } else {
                top = insets.getSystemWindowInsetTop();
                right = insets.getSystemWindowInsetRight();
                bottom = insets.getSystemWindowInsetBottom();
                left = insets.getSystemWindowInsetLeft();
            }
            float d = getResources().getDisplayMetrics().density;
            String js = "if(window.__applySafeArea)window.__applySafeArea("
                    + Math.round(top / d) + "," + Math.round(right / d) + ","
                    + Math.round(bottom / d) + "," + Math.round(left / d) + ")";
            webView.evaluateJavascript(js, null);
        } catch (Throwable ignored) {
        }
    }

    private WebResourceResponse serveLocal(Uri uri) {
        if (uri == null || !APP_HOST.equals(uri.getHost())) return null;
        String path = uri.getPath();
        if (path == null) path = "/";
        while (path.startsWith("/")) path = path.substring(1);
        if (path.startsWith("assets/")) path = path.substring("assets/".length());
        if (path.isEmpty() || path.endsWith("/")) path += "index.html";

        String ext = "";
        int dot = path.lastIndexOf('.');
        if (dot >= 0) ext = path.substring(dot + 1).toLowerCase(Locale.US);
        String mime = MIME.get(ext);
        if (mime == null) {
            String guessed = MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
            mime = guessed != null ? guessed : "application/octet-stream";
        }
        try {
            InputStream in = getAssets().open(path);
            WebResourceResponse response = new WebResourceResponse(mime, "UTF-8", in);
            Map<String, String> headers = new HashMap<>();
            headers.put("Cache-Control", "no-store");
            response.setResponseHeaders(headers);
            return response;
        } catch (Exception e) {
            return null;
        }
    }

    private void callJs(String js) {
        handler.post(() -> { if (webView != null) webView.evaluateJavascript(js, null); });
    }

    private void readImportedDocument(Uri uri) {
        if (uri == null) return;
        try (InputStream in = getContentResolver().openInputStream(uri)) {
            if (in == null) throw new Exception("empty");
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            int read, total = 0;
            while ((read = in.read(buf)) > 0) {
                total += read;
                if (total > 16 * 1024 * 1024) throw new Exception("too large");
                out.write(buf, 0, read);
            }
            String text = out.toString("UTF-8");
            callJs("window.__onImportText && window.__onImportText(" + JSONObject.quote(text) + ")");
        } catch (Exception e) {
            runOnUiThread(() -> Toast.makeText(this, "Не удалось прочитать файл",
                    Toast.LENGTH_SHORT).show());
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == REQ_FILE_CHOOSER) {
            if (filePathCallback != null) {
                Uri[] results = null;
                if (resultCode == RESULT_OK && data != null && data.getData() != null) {
                    results = new Uri[]{data.getData()};
                }
                filePathCallback.onReceiveValue(results);
                filePathCallback = null;
            }
            return;
        }
        if (requestCode == REQ_EXPORT) {
            boolean ok = false;
            if (resultCode == RESULT_OK && data != null && data.getData() != null && pendingExport != null) {
                try (OutputStream out = getContentResolver().openOutputStream(data.getData())) {
                    if (out != null) {
                        out.write(pendingExport.getBytes(StandardCharsets.UTF_8));
                        out.flush();
                        ok = true;
                    }
                } catch (Exception ignored) {
                }
            }
            pendingExport = null;
            callJs("window.__onExportDone && window.__onExportDone(" + ok + ")");
            return;
        }
        if (requestCode == REQ_IMPORT) {
            if (resultCode == RESULT_OK && data != null && data.getData() != null) {
                readImportedDocument(data.getData());
            }
            return;
        }
        super.onActivityResult(requestCode, resultCode, data);
    }

    @Override
    public void onBackPressed() {
        if (webView == null) {
            super.onBackPressed();
            return;
        }
        webView.evaluateJavascript(
                "window.__appBack ? String(window.__appBack()) : 'false'",
                value -> {
                    if (!"true".equals(value)) moveTaskToBack(true);
                });
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            try { webView.stopLoading(); } catch (Exception ignored) {}
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    /** Мост: буфер обмена, тактильный отклик, файлы, внешние ссылки. */
    public class Bridge {
        @android.webkit.JavascriptInterface
        public void copyText(final String text) {
            runOnUiThread(() -> {
                try {
                    ClipboardManager manager = (ClipboardManager) getSystemService(CLIPBOARD_SERVICE);
                    if (manager != null) {
                        manager.setPrimaryClip(ClipData.newPlainText("CheckCode Pro", text));
                    }
                } catch (Throwable ignored) {
                }
            });
        }

        @android.webkit.JavascriptInterface
        public String readClipboard() {
            try {
                ClipboardManager manager = (ClipboardManager) getSystemService(CLIPBOARD_SERVICE);
                if (manager != null && manager.hasPrimaryClip()) {
                    ClipData clip = manager.getPrimaryClip();
                    if (clip != null && clip.getItemCount() > 0) {
                        CharSequence text = clip.getItemAt(0).coerceToText(MainActivity.this);
                        return text != null ? text.toString() : "";
                    }
                }
            } catch (Throwable ignored) {
            }
            return "";
        }

        @android.webkit.JavascriptInterface
        public void vibrate(final int ms) {
            runOnUiThread(() -> {
                try {
                    android.os.Vibrator v = (android.os.Vibrator) getSystemService(VIBRATOR_SERVICE);
                    if (v != null && v.hasVibrator()) {
                        if (android.os.Build.VERSION.SDK_INT >= 26) {
                            v.vibrate(android.os.VibrationEffect.createOneShot(
                                    Math.max(1, ms), android.os.VibrationEffect.DEFAULT_AMPLITUDE));
                        } else {
                            v.vibrate(Math.max(1, ms));
                        }
                    }
                } catch (Throwable ignored) {
                }
            });
        }

        @android.webkit.JavascriptInterface
        public void exportFile(final String filename, final String content) {
            runOnUiThread(() -> {
                pendingExport = content;
                Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("application/json");
                intent.putExtra(Intent.EXTRA_TITLE, filename);
                try {
                    startActivityForResult(intent, REQ_EXPORT);
                } catch (Exception e) {
                    pendingExport = null;
                    Toast.makeText(MainActivity.this, "Не удалось открыть сохранение файла",
                            Toast.LENGTH_SHORT).show();
                }
            });
        }

        @android.webkit.JavascriptInterface
        public void importFile() {
            runOnUiThread(() -> {
                Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("*/*");
                try {
                    startActivityForResult(intent, REQ_IMPORT);
                } catch (Exception e) {
                    Toast.makeText(MainActivity.this, "Не удалось открыть выбор файла",
                            Toast.LENGTH_SHORT).show();
                }
            });
        }

        @android.webkit.JavascriptInterface
        public void openUrl(final String url) {
            runOnUiThread(() -> {
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
                } catch (Throwable ignored) {
                }
            });
        }

        @android.webkit.JavascriptInterface
        public String version() {
            return "1.0.2";
        }

        @android.webkit.JavascriptInterface
        public String appVersion() {
            try {
                return getPackageManager()
                    .getPackageInfo(getPackageName(), 0).versionName;
            } catch (Exception e) {
                return "1.0.1";
            }
        }

        @android.webkit.JavascriptInterface
        public void importTeable(final String url) {
            runOnUiThread(() -> openTeableImportView(url));
        }

        @android.webkit.JavascriptInterface
        public void fetchText(final String url, final int requestId) {
            fetchExecutor.execute(() -> {
                String result;
                try {
                    HttpURLConnection conn = (HttpURLConnection) new URL(url).openConnection();
                    conn.setConnectTimeout(FETCH_TIMEOUT);
                    conn.setReadTimeout(FETCH_TIMEOUT);
                    conn.setInstanceFollowRedirects(true);
                    conn.setRequestProperty("User-Agent",
                            "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36");
                    conn.connect();
                    int code = conn.getResponseCode();
                    if (code != 200) {
                        final String msg = "HTTP " + code + ": " + conn.getResponseMessage();
                        callJs("window.__onFetch && window.__onFetch(" + requestId + ",false," + JSONObject.quote(msg) + ")");
                        conn.disconnect();
                        return;
                    }
                    ByteArrayOutputStream buffer = new ByteArrayOutputStream();
                    byte[] buf = new byte[8192];
                    int total = 0;
                    try (InputStream in = conn.getInputStream()) {
                        int n;
                        while ((n = in.read(buf)) > 0) {
                            total += n;
                            if (total > MAX_FETCH_SIZE) {
                                callJs("window.__onFetch && window.__onFetch(" + requestId + ",false," + JSONObject.quote("Response too large (>2MB)") + ")");
                                conn.disconnect();
                                return;
                            }
                            buffer.write(buf, 0, n);
                        }
                    }
                    result = buffer.toString("UTF-8");
                    conn.disconnect();
                    final String encodedResult = JSONObject.quote(result);
                    callJs("window.__onFetch && window.__onFetch(" + requestId + ",true," + encodedResult + ")");
                } catch (Exception e) {
                    final String err = e.getClass().getSimpleName() + ": " + e.getMessage();
                    callJs("window.__onFetch && window.__onFetch(" + requestId + ",false," + JSONObject.quote(err) + ")");
                }
            });
        }

        @android.webkit.JavascriptInterface
        public int nextFetchId() {
            return fetchIdCounter.incrementAndGet();
        }

        @android.webkit.JavascriptInterface
        public void receiveTeable(final String json) {
            if (teableOverlay != null) {
                teableOverlay.removeAllViews();
                root.removeView(teableOverlay);
                teableOverlay = null;
            }
            callJs("window.__onTeableData && window.__onTeableData(" + json + ")");
        }

        @android.webkit.JavascriptInterface
        public String getUa() {
            return webView != null ? webView.getSettings().getUserAgentString() : "";
        }
    }

    private void openTeableImportView(final String url) {
        if (teableOverlay != null) return;
        teableOverlay = new FrameLayout(this);
        teableOverlay.setBackgroundColor(0xCC000000);
        teableOverlay.setClickable(true);
        teableOverlay.setFocusable(true);
        teableOverlay.setLayoutParams(new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT));

        FrameLayout inner = new FrameLayout(this);
        FrameLayout.LayoutParams innerLp = new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT);
        int margin = getResources().getDisplayMetrics().densityDpi >= 420 ? 64 : 24;
        innerLp.setMargins(margin, margin, margin, margin);
        inner.setLayoutParams(innerLp);
        inner.setBackgroundColor(0xFFFFFFFF);
        inner.setElevation(24);
        teableOverlay.addView(inner);

        WebView teableWv = new WebView(this);
        teableWv.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) {
                String hook = "javascript:(function(){if(window.__teablePoller)return;" +
                        "window.__teablePoller=setInterval(function(){" +
                        "var el=document.getElementById('__NEXT_DATA__');" +
                        "if(!el)return;" +
                        "try{var p=JSON.parse(el.textContent);" +
                        "var pp=p&&p.props&&p.props.pageProps;" +
                        "if(pp&&pp.recordsServerData&&pp.recordsServerData.records){" +
                        "clearInterval(window.__teablePoller);" +
                        "window.TeableBridge.onData(el.textContent);" +
                        "}}catch(e){}" +
                        "},500);" +
                        "setTimeout(function(){if(window.__teablePoller){clearInterval(window.__teablePoller)}},120000);" +
                        "})()";
                view.evaluateJavascript(hook, null);
            }
        });
        teableWv.getSettings().setJavaScriptEnabled(true);
        teableWv.getSettings().setDomStorageEnabled(true);
        teableWv.getSettings().setUserAgentString(webView.getSettings().getUserAgentString());
        teableWv.addJavascriptInterface(new Object() {
            @android.webkit.JavascriptInterface
            public void onData(final String json) {
                runOnUiThread(() -> {
                    if (teableOverlay != null) {
                        teableOverlay.removeAllViews();
                        root.removeView(teableOverlay);
                        teableOverlay = null;
                    }
                    callJs("window.__onTeableData && window.__onTeableData(" + json + ")");
                });
            }
        }, "TeableBridge");
        teableWv.loadUrl(url);
        inner.addView(teableWv, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT));

        // Кнопка закрытия
        android.widget.TextView closeBtn = new android.widget.TextView(this);
        closeBtn.setText("✕");
        closeBtn.setTextSize(24);
        closeBtn.setTextColor(0xFF888888);
        closeBtn.setGravity(android.view.Gravity.CENTER);
        closeBtn.setBackground(null);
        FrameLayout.LayoutParams closeLp = new FrameLayout.LayoutParams(56, 56);
        closeLp.gravity = android.view.Gravity.TOP | android.view.Gravity.END;
        closeBtn.setOnClickListener(v -> {
            if (teableOverlay != null) {
                teableOverlay.removeAllViews();
                root.removeView(teableOverlay);
                teableOverlay = null;
            }
        });
        teableOverlay.addView(closeBtn, closeLp);

        root.addView(teableOverlay);
    }
}
