@echo off
setlocal
set "ARG=%~1"
cd /d "%~dp0"
if not defined ANDROID_HOME if exist "C:\Android" set "ANDROID_HOME=C:\Android"
if not defined ANDROID_HOME if exist "%LOCALAPPDATA%\Android\Sdk" set "ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk"
if not defined ANDROID_HOME goto :nosdk
rem Gradle 8.9 khong chay duoc voi Java qua moi (vd 25): dung rieng JDK 17 cho lan build nay
set "CACHE=%LOCALAPPDATA%\LightPlayer-build"
call :findjdk
if defined JDK goto :havejdk
echo Dang tai JDK 17 (chi lan dau)...
if not exist "%CACHE%" mkdir "%CACHE%"
curl -fL -o "%CACHE%\jdk17.zip" https://api.adoptium.net/v3/binary/latest/17/ga/windows/x64/jdk/hotspot/normal/eclipse
if errorlevel 1 goto :nojdk
tar -xf "%CACHE%\jdk17.zip" -C "%CACHE%"
if errorlevel 1 goto :nojdk
del "%CACHE%\jdk17.zip"
call :findjdk
if not defined JDK goto :nojdk
:havejdk
set "JAVA_HOME=%JDK%"
echo Dung Java: %JAVA_HOME%

rem Luon dung dung Gradle 8.9, khong dung "gradle" trong PATH (co the sai phien ban)
set "GRADLE=C:\Gradle\gradle-8.9\bin\gradle.bat"
if exist "%GRADLE%" goto :build
set "CACHE=%LOCALAPPDATA%\LightPlayer-build"
set "GRADLE=%CACHE%\gradle-8.9\bin\gradle.bat"
if exist "%GRADLE%" goto :build
echo Dang tai Gradle 8.9 (chi lan dau)...
if not exist "%CACHE%" mkdir "%CACHE%"
curl -fL -o "%CACHE%\gradle.zip" https://services.gradle.org/distributions/gradle-8.9-bin.zip
if errorlevel 1 goto :nogradle
tar -xf "%CACHE%\gradle.zip" -C "%CACHE%"
if errorlevel 1 goto :nogradle
del "%CACHE%\gradle.zip"

:build
call "%GRADLE%" assembleRelease
if errorlevel 1 goto :fail

set /p VER=<version.txt
if not exist dist mkdir dist
copy /y "app\build\outputs\apk\release\app-release.apk" "dist\LightPlayer-%VER%.apk" >nul
if errorlevel 1 goto :fail
echo.
echo Xong: %~dp0dist\LightPlayer-%VER%.apk
if /i not "%ARG%"=="nopause" pause
exit /b 0

:findjdk
set "JDK="
for /d %%d in ("%ProgramFiles%\Eclipse Adoptium\jdk-17*" "%ProgramFiles%\Java\jdk-17*" "%CACHE%\jdk-17*") do if exist "%%~d\bin\java.exe" set "JDK=%%~d"
exit /b 0

:nojdk
echo Khong tai duoc JDK 17. Cai tu https://adoptium.net roi chay lai.
if /i not "%ARG%"=="nopause" pause
exit /b 1
:nosdk
echo Khong tim thay Android SDK. Dat bien ANDROID_HOME roi chay lai.
if /i not "%ARG%"=="nopause" pause
exit /b 1
:nogradle
echo Khong tai duoc Gradle 8.9. Kiem tra mang roi chay lai.
if /i not "%ARG%"=="nopause" pause
exit /b 1
:fail
echo Build loi, xem thong bao phia tren.
if /i not "%ARG%"=="nopause" pause
exit /b 1
