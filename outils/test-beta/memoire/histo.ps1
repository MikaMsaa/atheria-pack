# Releve unique du tas vivant d'un essai (lecture seule) : attend que le journal du pilote contienne -Quand, puis ecrit
# l'histogramme des classes (apres un GC complet), l'etat du tas, le suivi natif et la nature des gros blocs prives.
param([string]$Nom = 'essai', [string]$Quand = 'p2 Longoni jour', [int]$Minutes = 40, [int]$DelaiS = 15)
$d = "$PSScriptRoot\$Nom"; New-Item -ItemType Directory -Force $d | Out-Null
$jcmd = "$env:APPDATA\PrismLauncher\java\java-runtime-delta\bin\jcmd.exe"; $fin = (Get-Date).AddMinutes($Minutes); $debut = Get-Date
while ((Get-Date) -lt $fin) {
  $p = Get-ChildItem "$PSScriptRoot\.." -Directory -Filter 'passe-partie-*' | ? { $_.CreationTime -gt $debut.AddMinutes(-1) } | sort CreationTime -desc | select -first 1
  if ($p -and (Test-Path "$($p.FullName)\journal.txt") -and (Select-String -Path "$($p.FullName)\journal.txt" -Pattern $Quand -SimpleMatch -Quiet)) { break }
  if ($p -and (Select-String -Path "$($p.FullName)\journal.txt" -Pattern 'FIN_PILOTE' -SimpleMatch -Quiet)) { "pilote fini sans '$Quand'" | Out-File "$d\histo-rate.txt"; exit }
  Start-Sleep 5
}
Start-Sleep $DelaiS
$j = Get-Process javaw -ErrorAction SilentlyContinue | ? { $_.PrivateMemorySize64 -gt 2GB } | sort PrivateMemorySize64 -desc | select -first 1
if (-not $j) { "pas de jeu" | Out-File "$d\histo-rate.txt"; exit }
$m = Get-CimInstance Win32_PerfFormattedData_PerfOS_Memory
"prive=$([int]($j.PrivateMemorySize64/1MB));ws=$([int]($j.WorkingSet64/1MB));dispo=$($m.AvailableMBytes);commit=$([int]($m.CommittedBytes/1MB))" | Out-File "$d\etat.txt" -Encoding utf8
& $jcmd $j.Id GC.heap_info 2>&1 | Out-File "$d\tas-avant.txt" -Encoding utf8
& $jcmd $j.Id GC.class_histogram 2>&1 | Select-Object -First 400 | Out-File "$d\histo.txt" -Encoding utf8
& $jcmd $j.Id GC.heap_info 2>&1 | Out-File "$d\tas-apres.txt" -Encoding utf8
& $jcmd $j.Id VM.native_memory summary 2>&1 | Out-File "$d\nmt.txt" -Encoding utf8
& $jcmd $j.Id VM.flags 2>&1 | Out-File "$d\flags.txt" -Encoding utf8
try { & "$PSScriptRoot\contenu.ps1" -ProcId $j.Id -MinMo 4 -Nb 6 -Ech 24 | Out-File "$d\contenu.txt" -Encoding utf8 } catch {}
Get-Process | sort WorkingSet64 -desc | select -first 25 Name, Id, @{n='ws';e={[int]($_.WorkingSet64/1MB)}}, @{n='prive';e={[int]($_.PrivateMemorySize64/1MB)}} | ft -auto | Out-String | Out-File "$d\processus.txt" -Encoding utf8
"fait" | Out-File "$d\histo-fait.txt"
