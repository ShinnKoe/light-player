@echo off
chcp 65001 >nul
title Build LightPlayer (Windows + Android)
set "WIN=OK"
set "APK=OK"
echo ===== Windows =====
call "%~dp0Windows\build-setup.bat" nopause
if errorlevel 1 set "WIN=LOI"
echo ===== Android =====
call "%~dp0Android\build-apk.bat" nopause
if errorlevel 1 set "APK=LOI"
echo.
echo Windows: %WIN%   (%~dp0Windows\dist)
echo Android: %APK%   (%~dp0Android\dist)
pause
if not "%WIN%%APK%"=="OKOK" exit /b 1
exit /b 0
