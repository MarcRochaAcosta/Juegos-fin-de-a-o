@echo off
chcp 65001 >nul
title Juegos de Fin de Año - Servidor
cd /d "%~dp0"
if not exist node_modules call npm install
if not exist server\private\admin.json call npm run admin
call npm start
pause
