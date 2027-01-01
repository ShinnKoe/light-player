@echo off
setlocal
set "ARG=%~1"
cd /d "%~dp0"
if not defined ANDROID_HOME if exist "C:\Android" set "ANDROID_HOME=C:\Android"
if not defined ANDROID_HOME if exist "%LOCALAPPDATA%\Android\Sdk" set "ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk"
if not defined ANDROID_HOME goto :nosdk
set "GRADLE=gradle"
where gradle >nul 2>nul
if errorlevel 1 set "GRADLE=C:\Gradle\gradle-8.9\bin\gradle.bat"
if not "%GRADLE%"=="gradle" if not exist "%GRADLE%" goto :nogradle

call "%GRADLE%" assembleRelease
if errorlevel 1 goto :fail

for /f "usebackq delims=" %%v in (`powershell -NoProfile -Command "(Get-Content -Raw '..\Windows\package.json' | ConvertFrom-Json).version"`) do set "VER=%%v"
if not exist dist mkdir dist
copy /y "app\build\outputs\apk\release\app-release.apk" "dist\LightPlayer-%VER%.apk" >nul
if errorlevel 1 goto :fail
echo.
echo Xong: %~dp0dist\LightPlayer-%VER%.apk
if /i not "%ARG%"=="nopause" pause
exit /b 0

:nosdk
echo Khong tim thay Android SDK. Dat bien ANDROID_HOME roi chay lai.
if /i not "%ARG%"=="nopause" pause
exit /b 1
:nogradle
echo Khong tim thay Gradle 8.9 (PATH hoac C:\Gradle\gradle-8.9).
if /i not "%ARG%"=="nopause" pause
exit /b 1
:fail
echo Build loi, xem thong bao phia tren.
if /i not "%ARG%"=="nopause" pause
exit /b 1
