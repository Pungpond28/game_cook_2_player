@echo off
chcp 65001 >nul
title Cook Duo Studio
cd /d "%~dp0"
where node >nul 2>nul || (echo Please install Node.js from https://nodejs.org first & pause & exit /b 1)
node tools\studio\server.mjs --open
if errorlevel 1 pause
