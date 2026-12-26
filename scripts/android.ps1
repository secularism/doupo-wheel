$ErrorActionPreference='Stop'
$root = Split-Path -Parent $PSScriptRoot
Push-Location $root
try {
    $pkg = Get-Content -Raw 'package.json' | ConvertFrom-Json
    $ver = $pkg.version
    if (!(Test-Path 'dist/index.html')) {
        npm run build
        if ($LASTEXITCODE) { exit $LASTEXITCODE }
    }
    $gradle = (Get-ChildItem -Path "$HOME/.gradle/wrapper/dists/gradle-9.4.1-bin" -Recurse -Filter gradle.bat -ErrorAction SilentlyContinue | Select-Object -First 1).FullName
    if (!$gradle) { $gradle = 'gradle' }
    if (Test-Path 'D:/software/AndroidSDK') { $env:ANDROID_HOME = 'D:/software/AndroidSDK' }
    if (Test-Path 'D:/software/Android Studio/jbr') { $env:JAVA_HOME = 'D:/software/Android Studio/jbr' }
    & $gradle -p android --no-daemon assembleDebug
    if ($LASTEXITCODE) { exit $LASTEXITCODE }
    $out = "dist/doupo-wheel-$ver-debug.apk"
    Copy-Item 'android/build/outputs/apk/debug/*.apk' $out -Force
    Write-Host "Built $out"
} finally {
    Pop-Location
}
