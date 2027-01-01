@echo off
chcp 65001 >nul
title Build LightPlayer Setup
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 ( echo [LOI] Chua cai Node.js. Tai ban LTS tai https://nodejs.org & goto :fail )
call npm install
if errorlevel 1 ( echo [LOI] npm install that bai. & goto :fail )
call npm run build:setup
if errorlevel 1 ( echo [LOI] Build that bai. & goto :fail )
echo.
echo XONG! Bo cai nam trong thu muc: %~dp0dist
if /i not "%~1"=="nopause" pause
exit /b 0
:fail
if /i not "%~1"=="nopause" pause
exit /b 1
