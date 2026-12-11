# Controle final Modrinth des PNJ sur la boussole / minicarte / carte (HUD 1.1.12, PR #80). Lance par la file PC (verrou file).
# Pose le temps de l'essai le script serveur atheria_pnj_parler.js (absent du profil de test), lance pilote.ps1, puis le retire.
$ErrorActionPreference = 'Stop'
$Rac = 'C:\Users\El-Afdal\Desktop\Atheria Zombie Edition'; $Ici = "$Rac\outils\atheria-hud-mod\essai-pnj-carte"
$P = "$env:APPDATA\ModrinthApp\profiles\Atheria-test-reglages"; $S = "$P\kubejs\server_scripts\atheria_pnj_parler.js"
$avant = Test-Path $S
if ($avant) { Copy-Item $S "$Ici\atheria_pnj_parler.js.profil-avant" -Force }
Copy-Item "$Ici\atheria_pnj_parler.js" $S -Force
$code = 1
try {
  & "$Rac\outils\test-beta\pilote.ps1" -Mode partie -MaxMin 25 -Instance Atheria -Phases 'arrivee,hameau,pnj' `
    -JvmArgs 'Datheria.intro.solo=true -Datheria.hud.captures=oui -Datheria.relance=true' `
    -JarTest "$Rac\outils\atheria-hud-mod\atheria_hud-1.1.12.jar|atheria_hud-1.1.11.jar" -Modrinth 'Atheria-test-reglages' -XmxMo 4608
  $code = $LASTEXITCODE
} finally {
  if ($avant) { Copy-Item "$Ici\atheria_pnj_parler.js.profil-avant" $S -Force } else { Remove-Item $S -Force -EA SilentlyContinue }
}
exit $code
