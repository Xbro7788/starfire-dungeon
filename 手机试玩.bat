@echo off
chcp 65001 >nul
title 星烬骑士 - 手机试玩
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo 未找到 Node.js，请先安装 https://nodejs.org/ 后重试。
  pause
  exit /b 1
)
echo 正在启动本地服务器，手机与电脑连同一 Wi-Fi 后，用手机浏览器打开下面显示的"手机"地址。
echo.
node serve.js
pause
