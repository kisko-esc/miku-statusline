@echo off
setlocal
title Instalar Miku
set "MIKU=%~dp0miku\instalar.ps1"
set "SALE=1"
echo.
if not exist "%MIKU%" goto zip
powershell -NoProfile -ExecutionPolicy Bypass -File "%MIKU%" -Modelo diva -Idioma es %*
if errorlevel 1 goto mal
set "SALE=0"
if not "%~1"=="" goto fin
echo.
echo   Hecho. En Claude, escribe /reload-plugins
goto fin
:mal
echo.
echo   Miku no se ha instalado: lee el mensaje de arriba.
goto fin
:zip
echo   Primero hay que extraer el .zip: clic derecho, Extraer todo.
echo   Luego, doble clic en este mismo archivo desde la carpeta que sale.
:fin
echo.
pause
exit /b %SALE%
