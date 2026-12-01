@echo off
rem Obre OK Legends al navegador amb un doble clic. El servidor es recarrega sol quan canvies codi:
rem no cal compilar res. Tanca aquesta finestra (o prem Ctrl+C) per aturar-lo.
cd /d "%~dp0"
if not exist node_modules (
  echo Instal·lant dependencies per primera vegada...
  call npm ci
)
call npm run jugar
pause
