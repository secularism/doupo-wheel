$ErrorActionPreference='Stop'
$root = Split-Path -Parent $PSScriptRoot
Push-Location $root
try {
    $isText = $args -contains '-text'
    if ($isText) {
        if (!(Test-Path 'dist/index.html')) {
            npm run build
            if ($LASTEXITCODE) { exit $LASTEXITCODE }
        }
        $pkg = Get-Content -Raw 'package.json' | ConvertFrom-Json
        $out = "dist/doupo-wheel-$($pkg.version)-debug.apk"
        $gradleArgs = @('-p', 'android', '-Pmode=text', '--no-daemon', 'assembleDebug')
    } else {
        npm run build:rpg
        if ($LASTEXITCODE) { exit $LASTEXITCODE }
        $out = 'dist/doupo-rpg-5.0.0-alpha.1-debug.apk'
        $gradleArgs = @('-p', 'android', '--no-daemon', 'assembleDebug')
    }
    $gradle = (Get-ChildItem -Path "$HOME/.gradle/wrapper/dists/gradle-9.4.1-bin" -Recurse -Filter gradle.bat -ErrorAction SilentlyContinue | Select-Object -First 1).FullName
    if (!$gradle) { $gradle = 'gradle' }
    if (Test-Path 'D:/software/AndroidSDK') { $env:ANDROID_HOME = 'D:/software/AndroidSDK' }
    if (Test-Path 'D:/software/Android Studio/jbr') { $env:JAVA_HOME = 'D:/software/Android Studio/jbr' }
    & $gradle @gradleArgs
    if ($LASTEXITCODE) { exit $LASTEXITCODE }
    Copy-Item 'android/build/outputs/apk/debug/*.apk' $out -Force
    Write-Host "Built $out"
} finally {
    Pop-Location
}
