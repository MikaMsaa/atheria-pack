# Point 6 du menage du 07/12 (oui de Mika 00:24 UTC) : apres la passe multijoueur,
# supprime definitivement 3 dossiers du profil Modrinth Atheria-test-reglages.
# Attend : aucun java sur ce profil, le serveur de la passe arrete et outils\pause-file.lock libre de la passe QC.
# Verifie toutes les 10 min, 3 h max. Ne touche jamais saves\beta-test ni mods\ du profil.
$P = Split-Path $PSScriptRoot -Parent
$LOG = "$P\outils\menage-20261207.log"
$prof = "$env:APPDATA\ModrinthApp\profiles\Atheria-test-reglages"
$cibles = "$prof\banc-essais-mondes", "$prof\saves\Banc Mamoudzou", "$prof\mods.avant-0512"
$fin = (Get-Date).AddHours(3)
function Occupe {
  $j = Get-CimInstance Win32_Process | ? { $_.Name -match 'javaw?\.exe' }
  if ($j | ? { $_.CommandLine -match 'Atheria-test-reglages' }) { return 'java sur le profil' }
  $lk = "$P\outils\pause-file.lock"
  if (Test-Path $lk) { $c = Get-Content $lk -Raw; if ($c -match 'multijoueur|test-beta|qc') { if ($c -match 'PID (\d+)' -and (Get-Process -Id $Matches[1] -ErrorAction SilentlyContinue)) { return 'verrou QC actif' } } }
  return $null
}
while ($true) {
  $o = Occupe
  if (-not $o) { break }
  if ((Get-Date) -gt $fin) { Add-Content -Encoding utf8 $LOG ("{0}`t6-modrinth`tREPORTE`t3 h ecoulees, toujours occupe : {1}" -f (Get-Date -Format 'dd/MM HH:mm:ss'), $o); "REPORTE $o"; exit 1 }
  Start-Sleep -Seconds 600
}
$av = (Get-PSDrive C).Free
foreach ($x in $cibles) {
  if (-not (Test-Path -LiteralPath $x)) { Add-Content -Encoding utf8 $LOG "6-modrinth`tABSENT`t$x"; continue }
  $t = (Get-ChildItem -LiteralPath $x -Recurse -Force -File | Measure-Object Length -Sum).Sum
  try { Remove-Item -LiteralPath $x -Recurse -Force -ErrorAction Stop; Add-Content -Encoding utf8 $LOG ("{0}`t6-modrinth`tOK`t{1:N3} Go`t{2}" -f (Get-Date -Format 'dd/MM HH:mm:ss'), ($t/1GB), $x) }
  catch { Add-Content -Encoding utf8 $LOG ("{0}`t6-modrinth`tECHEC`t{1}`t{2}" -f (Get-Date -Format 'dd/MM HH:mm:ss'), $x, $_.Exception.Message) }
}
$ap = (Get-PSDrive C).Free
"FAIT : gagne {0:N2} Go ; C: libre {1:N2} -> {2:N2} Go" -f (($ap-$av)/1GB), ($av/1GB), ($ap/1GB)
Add-Content -Encoding utf8 $LOG ("=== Point 6 fini {0} - C: libre {1:N2} Go" -f (Get-Date), ($ap/1GB))
