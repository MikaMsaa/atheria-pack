# Met le profil Modrinth de test au contenu de la branche de travail, sans rien supprimer :
# les dossiers du profil sont renommes en <nom>.avant-0512, puis recopies depuis l'instance Atheria-test-beta,
# puis packwiz-installer applique l'ecart avec la branche (pack local). options.txt du profil (23/11) est garde : c'est le cas « ancien joueur ».
param([string]$Profil = 'Atheria-test-reglages')
$ErrorActionPreference = 'Stop'
if (Get-Process 'Modrinth App' -EA SilentlyContinue) { throw 'Modrinth App ouverte' }
$P = "$env:APPDATA\ModrinthApp\profiles\$Profil"; $S = 'C:\Users\El-Afdal\Desktop\Atheria Zombie Edition\instances\Atheria-test-beta\minecraft'
$Pack = 'C:\Users\El-Afdal\AppData\Local\Temp\claude\s\056452569433\scratchpad\pr'
foreach ($d in 'mods', 'config', 'kubejs', 'defaultconfigs', 'emotes', 'essential', 'resourcepacks', 'shaderpacks', 'schematics', 'videos', 'xaero') {
  if ((Test-Path "$P\$d") -and -not (Test-Path "$P\$d.avant-0512")) { Rename-Item "$P\$d" "$d.avant-0512"; "mis de cote : $d" }
  if (Test-Path "$S\$d") { robocopy "$S\$d" "$P\$d" /E /NFL /NDL /NJH /NJS /R:1 /W:1 | Out-Null; "copie : $d ($((Get-ChildItem "$P\$d" -Recurse -File | Measure-Object).Count) fichiers)" }
}
foreach ($f in 'packwiz.json', 'packwiz-installer.jar', 'packwiz-installer-bootstrap.jar', 'icon.png') { if (Test-Path "$S\$f") { if ((Test-Path "$P\$f") -and -not (Test-Path "$P\$f.avant-0512")) { Copy-Item "$P\$f" "$P\$f.avant-0512" }; Copy-Item "$S\$f" "$P\$f" -Force } }
# monde de test : lien vers la copie deja utilisee par les essais sous Prism (8,5 Go, pas de deuxieme copie)
$W = "$P\saves\beta-test"; if (-not (Test-Path $W)) { cmd /c mklink /J "$W" "C:\Users\El-Afdal\Desktop\Atheria Zombie Edition\instances\Atheria\minecraft\saves\beta-test" | Out-String }
Push-Location $P
$uri = ([uri]"$Pack\pack.toml").AbsoluteUri
"pack : $uri"
& 'C:\Program Files\Java\jdk-21\bin\java.exe' -jar packwiz-installer-bootstrap.jar -g -s client $uri 2>&1 | Select-Object -Last 25
"code packwiz : $LASTEXITCODE"
Pop-Location
"mods : $((Get-ChildItem "$P\mods" -Filter *.jar).Count) ; accueil/hud : $((Get-ChildItem "$P\mods" -Filter 'atheria_*').Name -join ', ')"
"touches.txt : $(Test-Path "$P\config\atheria_accueil\touches.txt") ; touches.fait : $(Test-Path "$P\config\atheria_accueil\touches.fait")"
