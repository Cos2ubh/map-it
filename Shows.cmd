@echo off
rem Opens the map-it show launcher in your browser. Keep this window open while shows play.
cd /d "%~dp0"
title map-it shows
node launcher\server.mjs
if errorlevel 1 pause
