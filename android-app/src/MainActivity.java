package app.favoritespots.notebook;

import android.Manifest;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.ClipData;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.net.wifi.SupplicantState;
import android.net.wifi.WifiInfo;
import android.net.wifi.WifiManager;
import android.net.wifi.WifiNetworkSuggestion;
import android.location.LocationManager;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.provider.Settings;
import android.util.Base64;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebMessage;
import android.webkit.WebMessagePort;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import org.json.JSONObject;
import java.io.ByteArrayInputStream;
import java.io.OutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.Map;

public final class MainActivity extends Activity {
    private static final String HOST="appassets.androidplatform.net";
    private static final Uri ORIGIN=Uri.parse("https://"+HOST);
    private static final String HOME=ORIGIN+"/assets/index.html";
    private static final int ADD_WIFI=10, CAMERA=11, LOCATION=12, PICK=13, WRITE=14;
    private final Handler ui=new Handler(Looper.getMainLooper());
    private WebView web;
    private WebMessagePort port;
    private PermissionRequest pendingCamera;
    private ValueCallback<Uri[]> chooser;
    private byte[] pendingFile;
    private String activeId="", target="", verifyId="", verifySsid="";
    private boolean waitingForSettings;
    private int checkSequence;
    private static boolean local(Uri u){
        return "https".equals(u.getScheme())&&HOST.equals(u.getHost())&&u.getPort()==-1&&u.getUserInfo()==null;
    }

    @Override public void onCreate(Bundle b){
        super.onCreate(b);
        if(b!=null){
            activeId=b.getString("activeId","");
            target=b.getString("target","");
            waitingForSettings=b.getBoolean("waiting");
            verifyId=b.getString("verifyId","");
            verifySsid=b.getString("verifySsid","");
        }
        FrameLayout root=new FrameLayout(this);
        root.setBackgroundColor(0xfff5f7ef);
        web=new WebView(this);
        root.addView(web,new FrameLayout.LayoutParams(-1,-1));
        setContentView(root);
        root.setOnApplyWindowInsetsListener((view,insets)->{
            android.graphics.Insets bars=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
            view.setPadding(bars.left,bars.top,bars.right,bars.bottom);
            return insets;
        });
        root.requestApplyInsets();
        WebSettings w=web.getSettings();
        w.setJavaScriptEnabled(true);
        w.setDomStorageEnabled(true);
        w.setAllowFileAccess(false);
        w.setAllowContentAccess(false);
        w.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        w.setJavaScriptCanOpenWindowsAutomatically(false);
        w.setSupportMultipleWindows(false);
        w.setMediaPlaybackRequiresUserGesture(false);
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest req){
                if(!req.isForMainFrame())return true;
                Uri u=req.getUrl();
                if(local(u)&&"/assets/index.html".equals(u.getPath()))return false;
                String scheme=u.getScheme(), host=u.getHost();
                if(("https".equals(scheme)&&("map.kakao.com".equals(host)))||"sms".equals(scheme)||"smsto".equals(scheme)){
                    try{startActivity(new Intent("https".equals(scheme)?Intent.ACTION_VIEW:Intent.ACTION_SENDTO,u));}
                    catch(ActivityNotFoundException ignored){}
                }
                return true;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest req){
                Uri u=req.getUrl();
                if(local(u)&&"GET".equals(req.getMethod())){
                    String p=u.getPath();
                    if(p!=null&&p.matches("/assets/(?:index\\.html|app\\.js|style\\.css|wifi-qr\\.js|backup\\.js|place-share\\.js|native-wifi\\.js|icon\\.svg|icon-192\\.png|icon-512\\.png|icon-maskable\\.png|manifest\\.webmanifest|vendor/(?:jsQR|qrcode\\.min)\\.js)")){
                        String name=p.substring("/assets/".length());
                        String mime=name.endsWith(".js")?"text/javascript":name.endsWith(".css")?"text/css":name.endsWith(".png")?"image/png":name.endsWith(".svg")?"image/svg+xml":name.endsWith(".webmanifest")?"application/manifest+json":"text/html";
                        Map<String,String> h=new HashMap<>();
                        h.put("Cache-Control","no-store"); h.put("X-Content-Type-Options","nosniff");
                        h.put("Content-Security-Policy","default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src blob: data:; object-src 'none'; frame-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; worker-src 'none'");
                        try{return new WebResourceResponse(mime,"UTF-8",200,"OK",h,getAssets().open(name));}
                        catch(java.io.IOException ignored){}
                    }
                }
                return new WebResourceResponse("text/plain","UTF-8",403,"Forbidden",new HashMap<>(),new ByteArrayInputStream(new byte[0]));
            }
            @Override public void onPageFinished(WebView w,String url){if(HOME.equals(url))bindPort();}
        });
        web.setWebChromeClient(new WebChromeClient(){
            @Override public void onPermissionRequest(PermissionRequest r){
                if(!local(r.getOrigin())||!java.util.Arrays.asList(r.getResources()).contains(PermissionRequest.RESOURCE_VIDEO_CAPTURE)){r.deny();return;}
                if(checkSelfPermission(Manifest.permission.CAMERA)==PackageManager.PERMISSION_GRANTED){r.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});return;}
                if(pendingCamera!=null){r.deny();return;}
                pendingCamera=r;requestPermissions(new String[]{Manifest.permission.CAMERA},CAMERA);
            }
            @Override public void onPermissionRequestCanceled(PermissionRequest r){if(pendingCamera==r)pendingCamera=null;}
            @Override public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> cb,FileChooserParams opts){
                if(chooser!=null)chooser.onReceiveValue(null);
                chooser=cb;
                try{startActivityForResult(opts.createIntent().addCategory(Intent.CATEGORY_OPENABLE),PICK);}
                catch(ActivityNotFoundException e){chooser=null;cb.onReceiveValue(null);}
                return true;
            }
        });
        web.loadUrl(HOME);
    }
    private void bindPort(){
        if(port!=null)return;
        WebMessagePort[] channel=web.createWebMessageChannel();
        port=channel[0];
        port.setWebMessageCallback(new WebMessagePort.WebMessageCallback(){
            @Override public void onMessage(WebMessagePort sender,WebMessage m){handleMessage(m.getData());}
        },ui);
        web.postWebMessage(new WebMessage("favorite-spots-android:v1",new WebMessagePort[]{channel[1]}),ORIGIN);
    }
    private void send(String type,String id,String code){
        if(port==null)return;
        try{
            JSONObject o=new JSONObject();o.put("type",type);o.put("id",id);o.put("code",code);
            port.postMessage(new WebMessage(o.toString()));
        }catch(Exception ignored){}
    }
    private void result(String id,String code){send("wifi",id,code);}
    private void handleMessage(String data){
        if(data==null||data.length()>11300000||!HOME.equals(web.getUrl()))return;
        try{
            JSONObject o=new JSONObject(data);
            String id=o.optString("id","");
            switch(o.optString("type")){
                case "connect": if(id.matches("[0-9]{1,12}"))connect(id,o.getJSONObject("wifi")); break;
                case "verify": if(id.equals(activeId)&&!target.isEmpty()&&target.equals(o.optString("ssid")))askVerify(id,target); break;
                case "settings": try{startActivity(new Intent(Settings.ACTION_WIFI_SETTINGS));}catch(ActivityNotFoundException ignored){} break;
                case "placeLink": sharePlaceLink(o.optString("url")); break;
                case "placesFile": sharePlaceFile(o.optString("data")); break;
                case "file": createFile(o.optString("name"),o.optString("data")); break;
            }
        }catch(Exception ignored){}
    }
    private void connect(String id,JSONObject w){
        if(waitingForSettings){result(id,"unavailable");return;}
        ++checkSequence;
        String ssid=w.optString("ssid"),pass=w.optString("pass"),mode=w.optString("mode");
        String valid=WifiPolicy.validate(ssid,pass,mode);
        if(!valid.isEmpty()){result(id,valid);return;}
        try{
            WifiNetworkSuggestion.Builder b=new WifiNetworkSuggestion.Builder().setSsid(ssid).setIsHiddenSsid(w.optBoolean("hidden",false));
            if("WPA".equals(mode))b.setWpa2Passphrase(pass);
            if("SAE".equals(mode))b.setWpa3Passphrase(pass);
            ArrayList<WifiNetworkSuggestion> list=new ArrayList<>();list.add(b.build());
            Intent i=new Intent(Settings.ACTION_WIFI_ADD_NETWORKS).putParcelableArrayListExtra(Settings.EXTRA_WIFI_NETWORK_LIST,list);
            activeId=id;target=ssid;waitingForSettings=true;
            startActivityForResult(i,ADD_WIFI);
        }catch(IllegalArgumentException e){waitingForSettings=false;result(id,"invalid");}
        catch(ActivityNotFoundException|SecurityException e){waitingForSettings=false;result(id,"unavailable");}
    }
    private void askVerify(String id,String ssid){
        if(checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)==PackageManager.PERMISSION_GRANTED){verify(id,ssid);return;}
        new AlertDialog.Builder(this).setTitle("와이파이 연결 상태 확인")
            .setMessage("안드로이드는 현재 와이파이 이름을 읽을 때 정확한 위치 권한을 요구합니다. 단골수첩은 위치를 조회하거나 저장하지 않고, 이 와이파이 이름이 맞는지만 확인합니다. 권한을 주지 않아도 수첩 기록은 그대로 남아요.")
            .setNegativeButton("나중에",(d,v)->result(id,"saved"))
            .setOnCancelListener(d->result(id,"saved"))
            .setPositiveButton("권한 요청",(d,v)->{verifyId=id;verifySsid=ssid;requestPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION,Manifest.permission.ACCESS_COARSE_LOCATION},LOCATION);}).show();
    }
    private void verify(String id,String ssid){
        LocationManager lm=getSystemService(LocationManager.class);
        if(checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)!=PackageManager.PERMISSION_GRANTED){result(id,"saved");return;}
        if(lm==null||!lm.isLocationEnabled()){result(id,"locationOff");return;}
        WifiManager wifi=getApplicationContext().getSystemService(WifiManager.class);
        if(wifi==null||!wifi.isWifiEnabled()){result(id,"failed");return;}
        result(id,"checking");
        long end=SystemClock.elapsedRealtime()+20000L;int seq=++checkSequence;
        ui.post(new Runnable(){
            @Override public void run(){
                if(seq!=checkSequence||isFinishing()||isDestroyed())return;
                try{
                    WifiInfo info=wifi.getConnectionInfo();
                    if(info!=null&&info.getSupplicantState()==SupplicantState.COMPLETED&&WifiPolicy.sameSsid(ssid,info.getSSID())){result(id,"connected");return;}
                }catch(SecurityException ex){result(id,"denied");return;}
                if(SystemClock.elapsedRealtime()>=end){result(id,"failed");return;}
                ui.postDelayed(this,700);
            }
        });
    }
    @Override public void onRequestPermissionsResult(int req,String[] names,int[] grants){
        super.onRequestPermissionsResult(req,names,grants);
        if(req==CAMERA&&pendingCamera!=null){
            PermissionRequest r=pendingCamera;pendingCamera=null;
            if(checkSelfPermission(Manifest.permission.CAMERA)==PackageManager.PERMISSION_GRANTED)r.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});
            else r.deny();
        }
        if(req==LOCATION&&!verifyId.isEmpty()){
            String id=verifyId,ssid=verifySsid;verifyId="";verifySsid="";
            if(checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)==PackageManager.PERMISSION_GRANTED)verify(id,ssid);
            else result(id,"denied");
        }
    }
    @Override protected void onActivityResult(int req,int status,Intent data){
        super.onActivityResult(req,status,data);
        if(req==ADD_WIFI){
            waitingForSettings=false;
            String outcome=WifiPolicy.savedResult(status==RESULT_OK,data==null?null:data.getIntegerArrayListExtra(Settings.EXTRA_WIFI_NETWORK_RESULT_LIST));
            if("ok".equals(outcome))verify(activeId,target);
            else result(activeId,outcome);
        }else if(req==PICK&&chooser!=null){
            ValueCallback<Uri[]> cb=chooser;chooser=null;
            cb.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(status,data));
        }else if(req==WRITE){
            byte[] saved=pendingFile;pendingFile=null;
            if(status!=RESULT_OK||data==null||data.getData()==null){send("file","","fileCancelled");return;}
            if(saved==null){send("file","","fileError");return;}
            Uri where=data.getData();
            new Thread(()->{
                boolean done=false;
                try(OutputStream out=getContentResolver().openOutputStream(where,"w")){
                    if(out!=null){out.write(saved);out.flush();done=true;}
                }catch(Exception ignored){}
                boolean success=done;
                ui.post(()->send("file","",success?"fileSaved":"fileError"));
            },"favorite-file").start();
        }
    }
    private void sharePlaceLink(String link){
        if(!link.matches("https://mega808-del\\.github\\.io/favorite-spots/#place(?:-secure)?=[A-Za-z0-9_-]{1,10000}"))return;
        try{startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT,link),"매장 링크 보내기"));}
        catch(ActivityNotFoundException e){send("file","","fileError");}
    }
    private void sharePlaceFile(String payload){
        if(payload.isEmpty()||payload.length()>11200000){send("file","","fileError");return;}
        new Thread(()->{
            File file=null;
            try{
                byte[] bytes=Base64.decode(payload,Base64.DEFAULT);
                if(bytes.length>8388608)throw new IllegalArgumentException();
                File directory=new File(getCacheDir(),"place-share");
                if(!directory.isDirectory()&&!directory.mkdirs())throw new java.io.IOException();
                File[] old=directory.listFiles();
                if(old!=null)for(File f:old)if(f.getName().matches("[0-9a-f-]{36}\\.fspshare")&&System.currentTimeMillis()-f.lastModified()>86400000L)f.delete();
                String token=java.util.UUID.randomUUID().toString();
                file=new File(directory,token+".fspshare");
                try(FileOutputStream out=new FileOutputStream(file)){out.write(bytes);}
                Uri uri=Uri.parse("content://"+getPackageName()+".place-share/"+token+"/"+PlaceShareProvider.NAME);
                ui.post(()->{
                    if(isFinishing()||isDestroyed())return;
                    try{
                        Intent send=new Intent(Intent.ACTION_SEND).setType("application/octet-stream").putExtra(Intent.EXTRA_STREAM,uri);
                        send.setClipData(ClipData.newUri(getContentResolver(),PlaceShareProvider.NAME,uri));
                        send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                        startActivity(Intent.createChooser(send,"전체 매장 파일 보내기"));
                    }catch(ActivityNotFoundException ex){send("file","","fileError");}
                });
            }catch(Exception ex){if(file!=null)file.delete();ui.post(()->send("file","","fileError"));}
        },"favorite-place-share").start();
    }

    private void createFile(String name,String payload){
        boolean backup=name.matches("favorite-spots-[0-9]{4}-[0-9]{2}-[0-9]{2}\\.fspbackup");
        boolean share=PlaceShareProvider.NAME.equals(name);if(pendingFile!=null||(!backup&&!share&&!"wifi-qr.png".equals(name))||payload.length()>11200000){send("file","","fileError");return;}
        try{
            pendingFile=Base64.decode(payload,Base64.DEFAULT);
            if(pendingFile.length>8388608)throw new IllegalArgumentException();
            Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT).setType(backup||share?"application/octet-stream":"image/png").addCategory(Intent.CATEGORY_OPENABLE).putExtra(Intent.EXTRA_TITLE,name);
            startActivityForResult(i,WRITE);
        }catch(Exception e){pendingFile=null;send("file","","fileError");}
    }
    @Override protected void onSaveInstanceState(Bundle b){
        super.onSaveInstanceState(b);
        b.putString("activeId",activeId);b.putString("target",target);b.putBoolean("waiting",waitingForSettings);
        b.putString("verifyId",verifyId);b.putString("verifySsid",verifySsid);
    }
    @Override protected void onDestroy(){
        ++checkSequence;ui.removeCallbacksAndMessages(null);
        if(port!=null)try{port.close();}catch(Exception ignored){}
        if(web!=null)web.destroy();
        super.onDestroy();
    }
}
