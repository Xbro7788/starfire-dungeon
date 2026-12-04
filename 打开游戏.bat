@echo off
chcp 65001 >nul
title 星烬骑士
set "GAME=%~dp0index.html"
set "EDGE=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not exist "%EDGE%" set "EDGE=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
if exist "%EDGE%" (
  powershell -NoProfile -ExecutionPolicy Bypass -Command "$u = (New-Object System.Uri('%GAME%')).AbsoluteUri; Start-Process -FilePath '%EDGE%' -ArgumentList ('--app=' + $u, '--window-size=1280,720')"
) else (
  start "" "%GAME%"
)
