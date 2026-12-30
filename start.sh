#!/usr/bin/env bash
# 在线会议室预定系统 · Linux / macOS 启动脚本
cd "$(dirname "$0")"
export PORT="${PORT:-3456}"
echo "======================================"
echo "  在线会议室预定系统 正在启动"
echo "  用户端:   http://localhost:${PORT}/"
echo "  管理后台: http://localhost:${PORT}/admin.html"
echo "  演示账号: 13800000001 / Demo@123456（详见 README）"
echo "======================================"
node server.js
