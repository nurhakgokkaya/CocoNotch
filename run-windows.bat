@echo off
title CocoNotch - Windows Notch Bar
cd /d "%~dp0"
if not exist node_modules (
  echo [CocoNotch] Ilk kurulum: paketler yukleniyor...
  call npm install
)
echo [CocoNotch] Uretim paketi derleniyor...
call npm run build
echo [CocoNotch] Baslatiliyor...
call npm run electron
