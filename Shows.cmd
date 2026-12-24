@echo off
rem Opens the vision.ai show launcher in your browser. Keep this window open while shows play.
cd /d "%~dp0"
title vision.ai shows
node launcher\server.mjs
if errorlevel 1 pause
