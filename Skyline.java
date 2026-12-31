package game.skyline.relay;

import android.app.Activity;
import android.speech.tts.TextToSpeech;
import android.webkit.JavascriptInterface;
import java.util.Locale;
import android.os.Bundle;
import android.net.Uri;
import android.view.View;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.InputStream;
import java.io.IOException;

/** Offline WebGL shell. Speech only. Navigation and all resources are locked to packaged assets. */
public final class Skyline extends Activity {
    private static final String ORIGIN = "https://local.skyline.invalid/";
    private WebView game;
    private TextToSpeech speech;
    private boolean ready, active;
    private String waiting;
    private void silence(){
        waiting=null;
        if(speech!=null)speech.stop();
    }
    private void play(String text){
        if(!active || text==null || text.length()>640)return;
        if(!ready){ waiting=text; return; }
        speech.speak(text,TextToSpeech.QUEUE_FLUSH,null,"caption");
    }
    public final class Narrator {
        @JavascriptInterface public void say(final String text){
            runOnUiThread(new Runnable(){public void run(){play(text);}});
        }
        @JavascriptInterface public void stop(){
            runOnUiThread(new Runnable(){public void run(){silence();}});
        }
    }

    private static String mime(String path) {
        if (path.endsWith(".html")) return "text/html";
        if (path.endsWith(".js")) return "text/javascript";
        if (path.endsWith(".css")) return "text/css";
        if (path.endsWith(".mp3")) return "audio/mpeg";
        if (path.endsWith(".jpg")) return "image/jpeg";
        if (path.endsWith(".png")) return "image/png";
        if (path.endsWith(".woff2")) return "font/woff2";
        if (path.endsWith(".woff")) return "font/woff";
        if (path.endsWith(".webmanifest")) return "application/manifest+json";
        return "application/octet-stream";
    }

    @Override public void onCreate(Bundle b) {
        super.onCreate(b);
        game = new WebView(this);
        game.setBackgroundColor(0xff101a29);
        game.getSettings().setJavaScriptEnabled(true);
        game.getSettings().setMediaPlaybackRequiresUserGesture(false);
        game.getSettings().setDomStorageEnabled(true);
        game.getSettings().setAllowContentAccess(false);
        game.getSettings().setAllowFileAccess(false);
        game.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest req) {
                return true;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView w, WebResourceRequest req) {
                Uri uri = req.getUrl();
                if (uri.toString().startsWith(ORIGIN) && uri.getPath()!=null && !uri.getPath().contains("..")) {
                    String path=uri.getPath().substring(1);
                    try {
                        InputStream stream = getAssets().open(path);
                        String type = mime(path);
                        return new WebResourceResponse(type, type.startsWith("text/") ? "utf-8" : null, stream);
                    } catch (IOException missing) { /* Report a local 404. */ }
                }
                return new WebResourceResponse("text/plain","utf-8",404,"Missing",null,null);
            }
        });
        speech = new TextToSpeech(this,new TextToSpeech.OnInitListener(){
            public void onInit(int status){
                if(status!=TextToSpeech.SUCCESS||speech==null)return;
                int language=speech.setLanguage(new Locale("en","IN"));
                if(language<0)speech.setLanguage(Locale.ENGLISH);
                ready=true;
                if(waiting!=null){play(waiting);waiting=null;}
            }
        });
        game.addJavascriptInterface(new Narrator(),"SkylineSpeech");
        setContentView(game);
        game.loadUrl(ORIGIN + "index.html");
    }

    @SuppressWarnings("deprecation")
    @Override public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) getWindow().getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION |
            View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
    }
    @Override protected void onPause() {active=false;silence();game.onPause();super.onPause();}
    @Override protected void onResume() {active=true;super.onResume();game.onResume();}
    @Override protected void onDestroy() {if(speech!=null){speech.shutdown();speech=null;}game.destroy();super.onDestroy();}
}
