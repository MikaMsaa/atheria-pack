# 27/12, 6e passe : l'arrivee en jeu sur un petit PC (4 fils, 3 Go). Le compilateur de Java passe avant le jeu sous Windows : 4 lancements courts pour mesurer ce que ca coute
# a = comme aujourd'hui ; c = compilateur a la priorite normale et image d'abord ; d = image d'abord seulement ; b = compilateur a la priorite normale seulement
$O = $PSScriptRoot
foreach ($s in 'a', 'c', 'd', 'b') {
  if ($env:FILE_PC_ARRET -and (Test-Path $env:FILE_PC_ARRET)) { break }
  $j = if ($s -in 'b', 'c') { '-XX:CompilerThreadPriority=0' } else { '-Datheria.essai=1' }
  & "$O\pilote-fps-2712-f6.ps1" -Instance 'Atheria-test-beta' -Serie "f5$s" -Petit 1 -MaxMin 10 -JvmPlus $j
  Start-Sleep 5
}
