package game.wheel;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.util.Base64;
import android.view.WindowInsets;
import android.webkit.*;
import android.widget.Toast;
import java.io.*;

public final class MainActivity extends Activity {
    private static final String PAGE = "https://appassets.androidplatform.net/index.html";
    private static final int READ = 1, WRITE = 2;
    private WebView game;
    private ValueCallback<Uri[]> picker;
    private byte[] pending;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        game = new WebView(this);
        game.setBackgroundColor(Color.rgb(14,19,29));
        game.setOnApplyWindowInsetsListener((v,insets)->{
            v.setPadding(insets.getSystemWindowInsetLeft(),insets.getSystemWindowInsetTop(),
                         insets.getSystemWindowInsetRight(),insets.getSystemWindowInsetBottom());
            return insets;
        });
        WebSettings settings = game.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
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
        setContentView(game);
        game.loadUrl(PAGE);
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
