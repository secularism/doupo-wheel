package game.wheel;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Base64;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.*;
import android.widget.FrameLayout;
import android.widget.Toast;
import java.io.*;

public final class MainActivity extends Activity {
    private static final String PAGE = "https://appassets.androidplatform.net/index.html";
    private static final int READ = 1, WRITE = 2;
    private static final int BG_COLOR = Color.rgb(12, 16, 26);
    private FrameLayout root;
    private WebView game;
    private ValueCallback<Uri[]> picker;
    private byte[] pending;
    private long lastBackAt;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        root = new FrameLayout(this);
        root.setBackgroundColor(BG_COLOR);
        root.setOnApplyWindowInsetsListener((v, insets) -> {
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                    Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                    v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                } else {
                    v.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(),
                                 insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
                }
            } catch (Throwable ignored) {}
            return insets;
        });

        game = new WebView(this);
        game.setBackgroundColor(BG_COLOR);
        game.setOnLongClickListener(v -> true);
        game.setLongClickable(false);
        game.setHapticFeedbackEnabled(false);
        WebSettings settings = game.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setTextZoom(100);
        game.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest req){return true;}
            @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest req){
                if(PAGE.equals(req.getUrl().toString())){
                    try {return new WebResourceResponse("text/html","UTF-8",getAssets().open("index.html"));}
                    catch(IOException e){runOnUiThread(()->notice("无法打开游戏资源"));}
                }
                return new WebResourceResponse("text/plain","UTF-8",null);
            }
        });
        game.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> cb,FileChooserParams params){
                if(picker!=null)picker.onReceiveValue(null);
                picker=cb;
                startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"),READ);
                return true;
            }
        });
        game.addJavascriptInterface(new Exporter(),"WheelFiles");
        root.addView(game, new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT,
            FrameLayout.LayoutParams.MATCH_PARENT
        ));
        setContentView(root);
        root.post(() -> {
            try {
                Window win = getWindow();
                if (win != null) {
                    if (Build.VERSION.SDK_INT < 35) {
                        win.setStatusBarColor(BG_COLOR);
                        win.setNavigationBarColor(BG_COLOR);
                    }
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                        WindowInsetsController ctrl = win.getInsetsController();
                        if (ctrl != null) {
                            ctrl.setSystemBarsAppearance(0, WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS);
                        }
                    }
                }
                root.requestApplyInsets();
            } catch (Throwable ignored) {}
        });
        game.loadUrl(PAGE);
    }

    @Override public void onBackPressed() {
        long now = System.currentTimeMillis();
        if (now - lastBackAt < 1800) {
            super.onBackPressed();
        } else {
            lastBackAt = now;
            notice("再按一次退出万世轮回");
        }
    }

    public final class Exporter {
        @JavascriptInterface public void save(String type,String encoded){
            if(encoded==null||encoded.length()>8000000){runOnUiThread(()->notice("文件过大"));return;}
            final byte[] bytes;
            try {bytes=Base64.decode(encoded,Base64.DEFAULT);}
            catch(IllegalArgumentException e){runOnUiThread(()->notice("文件编码无效"));return;}
            runOnUiThread(()->{
                if(isFinishing()||isDestroyed()||pending!=null)return;
                String mime="png".equals(type)?"image/png":"json".equals(type)?"application/json":"text/plain";
                String name="png".equals(type)?"此生终章.png":"json".equals(type)?"万世轮回.json":"人生纪事.txt";
                pending=bytes;
                startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(mime).putExtra(Intent.EXTRA_TITLE,name),WRITE);
            });
        }
    }
    @Override protected void onActivityResult(int request,int result,Intent data){
        super.onActivityResult(request,result,data);
        Uri uri=result==RESULT_OK&&data!=null?data.getData():null;
        if(uri!=null&&!"content".equals(uri.getScheme()))uri=null;
        if(request==READ&&picker!=null){picker.onReceiveValue(uri==null?null:new Uri[]{uri});picker=null;}
        if(request==WRITE){
            final byte[] bytes=pending;pending=null;
            if(uri==null)return;
            if(bytes==null){notice("请重新导出");return;}
            final Uri destination=uri;
            new Thread(()->{
                try(OutputStream out=getContentResolver().openOutputStream(destination,"wt")){
                    if(out==null)throw new IOException();out.write(bytes);
                }catch(IOException|SecurityException e){runOnUiThread(()->notice("保存失败，请重试"));return;}
                runOnUiThread(()->notice("已保存"));
            }).start();
        }
    }
    private void notice(String s){Toast.makeText(this,s,Toast.LENGTH_SHORT).show();}
    @Override protected void onPause(){game.onPause();super.onPause();}
    @Override protected void onResume(){super.onResume(); game.onResume();}
    @Override protected void onDestroy(){if(picker!=null)picker.onReceiveValue(null);game.destroy();super.onDestroy();}
}
