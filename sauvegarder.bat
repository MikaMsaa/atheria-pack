@echo off
rem Sauvegarde du projet Atheria :
rem  1) fichiers legers vers GitHub, branche "sauvegarde" (JAMAIS main)
rem  2) fichiers lourds (cartes et mondes, serveur) copies sur la cle USB
rem     (dossier Atheria-Sauvegarde a la racine de la cle ; ignore si cle absente)
cd /d "%~dp0"
set JOURNAL=%~dp0logs\sauvegarde.log
if not exist "%~dp0logs" mkdir "%~dp0logs"
echo ==== %date% %time% ==== >> "%JOURNAL%"
git remote get-url origin >nul 2>&1 || git remote add origin https://github.com/MikaMsaa/atheria-pack.git
for /f "delims=" %%b in ('git rev-parse --abbrev-ref HEAD') do set BR=%%b
if /i not "%BR%"=="sauvegarde" (
  echo ERREUR : branche actuelle "%BR%", attendu "sauvegarde". Rien envoye. >> "%JOURNAL%"
  echo ERREUR : branche actuelle "%BR%", attendu "sauvegarde". Rien envoye.
  exit /b 1
)
git add -A
git commit -m "Sauvegarde %date% %time%" >nul 2>&1
git push -u origin sauvegarde
if errorlevel 1 (echo GitHub : ECHEC de l'envoi. >> "%JOURNAL%") else (echo GitHub : OK >> "%JOURNAL%")

rem --- Cle USB : premier lecteur amovible trouve ---
set CLE=
rem (wmic n'existe plus sur ce Windows ; la cle qui a deja Atheria-Sauvegarde passe en premier)
for /f "delims=" %%d in ('powershell -NoProfile -Command "Get-CimInstance Win32_LogicalDisk -Filter 'DriveType=2' | Where-Object Size | Sort-Object { -not (Test-Path ($_.DeviceID + '\Atheria-Sauvegarde')) } | Select-Object -First 1 -ExpandProperty DeviceID"') do set CLE=%%d
if not defined CLE (
  echo USB : cle absente, copie des fichiers lourds sautee. >> "%JOURNAL%"
  echo Cle USB absente : copie lourde sautee.
  exit /b 0
)
set DEST=%CLE%\Atheria-Sauvegarde
rem Copie miroir de ce qui est utile : cartes, serveur, envois Minestrator.
rem 25/12 : les instances de jeu ne vont plus sur la cle (choix de Mika).
set USBKO=
for %%s in ("outils\mondes-cloud" "outils\remise-jour1-20261226\gel" "outils\remise-jour1-20261226\a-envoyer" "serveur" "outils\minestrator") do if exist "%%~s\" (
  robocopy "%%~s" "%DEST%\%%~s" /MIR /R:1 /W:2 /NP /NFL /NDL /XF *.lock >> "%JOURNAL%"
  if errorlevel 8 set USBKO=1
)
if defined USBKO (
  echo USB : ECHEC, copie incomplete sur %DEST% >> "%JOURNAL%"
  echo Cle USB : copie INCOMPLETE, voir %JOURNAL%
  exit /b 1
)
echo USB : copie terminee sur %DEST% >> "%JOURNAL%"
echo Sauvegarde terminee, cle USB %CLE%
