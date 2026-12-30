@echo off
setlocal
title Install Miku
set "MIKU=%~dp0miku\instalar.ps1"
set "SALE=1"
echo.
if not exist "%MIKU%" goto zip
powershell -NoProfile -ExecutionPolicy Bypass -File "%MIKU%" -Modelo diva -Idioma en %*
if errorlevel 1 goto mal
set "SALE=0"
if not "%~1"=="" goto fin
echo.
echo   Done. In Claude, type /reload-plugins
goto fin
:mal
echo.
echo   Miku was not installed: read the message above.
goto fin
:zip
echo   Extract the .zip first: right click, Extract All.
echo   Then double-click this same file in the extracted folder.
:fin
echo.
pause
exit /b %SALE%
