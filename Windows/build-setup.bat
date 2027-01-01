@echo off
chcp 65001 >nul
title Build LightPlayer Setup
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 ( echo [LOI] Chua cai Node.js. Tai ban LTS tai https://nodejs.org & pause & exit /b 1 )
call npm install
if errorlevel 1 ( echo [LOI] npm install that bai. & pause & exit /b 1 )
call npm run build:setup
if errorlevel 1 ( echo [LOI] Build that bai. & pause & exit /b 1 )
echo.
echo XONG! Bo cai nam trong thu muc: %~dp0dist
echo Cai xong se co Start Menu, go cai dat trong Settings, "Open with" va thu muc du lieu %%APPDATA%%\LightPlayer.
explorer "%~dp0dist"
pause
exit /b 0
