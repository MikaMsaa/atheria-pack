# Depose un travail dans la file PC et attend sa fin ; affiche le resultat et les lignes utiles du journal de la passe.
param([string]$Job, [int]$MaxMin = 180, [string]$Motif = 'ERREUR|GEL|CLIC|FENETRE|resultat|B5 |touches|lien|reglages|fps|FPS|jalon|PK ')
$F = 'C:\Users\El-Afdal\Desktop\Atheria Zombie Edition\outils\file-pc'; $D = 'C:\Users\El-Afdal\Desktop\Atheria Zombie Edition\outils\test-beta'
$t0 = Get-Date
$r = & "$F\deposer.ps1" -Job $Job 6>&1 | Out-String
if ($r -notmatch 'DEPOSE (\S+)') { "depot KO : $r"; exit 1 }
$id = $Matches[1] -replace '\.json$', ''; "depose : $id"
$fin = (Get-Date).AddMinutes($MaxMin)
while ((Get-Date) -lt $fin -and -not (Test-Path "$F\fini\$id.resultat.json")) { Start-Sleep 20 }
if (Test-Path "$F\fini\$id.resultat.json") { Get-Content "$F\fini\$id.resultat.json" -Raw } else { 'pas de resultat dans le delai' }
$p = Get-ChildItem $D -Directory -Filter 'passe-*' | Where-Object { $_.CreationTime -ge $t0 } | Sort-Object CreationTime | Select-Object -Last 1
if ($p) { "passe : $($p.FullName)"; Get-Content "$($p.FullName)\journal.txt" -Encoding UTF8 | Where-Object { $_ -match $Motif } | Select-Object -First 220 }
