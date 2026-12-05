package app.favoritespots.notebook;
import java.util.Arrays;
public class WifiPolicyTest {
 public static void main(String[] args){
  check(WifiPolicy.validate("Guest", "12345678","WPA").isEmpty());
  check(WifiPolicy.validate("Guest","short","WPA").equals("invalid"));
  check(WifiPolicy.validate("Cafe","12345678","WEP").equals("unsupported"));
  check(WifiPolicy.validate("Cafe","","nopass").isEmpty());
  check(WifiPolicy.validate("가나다라마바사아자차카","12345678","WPA").equals("invalid"));
  check(WifiPolicy.sameSsid("한글 Guest","\"한글 Guest\""));
  check(!WifiPolicy.sameSsid("Guest","\"Other\""));
  check(!WifiPolicy.sameSsid("Guest","<unknown ssid>"));
  check(WifiPolicy.savedResult(false,null).equals("cancelled"));
  check(WifiPolicy.savedResult(true,null).equals("saved"));
  check(WifiPolicy.savedResult(true,Arrays.asList(0)).equals("ok"));
  check(WifiPolicy.savedResult(true,Arrays.asList(1)).equals("failed"));
  check(WifiPolicy.savedResult(true,Arrays.asList(2)).equals("ok"));
  System.out.println("Native Wi-Fi policy: 13 checks passed");
 }
 static void check(boolean value){if(!value)throw new AssertionError();}
}