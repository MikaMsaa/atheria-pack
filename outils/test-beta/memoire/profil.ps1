# Profil du pauvre (lecture seule) : attend -Quand dans le journal du pilote, puis prend -Nb piles de tous les fils du jeu
# (jcmd Thread.print, avec le temps processeur de chaque fil) a -PasMs d'intervalle.
param([string]$Nom = 'profil', [string]$Quand = 'p2 arrivee Longoni 1', [int]$Nb = 40, [int]$PasMs = 400, [int]$Minutes = 30, [int]$DelaiS = 6)
$d = "$PSScriptRoot\$Nom"; New-Item -ItemType Directory -Force $d | Out-Null
$jcmd = "$env:APPDATA\PrismLauncher\java\java-runtime-delta\bin\jcmd.exe"; $fin = (Get-Date).AddMinutes($Minutes); $debut = Get-Date
while ((Get-Date) -lt $fin) {
  $p = Get-ChildItem "$PSScriptRoot\.." -Directory -Filter 'passe-partie-*' | ? { $_.CreationTime -gt $debut.AddMinutes(-1) } | sort CreationTime -desc | select -first 1
  if ($p -and (Test-Path "$($p.FullName)\journal.txt") -and (Select-String -Path "$($p.FullName)\journal.txt" -Pattern "etape \d+ $Quand" -Quiet)) { break }
  if ($p -and (Select-String -Path "$($p.FullName)\journal.txt" -Pattern 'FIN_PILOTE' -SimpleMatch -Quiet)) { exit }
  Start-Sleep 2
}
Start-Sleep $DelaiS
$j = Get-Process javaw -ErrorAction SilentlyContinue | ? { $_.PrivateMemorySize64 -gt 2GB } | sort PrivateMemorySize64 -desc | select -first 1
if (-not $j) { exit }
for ($i = 0; $i -lt $Nb; $i++) { & $jcmd $j.Id Thread.print 2>&1 | Out-File ("$d\pile-{0:d3}.txt" -f $i) -Encoding utf8; Start-Sleep -Milliseconds $PasMs }
"fait" | Out-File "$d\fait.txt"
