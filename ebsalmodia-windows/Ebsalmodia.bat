@echo off
title الإبصلمودية الكيهكية
set "APP_HTML=%~dp0www\index.html"
if not exist "%APP_HTML%" set "APP_HTML=%~dp0..\www\index.html"

where msedge >nul 2>nul
if %errorlevel%==0 (
  start "" msedge --app="file:///%APP_HTML:\=/%" --start-fullscreen
  exit /b
)

where chrome >nul 2>nul
if %errorlevel%==0 (
  start "" chrome --app="file:///%APP_HTML:\=/%" --start-fullscreen
  exit /b
)

start "" "%APP_HTML%"
