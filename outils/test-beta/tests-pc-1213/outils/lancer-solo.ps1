# Essai sans serveur separe (memoire) : scripts, donnees, quetes et carte de la copie 1.1.40 poses dans l'instance de test, monde de la copie
# ouvert en solo par un lien de dossier. Tout est remis a la fin. Prend et rend le verrou de la file.
param([int]$MaxMin = 170, [int]$Xmx = 4608)
. 'C:\Users\El-Afdal\Desktop\Atheria Zombie Edition\outils\file-pc\commun.ps1'
$D = 'C:\Users\El-Afdal\Desktop\Atheria Zombie Edition\outils\test-beta'; $S = "$D\srv-copie-0612"; $Mc = 'C:\Users\El-Afdal\Desktop\Atheria Zombie Edition\instances\Atheria-test-beta\minecraft'; $J = "$PSScriptRoot\solo.txt"
function L($t) { "$(Get-Date -Format 'dd/MM HH:mm:ss') $t" | Add-Content $J -Encoding UTF8 }
$dirs = 'kubejs\server_scripts', 'kubejs\data', 'config\ftbquests', 'config\atheria_ile'; $pris = $false
for ($i = 0; $i -lt 120; $i++) { if (@(FP-Jeux).Count -eq 0 -and (FP-PrendreVerrou "essais tests-1213 solo PID $PID $(Get-Date -Format 'dd/MM HH:mm')")) { $pris = $true; break }; Start-Sleep 30 }
if (-not $pris) { L 'verrou jamais libre'; exit 2 }
L "verrou pris PID $PID, RAM libre $([int]((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory/1024)) Mo"
$R = "$D\tests-pc-1213\solo-retires\$(Get-Date -Format yyyyMMdd-HHmmss)"; New-Item -ItemType Directory -Force $R | Out-Null; $faits = @(); $lien = "$Mc\saves\essai-1213"
try {
  foreach ($x in $dirs) { if (Test-Path "$Mc\$x.avant-1213") { throw "$x.avant-1213 existe deja" } }
  foreach ($x in $dirs) { Rename-Item "$Mc\$x" "$(Split-Path $x -Leaf).avant-1213"; $faits += $x; Copy-Item "$S\$x" "$Mc\$x" -Recurse }
  Copy-Item "$S\kubejs\config\zz_route_taxi.json" "$Mc\kubejs\config\" -Force
  if (-not (Test-Path $lien)) { New-Item -ItemType Junction -Path $lien -Target "$S\world" | Out-Null }
  L 'scripts poses, jeu lance'
  & powershell -NoProfile -ExecutionPolicy Bypass -File "$D\tests-pc-1213\outils\pilote-1213.ps1" -Mode partie -Instance Atheria-test-beta -MaxMin $MaxMin -XmxMo $Xmx -JvmArgs 'Datheria.intro.solo=true -Datheria.relance=true' *> "$D\tests-pc-1213\outils\pilote-sortie.txt"
} catch { L "ERREUR $_" } finally {
  foreach ($x in $faits) { if (Test-Path "$Mc\$x") { Move-Item "$Mc\$x" "$R\$($x -replace '\\','-')" }; Rename-Item "$Mc\$x.avant-1213" (Split-Path $x -Leaf) }
  if (Test-Path "$Mc\kubejs\config\zz_route_taxi.json") { Move-Item "$Mc\kubejs\config\zz_route_taxi.json" $R -Force }
  if (Test-Path $lien) { [IO.Directory]::Delete($lien, $false) }   # retire le lien seulement, pas le monde
  L "instance remise ; verrou rendu : $(FP-RendreVerrou @($PID))"
}
