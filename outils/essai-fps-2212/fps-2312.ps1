# Essai FPS sous l'orage du 23/12, lance par la file PC, sur la COPIE instances\Atheria-fps-2312 (profil Modrinth de Mika 1.1.43
# copie en lecture seule, mis en 1.1.44 par atheria-maj, monde beta-test copie). Rien n'est supprime : tout ce qui est pose est
# range dans passes\retires\ a la fin, et les fichiers d'origine remis a leur place.
#  -Passage A : 1.1.44 telle quelle.
#  -Passage C : correctifs 1.0.13 + HUD 1.1.31 + config pluie + quetes_cibles.json (sans Particle Rain 4.0.5).
#  -Passage B : comme C, plus Particle Rain 4.0.5 a la place de la 4.0.4.
#  -Film : film 60 i/s de la fenetre du jeu (les i/s de ce passage ne comptent pas : le film en coute).
param([ValidateSet('A', 'B', 'C')][string]$Passage = 'A', [switch]$Film, [string]$Monde = 'beta-test', [int]$MaxMin = 25, [string]$Instance = 'Atheria-fps-2312', [string]$Etiquette = '')
$ErrorActionPreference = 'Stop'
$Rac = 'C:\Users\El-Afdal\Desktop\Atheria Zombie Edition'; $Dir = "$Rac\outils\essai-fps-2212"
$Mc = "$Rac\instances\$Instance\minecraft"; $Tb = "$Rac\instances\Atheria-test-beta\minecraft"; $Cs = "$Dir\construits"
$Nom = "fps-$(if ($Etiquette) { $Etiquette } else { $Passage })$(if ($Film) { '-film' } else { '-mesure' })"
$Ret = "$Dir\passes\retires\$Nom-$(Get-Date -Format 'yyyyMMdd-HHmmss')"; New-Item -ItemType Directory -Force "$Ret\poses", "$Ret\originaux" | Out-Null
$Jrn = "$Dir\passes\$Nom.txt"
function J($t) { $l = "$(Get-Date -Format HH:mm:ss) $t"; Add-Content -Path $Jrn -Value $l -Encoding UTF8; $l }
$poses = @(); $mis = @()   # $mis : @(original, place dans originaux)
function Ecarter($p) { if (Test-Path $p) { $d = "$Ret\originaux\$((Split-Path (Split-Path $p -Parent) -Leaf))-$(Split-Path $p -Leaf)"; Move-Item $p $d; $script:mis += , @($p, $d); J "ecarte : $p" | Out-Null } }
function Poser($src, $dst) { Copy-Item $src $dst -Recurse -Force; $script:poses += $dst }
$code = 1
try {
  if (-not (Test-Path "$Mc\saves\$Monde\level.dat")) { throw "monde $Monde absent de la copie" }
  # reglages graphiques de Mika remis avant chaque passage (lus dans son profil Modrinth, jamais modifie) : au 1er essai du 23/12,
  # Atheria Reglages avait recalibre (fenetre 1920x1080 au lieu de son ecran 2560x1440) et coupe le shader. Ici : memes fichiers
  # que Mika, ajustement automatique fige (auto=false) pour que rien ne bouge pendant la mesure, client 2560x1440 comme son ecran.
  $Mr = "$env:APPDATA\ModrinthApp\profiles\Atheria-Zombie-Edition (1)"; $u8 = New-Object Text.UTF8Encoding $false
  $o = [IO.File]::ReadAllText("$Mr\options.txt"); foreach ($kv in 'fullscreen:false', 'pauseOnLostFocus:false', 'soundCategory_master:0.0') { $k = $kv.Split(':')[0]; $o = [regex]::Replace($o, "(?m)^${k}:[^\r\n]*", $kv) }
  [IO.File]::WriteAllText("$Mc\options.txt", $o, $u8)
  Copy-Item "$Mr\config\iris.properties" "$Mc\config\iris.properties" -Force; Copy-Item "$Mr\shaderpacks\ComplementaryUnbound_r5.9.3.zip.txt" "$Mc\shaderpacks\" -Force
  $rg = [IO.File]::ReadAllText("$Mr\config\atheria_reglages.json") -replace '"auto":\s*true', '"auto": false'; [IO.File]::WriteAllText("$Mc\config\atheria_reglages.json", $rg, $u8)
  New-Item -ItemType Directory -Force "$Mc\kubejs\client_scripts" | Out-Null; Copy-Item "$Dir\scripts-2312\zz_son_coupe.js" "$Mc\kubejs\client_scripts\zz_son_coupe.js" -Force
  J "reglages de Mika remis (options, iris enableShaders=true, atheria_reglages auto=false, son coupe par zz_son_coupe.js)" | Out-Null
  foreach ($d in 'server_scripts', 'client_scripts') { New-Item -ItemType Directory -Force "$Mc\kubejs\$d" | Out-Null; Poser "$Dir\scripts-2312\$(if ($d -eq 'server_scripts') { 'server' } else { 'client' })-zz_test_fps_pc.js" "$Mc\kubejs\$d\zz_test_fps_pc.js" }
  if (-not (Test-Path "$Mc\mods\atheria-ile.jar")) { Poser "$Tb\mods\atheria-ile.jar" "$Mc\mods\atheria-ile.jar" }
  if (-not (Test-Path "$Mc\config\atheria_ile")) { Poser "$Tb\config\atheria_ile" "$Mc\config\atheria_ile" }
  # pas de mise a jour pendant les passages (si la 1.1.45 sortait, A et B ne compareraient plus la meme chose)
  if (-not (Test-Path "$Mc\atheria-maj.desactive")) { Set-Content "$Mc\atheria-maj.desactive" 'essai FPS 23/12 : pas de mise a jour' -Encoding ASCII; J 'copie figee : atheria-maj.desactive pose et laisse en place' | Out-Null }
  if ($Passage -ne 'A') {
    foreach ($j in @(Get-ChildItem "$Mc\mods\atheria_correctifs-*.jar", "$Mc\mods\atheria_hud-*.jar")) { Ecarter $j.FullName }
    Poser "$Cs\atheria_correctifs-1.0.13.jar" "$Mc\mods\atheria_correctifs-1.0.13.jar"; Poser "$Cs\atheria_hud-1.1.31.jar" "$Mc\mods\atheria_hud-1.1.31.jar"
    Ecarter "$Mc\config\particlerain\config.json"; Poser "$Cs\fichiers\config\particlerain\config.json" "$Mc\config\particlerain\config.json"
    Ecarter "$Mc\kubejs\assets\atheria_hud\quetes_cibles.json"; New-Item -ItemType Directory -Force "$Mc\kubejs\assets\atheria_hud" | Out-Null
    Poser "$Cs\fichiers\kubejs\assets\atheria_hud\quetes_cibles.json" "$Mc\kubejs\assets\atheria_hud\quetes_cibles.json"
    if ($Passage -eq 'B') {
      $pr = "$Cs\particlerain-4.0.5+1.21.1-neoforge.jar"; if (-not (Test-Path $pr)) { throw 'Particle Rain 4.0.5 absent de construits\' }
      foreach ($j in @(Get-ChildItem "$Mc\mods\particlerain-*.jar")) { Ecarter $j.FullName }
      Poser $pr "$Mc\mods\particlerain-4.0.5+1.21.1-neoforge.jar"
    }
  }
  J "passage $Passage$(if ($Film) { ' (film)' }) ; pose : $($poses -join ' ; ')" | Out-Null
  J "mods atheria/pluie : $((Get-ChildItem "$Mc\mods" | Where-Object Name -match 'atheria_correctifs|atheria_hud|particlerain' | ForEach-Object Name) -join ', ')" | Out-Null
  $a = @{ Instance = $Instance; Nom = $Nom; Lancements = "monde:$Monde"; MaxMin = $MaxMin; Fps = $true }; if ($Film) { $a.Film = $true }
  & "$Dir\lancer-fps-2312.ps1" @a
  $code = $LASTEXITCODE; J "lancer-fps code $code" | Out-Null
} catch { $code = 1; J "ERREUR $_" | Out-Null } finally {
  foreach ($p in $poses) { if (Test-Path $p) { Move-Item $p "$Ret\poses\$((Split-Path (Split-Path $p -Parent) -Leaf))-$(Split-Path $p -Leaf)" -Force; J "range : $p" | Out-Null } }
  foreach ($m in $mis) { if (-not (Test-Path $m[0]) -and (Test-Path $m[1])) { Move-Item $m[1] $m[0]; J "remis : $($m[0])" | Out-Null } }
}
exit $code
