@echo off
chcp 65001 >nul
title 在线会议室预定系统
cd /d "%~dp0"
echo.
echo   ========================================
echo     在线会议室预定系统
echo   ========================================
echo.
echo   用户端:     http://localhost:3456
echo   管理后台:   http://localhost:3456/admin.html
echo   演示账号:   13800000001 / Demo@123456（详见 README）
echo.
echo   按 Ctrl+C 停止服务
echo.
node server.js
pause
