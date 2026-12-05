package app.favoritespots.notebook;
import java.nio.charset.StandardCharsets;
import java.util.List;
class WifiPolicy {
    static String validate(String ssid,String pass,String mode){
        if(ssid.isEmpty()||ssid.getBytes(StandardCharsets.UTF_8).length>32||ssid.chars().anyMatch(c->c<32||c==127))return "invalid";
        if("nopass".equals(mode))return pass.isEmpty()?"":"invalid";
        int min;
        if("WPA".equals(mode))min=8;else if("SAE".equals(mode))min=1;else return "unsupported";
        if(pass.length()<min||pass.length()>63||pass.chars().anyMatch(c->c<32||c>126))return "invalid";
        return "";
    }
    static String savedResult(boolean accepted,List<Integer> results){
        if(!accepted)return "cancelled";
        if(results==null||results.isEmpty())return "saved";
        // Settings.ADD_WIFI_RESULT_SUCCESS=0, ADD_WIFI_RESULT_ALREADY_EXISTS=2.
        return results.get(0)==0||results.get(0)==2?"ok":"failed";
    }
    static boolean sameSsid(String expected,String observed){
        if(observed==null||"<unknown ssid>".equals(observed))return false;
        if(expected.equals(observed))return true;
        return observed.length()>1&&observed.startsWith("\"")&&observed.endsWith("\"")&&expected.equals(observed.substring(1,observed.length()-1));
    }
}
