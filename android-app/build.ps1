param([string]$JdkRoot,[string]$AndroidJar,[string]$BuildTools,[switch]$Unsigned)
$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
$work=Join-Path $root '.android-build'
$tools=Join-Path $work 'tools'
function Need($p,$label){if(!$p -or !(Test-Path -LiteralPath $p)){throw "$label missing. See android-app/README.md."};return $p}
function Run($file,[string[]]$argv){& $file @argv;if($LASTEXITCODE){throw "$file exited $LASTEXITCODE"}}
if(!$JdkRoot){$JdkRoot=$env:JAVA_HOME}
if(!$JdkRoot){$JdkRoot=(Get-ChildItem -LiteralPath $tools -Directory -Filter 'jdk-17*' -ErrorAction SilentlyContinue | Select-Object -First 1).FullName}
if(!$AndroidJar -and $env:ANDROID_HOME){$AndroidJar=Join-Path $env:ANDROID_HOME 'platforms\android-35\android.jar'}
if(!$AndroidJar){$AndroidJar=(Get-ChildItem -LiteralPath $tools -Recurse -File -Filter 'android.jar' -ErrorAction SilentlyContinue | Select-Object -First 1).FullName}
if(!$BuildTools -and $env:ANDROID_HOME){$BuildTools=Join-Path $env:ANDROID_HOME 'build-tools\35.0.0'}
if(!$BuildTools){$BuildTools=(Get-ChildItem -LiteralPath $tools -Recurse -File -Filter 'aapt2.exe' -ErrorAction SilentlyContinue | Select-Object -First 1).DirectoryName}
$JdkRoot=Need $JdkRoot 'JDK 17 path'; $AndroidJar=Need $AndroidJar 'Android 35 android.jar';$BuildTools=Need $BuildTools 'Android 35 build-tools'
$env:JAVA_HOME=$JdkRoot
$env:Path=(Join-Path $JdkRoot 'bin')+';'+$env:Path
$assets=Join-Path $work 'assets';$res=Join-Path $work 'res';$classes=Join-Path $work 'classes';$dex=Join-Path $work 'dex';$build=Join-Path $work 'apk'
foreach($x in @($assets,$res,$classes,$dex,$build)){New-Item -ItemType Directory -Force -Path $x | Out-Null}
Run 'node' @((Join-Path $PSScriptRoot 'prepare-assets.cjs'),$assets,$res)
$manifest=Join-Path $PSScriptRoot 'AndroidManifest.xml'
$compiled=Join-Path $build 'res.zip';$base=Join-Path $build 'base.apk';$aligned=Join-Path $build 'aligned.apk'
$aapt=Join-Path $BuildTools 'aapt2.exe';$java=Join-Path $JdkRoot 'bin\javac.exe';$jar=Join-Path $JdkRoot 'bin\jar.exe'
Run $aapt @('compile','--dir',$res,'-o',$compiled)
Run $aapt @('link','-o',$base,'-I',$AndroidJar,'--manifest',$manifest,'-A',$assets,$compiled)
$src=@(Get-ChildItem -LiteralPath (Join-Path $PSScriptRoot 'src') -Filter '*.java' -File | ForEach-Object {$_.FullName})
Run $java (@('-encoding','UTF-8','--release','8','-classpath',$AndroidJar,'-d',$classes)+$src)
$classesJar=Join-Path $build 'classes.jar'
Run $jar @('cf',$classesJar,'-C',$classes,'.')
Run (Join-Path $BuildTools 'd8.bat') @('--min-api','30','--lib',$AndroidJar,'--output',$dex,$classesJar)
Run $jar @('uf',$base,'-C',$dex,'classes.dex')
Run (Join-Path $BuildTools 'zipalign.exe') @('-f','4',$base,$aligned)
if($Unsigned){Write-Output "Unsigned APK: $aligned";exit 0}
$signDir=Join-Path $work 'signing'
New-Item -ItemType Directory -Force -Path $signDir | Out-Null
$keystore=Join-Path $signDir 'favorite-spots.p12';$secret=Join-Path $signDir 'protected.txt'
if((Test-Path $keystore) -ne (Test-Path $secret)){throw 'Signing files incomplete. Recover the existing pair before creating a new app version.'}
$make=!(Test-Path -LiteralPath $keystore)
if($make){
 $rng=[Security.Cryptography.RandomNumberGenerator]::Create();$bytes=New-Object byte[] 36
 try{$rng.GetBytes($bytes)}finally{$rng.Dispose()}
 $env:FSP_APK_PASS=[Convert]::ToBase64String($bytes)
}else{
 $secure=Get-Content -Raw -LiteralPath $secret | ConvertTo-SecureString
 $env:FSP_APK_PASS=[Net.NetworkCredential]::new('',$secure).Password
}
try{
 if($make){
  Run (Join-Path $JdkRoot 'bin\keytool.exe') @('-genkeypair','-keystore',$keystore,'-storetype','PKCS12','-storepass:env','FSP_APK_PASS','-alias','favorite-spots','-keyalg','RSA','-keysize','3072','-validity','10000','-dname','CN=Favorite Spots')
  ConvertTo-SecureString $env:FSP_APK_PASS -AsPlainText -Force | ConvertFrom-SecureString | Set-Content -LiteralPath $secret -NoNewline -Encoding ASCII
 }
 $out=Join-Path $build 'favorite-spots-android.apk'
 $sign=Join-Path $BuildTools 'apksigner.bat'
 Run $sign @('sign','--ks',$keystore,'--ks-key-alias','favorite-spots','--ks-pass','env:FSP_APK_PASS','--key-pass','env:FSP_APK_PASS','--out',$out,$aligned)
 Run $sign @('verify','--verbose','--print-certs',$out)
 Run (Join-Path $BuildTools 'zipalign.exe') @('-c','4',$out)
 Write-Output "Signed APK: $out"
 Get-FileHash -LiteralPath $out -Algorithm SHA256
}finally{Remove-Item Env:FSP_APK_PASS -ErrorAction SilentlyContinue}
