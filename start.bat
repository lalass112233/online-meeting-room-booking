@echo off
chcp 65001 >nul
title Online Meeting Room Booking
cd /d "%~dp0"
echo.
echo   ========================================
echo     Online Meeting Room Booking System
echo   ========================================
echo.
echo   User site:   http://localhost:3456
echo   Admin panel: http://localhost:3456/admin.html
echo   Demo login:  13800000001 / Demo@123456 (see README)
echo.
echo   Press Ctrl+C to stop the server
echo.
node server.js
pause
