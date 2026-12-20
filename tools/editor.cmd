@echo off
setlocal
set "ELECTRON_RUN_AS_NODE=1"
"%~dp0..\..\..\Agentic Editor Pro.exe" "%~dp0editor.mjs" %*
exit /b %errorlevel%
