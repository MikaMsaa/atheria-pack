# 07/12 evening (« Lumiere du jeu » boards, game vs trailer, every exterior shot): the whole chain in ONE queue job, in order:
# 1. cameras of the locked scenes in MC terms (cam_mc_tous_0712.ps1, read only, Blender);
# 2. the capture series (generer_serie_tous_0712.py) and its lots;
# 3. the missing regions of the capture world from the definitive freeze copy (ajouter_regions_tous_0712.py, copy only);
# 4. the in-game captures, one game launch per lot (pilote-ciel-tous-0712.ps1, hidden window, nothing to Mika's mouse).
# A step already done is skipped (cameras already read, captures already in sortie-ciel-tous-0712). Progress on every line.
param([string]$Lots = '1,2,3')
$R = 'C:\Users\El-Afdal\Desktop\Atheria Zombie Edition'; $O = "$R\outils\captures-chargement-dh"; $S = "$O\sortie-ciel-tous-0712"
$ICI = "$R\trailer\rendu_final\reprise_0612\ciel_tous_0712"
function J($t) { "$(Get-Date -Format HH:mm:ss) $t" }
J 'etape 1 : cameras'
& powershell -NoProfile -ExecutionPolicy Bypass -File "$ICI\cam_mc_tous_0712.ps1" | ForEach-Object { J $_ }
J 'etape 2 : serie'
& python -I "$O\generer_serie_tous_0712.py" | Select-String 'LOT|MANQUE|META' | ForEach-Object { J $_ }
if (-not (Test-Path "$O\serie_ciel_tous_0712.json")) { J 'ERREUR pas de serie'; exit 3 }
J 'etape 3 : regions'
& python -I "$O\ajouter_regions_tous_0712.py" | ForEach-Object { J $_ }
foreach ($n in ($Lots -split ',')) {
  $f = "serie_ciel_tous_0712_lot$n.json"
  if (-not (Test-Path "$O\$f")) { J "lot $n absent"; continue }
  $ps = @(Get-Content "$O\$f" -Raw -Encoding UTF8 | ConvertFrom-Json)
  $reste = @($ps | Where-Object { -not (Test-Path "$S\capt_$($_.id).png") })
  if ($reste.Count -eq 0) { J "lot $n deja fait"; continue }
  if ($reste.Count -lt $ps.Count) { $f = "serie_ciel_tous_0712_lot${n}_reste.json"; [IO.File]::WriteAllText("$O\$f", (ConvertTo-Json @($reste) -Depth 5), (New-Object Text.UTF8Encoding $false)) }
  if ($env:FILE_PC_ARRET -and (Test-Path $env:FILE_PC_ARRET)) { J 'arret demande par la file'; break }
  J "etape 4 : lot $n, $($reste.Count) prises"
  & powershell -NoProfile -ExecutionPolicy Bypass -File "$O\pilote-ciel-tous-0712.ps1" -Serie $f | ForEach-Object { J $_ }
  J "lot $n : $(@(Get-ChildItem $S -Filter 'capt_*.png' -ea SilentlyContinue).Count) captures dans la sortie"
  Start-Sleep 20
}
J 'FIN tout-ciel-tous'
exit 0
