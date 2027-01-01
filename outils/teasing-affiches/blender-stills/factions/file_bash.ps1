# travail de la file (verrou tenu par la file) : lance un script bash du dossier factions ou sujets en priorite basse
param([string]$Dossier,[string]$Sh)
(Get-Process -Id $PID).PriorityClass='BelowNormal'
Set-Location "C:\Users\El-Afdal\Desktop\Atheria Zombie Edition\outils\teasing-affiches\blender-stills\$Dossier"
& "C:\Program Files\Git\bin\bash.exe" -c $Sh; exit $LASTEXITCODE
