# Menage lot A du 07/12/2026 (oui de Mika 00:10 UTC).
# Supprime DEFINITIVEMENT chaque chemin de outils\menage-20261207-liste.tsv (postes 1 a 5).
# Le point 6 (profil Modrinth Atheria-test-reglages) n'est PAS dedans : il attend la fin de la passe multijoueur.
# Saute tout fichier verrouille. Journal : outils\menage-20261207.log
$P = Split-Path $PSScriptRoot -Parent
$LOG = "$P\outils\menage-20261207.log"
$liste = Import-Csv "$P\outils\menage-20261207-liste.tsv" -Delimiter "`t" -Encoding UTF8
$avant = (Get-PSDrive C).Free
Add-Content -Encoding utf8 $LOG ("=== Lot A - debut {0} - C: libre {1:N2} Go" -f (Get-Date), ($avant/1GB))
foreach ($e in $liste) {
  $x = $e.Chemin
  if (-not $x.StartsWith($P) -and -not $x.StartsWith("$env:TEMP\claude")) { Add-Content -Encoding utf8 $LOG "REFUSE hors perimetre`t$x"; continue }
  if (-not (Test-Path -LiteralPath $x)) { Add-Content -Encoding utf8 $LOG ("{0}`tABSENT`t{1}" -f $e.Poste, $x); continue }
  try { Remove-Item -LiteralPath $x -Recurse -Force -ErrorAction Stop; Add-Content -Encoding utf8 $LOG ("{0}`tOK`t{1} Go`t{2}" -f $e.Poste, $e.Go, $x) }
  catch { Add-Content -Encoding utf8 $LOG ("{0}`tECHEC`t{1}`t{2}" -f $e.Poste, $x, $_.Exception.Message) }
}
$apres = (Get-PSDrive C).Free
Add-Content -Encoding utf8 $LOG ("=== Lot A - fin {0} - C: libre {1:N2} Go (gagne {2:N2} Go)" -f (Get-Date), ($apres/1GB), (($apres-$avant)/1GB))
