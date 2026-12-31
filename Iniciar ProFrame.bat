@echo off
cd /d "%~dp0"
if not exist "node_modules\electron\dist\electron.exe" (
  echo Instalando dependencias...
  call npm install
  if errorlevel 1 goto error
  if not exist "node_modules\electron\dist\electron.exe" (
    echo Instalando Electron...
    node node_modules\electron\install.js
  )
)
if not exist "input-hook\bin\InputHook.exe" (
  echo Preparando captura de teclado e mouse...
  call npm run build:hook
  if errorlevel 1 goto error
)
call npm start
if errorlevel 1 goto error
exit /b 0
:error
echo Nao foi possivel iniciar. Verifique a instalacao do Node.js e do SDK .NET 8.
pause
exit /b 1

