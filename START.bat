@echo off
title Edge Proctoring - Dev Server
cd /d "%~dp0"

echo.
echo ============================================
echo   Edge Proctoring POC - Starting...
echo ============================================
echo.

where node >nul 2>&1
if errorlevel 1 (
    echo ERROR: Node.js is not installed.
    echo.
    echo Download and install from: https://nodejs.org
    echo Choose the LTS version, then restart this file.
    echo.
    pause
    exit /b 1
)

if not exist "node_modules\" (
    echo Installing dependencies... first time only, please wait...
    echo.
    call npm install
    if errorlevel 1 (
        echo.
        echo ERROR: npm install failed.
        pause
        exit /b 1
    )
    echo.
)

echo Starting the app...
echo.
echo IMPORTANT: Do NOT paste the URL in this black window.
echo The browser will open automatically (or copy the link into Chrome/Edge).
echo.
echo Keep this window OPEN while using the app.
echo Press Ctrl+C to stop the server.
echo.
echo ============================================
echo.

call npm run dev -- --open

pause
