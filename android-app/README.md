# 단골수첩 Android 앱

Android 11 이상. 공개 웹앱은 그대로 유지되고, APK의 화면과 QR 스캐너는 APK에 포함됩니다. Android 앱과 브라우저의 저장 공간은 별개입니다. 기존 기록은 웹앱의 **백업 → 백업 파일 만들기** 후 Android 앱에서 **백업에서 복원**하세요.

## 기기에서 사용할 때
1. 장소 추가 또는 기존 와이파이 수정에서 직접 입력하거나 매장 와이파이 QR을 스캔합니다.
2. **저장하고 연결**을 누르면 로컬 수첩에 먼저 저장하고 안드로이드 확인창을 엽니다.
3. 승인하면 안드로이드가 해당 네트워크에 연결을 시도합니다. 수첩 저장과 와이파이 상태는 별개로 표시됩니다. 취소하거나 연결이 되지 않아도 수첩 기록은 유지됩니다.
4. 앱이 실제 SSID를 확인하려면 **연결 상태 확인**을 누르고, 필요할 때만 정확한 위치 권한을 허용합니다. 앱은 좌표를 읽거나 저장하지 않습니다. 권한 없이도 시스템 Wi-Fi 설정에서 확인할 수 있습니다. 연결 확인은 네트워크에 연결된 상태를 의미하며 매장 로그인이나 인터넷 이용 가능 여부까지 확인하지는 않습니다.

연결 지원: 개방형, WPA/WPA2 개인용, WPA3 개인용. WEP, 기업용 QR, 일부 특수 연결용 QR은 직접 연결을 지원하지 않습니다. 카메라·파일 복원·백업을 이용하지 않는 경우 해당 권한은 필요하지 않습니다. 장소와 비밀번호는 앱 내부에 보관되고 공개 저장소에 올라가지 않습니다.

## 빌드 (Windows)
- 필요: Node.js, JDK 17, Android 35 SDK platform과 35.0.0 Build-Tools.
- 저장소 루트에서 `powershell -NoProfile -ExecutionPolicy Bypass -File android-app/build.ps1 -JdkRoot <JDK경로> -AndroidJar <android.jar경로> -BuildTools <build-tools경로>`
- 공식 도구를 `.android-build/tools`에 풀어 둔 경우 옵션을 생략할 수 있습니다. 결과는 `.android-build/apk/favorite-spots-android.apk`에 생성됩니다.
- 서명키는 `.android-build/signing`에 생성되며 Git에서 제외됩니다. 동일 앱을 업데이트하려면 같은 키를 유지하세요. 이 폴더의 보호된 비밀번호는 Windows 사용자에게 연결됩니다.

## 검증 범위
- 웹앱 회귀: `node --test app.test.cjs backup.test.cjs wifi-qr.test.cjs`, `node browser.test.cjs`
- 단위 테스트는 와이파이 설정 응답을 연결 성공과 구분하는지 확인합니다.
- 실제 갤럭시에서는 시스템 승인, 취소, 틀린 비밀번호, 이미 연결된 네트워크, Wi-Fi 꺼짐, 위치 권한 거절을 최종 확인하세요.
