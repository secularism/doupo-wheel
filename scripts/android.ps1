$ErrorActionPreference='Stop'
$gradle=(Get-ChildItem -Path "$HOME/.gradle/wrapper/dists/gradle-9.4.1-bin" -Recurse -Filter gradle.bat | Select-Object -First 1).FullName
if(!$gradle){$gradle='gradle'}
if(Test-Path 'D:/software/AndroidSDK'){$env:ANDROID_HOME='D:/software/AndroidSDK'}
if(Test-Path 'D:/software/Android Studio/jbr'){$env:JAVA_HOME='D:/software/Android Studio/jbr'}
& $gradle -p android --no-daemon assembleDebug
if($LASTEXITCODE){exit $LASTEXITCODE}
Copy-Item android/build/outputs/apk/debug/*.apk dist/doupo-wheel-4.0-debug.apk

