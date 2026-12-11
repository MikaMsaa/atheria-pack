# Releve memoire d'un essai (lecture seule) : toutes les 45 s, memoire privee du jeu, carte des reservations et suivi natif Java (si le jeu
# a ete lance avec -XX:NativeMemoryTracking=summary). S'arrete quand le fichier "stop" existe ou apres -Minutes.
param([string]$Nom = 'essai', [int]$Minutes = 20)
$d = "$PSScriptRoot\$Nom"; New-Item -ItemType Directory -Force $d | Out-Null
$jcmd = "$env:APPDATA\PrismLauncher\java\java-runtime-delta\bin\jcmd.exe"; $fin = (Get-Date).AddMinutes($Minutes); $vu = $false
while ((Get-Date) -lt $fin -and -not (Test-Path "$d\stop")) {
  $j = Get-Process javaw -ErrorAction SilentlyContinue | ? { $_.PrivateMemorySize64 -gt 2GB } | sort PrivateMemorySize64 -desc | select -first 1
  if (-not $j) { if ($vu) { break }; Start-Sleep 10; continue }
  $vu = $true; $h = Get-Date -f HHmmss
  $m = Get-CimInstance Win32_PerfFormattedData_PerfOS_Memory
  "$h;prive=$([int]($j.PrivateMemorySize64/1MB));ws=$([int]($j.WorkingSet64/1MB));dispo=$($m.AvailableMBytes);commit=$([int]($m.CommittedBytes/1MB))" | Out-File "$d\suivi.txt" -Append -Encoding utf8
  try { & $jcmd $j.Id VM.native_memory summary 2>&1 | Out-File "$d\nmt-$h.txt" -Encoding utf8 } catch {}
  try { & "$PSScriptRoot\regions.ps1" -ProcId $j.Id | Out-File "$d\regions-$h.txt" -Encoding utf8 } catch {}
  Start-Sleep 45
}
