# Passage « sons-2512 » du 25/12 (fil des sons) : copie de jeu-arrivee-2512.ps1. Differences : 3 fichiers client d'essai
# (atheria_sons.js, sounds.json, sonde zz_sonde_sons_2512.js) poses par -FichierTest, script serveur zz_essai_sons_2512_serveur.js
# ajoute aux scripts du monde solo, kubejs\essai_sons_2512.json + essai_sons_cmd.json poses dans le jeu, pilote Python
# pilote_sons.py lance a cote, relais des ordres sur un fichier a part (ordres-direct-sons.json), pas l'ancienne sonde zz_son_2412.js.
# Passage « arrivee-2512 » du 25/12 (fil « Verifier l'arrivee des nouveaux joueurs ») : copie de jeu-2412e.ps1. Seules differences :
# dossier de scripts par defaut arrivee-2512-serveur (= main dfdae66 + eaeb398, donc le vrai serveur, + la ligne solo de l'ouverture),
# et la verification de level.dat devient une simple ligne du journal (le monde d'essai a rejoue depuis la copie sans joueur).
# Passage « rallye-1147 » du 24/12 (lance par la file PC, verrou "file") : l'instance Atheria-test-beta est au pack publie
# 1.1.47 (mise a jour par atheria-maj, travail maj-1147-2412), le jeu tourne donc avec les fichiers client des joueurs. Monde solo essai-2312 :
# scripts serveur de main 0f13510 (copie solo) + ceux du dossier -Scripts (par defaut main-dfdae66 = le pack publie 1.1.47,
# avec les 7 scripts corriges pour les coupures, ceux du vrai serveur depuis le 24/12 18 h 10). Copie de jeu-2412d.ps1.
# Seuls ajouts cote client : la sonde de son (zz_son_2412.js) et la copie a 1 % des reglages imposes (jeu presque muet).
# -JoueurNeuf : le joueur d'essai redevient un nouveau joueur (donnees mises de cote puis remises, rien n'est supprime).
# Tout ce qui est pose est retire a la fin (retires\), les dossiers d'origine reprennent leur nom.
param([Parameter(Mandatory = $true)][string]$Ordres, [switch]$Ouverture, [int]$MaxMin = 45, [switch]$JoueurNeuf, [string]$Scripts = 'arrivee-2512-serveur', [string]$Connexion = 'siege_vagues', [int]$Ticks = 200, [string]$Phase = 'auto', [switch]$Nether)
$ErrorActionPreference = 'Stop'
$Rac = 'C:\Users\El-Afdal\Desktop\Atheria Zombie Edition'; $D = "$Rac\outils\test-beta\essais-2312"; $Inst = "$Rac\instances\Atheria-test-beta"; $Mc = "$Inst\minecraft"
$J = "$D\jeu-2312.txt"; function L($t) { "$(Get-Date -Format 'dd/MM HH:mm:ss') $t" | Add-Content $J -Encoding UTF8 }
$Src = "$D\main-0f13510-solo"; $dirs = 'kubejs\server_scripts', 'kubejs\startup_scripts', 'kubejs\data', 'config\ftbquests'
$R = "$D\retires\$(Get-Date -Format yyyyMMdd-HHmmss)"; New-Item -ItemType Directory -Force $R | Out-Null
$Monde = "$D\monde"; $mis = @(); $cote = "$R\monde-avant"; $faits = @(); $garde = $null; $relais = $null; $lien = "$Mc\saves\essai-2312"; $poses = @(); $u8 = New-Object Text.UTF8Encoding $false; $cfgSauve = "$R\instance.cfg"; $E = "$Rac\outils\sons\test-sons\essai-2512"; $pyP = $null; $gardeFocus = $null
L "debut (sons-2512 phase $Phase, connexion $Connexion a $Ticks ticks, nether $Nether, scripts $Scripts) : joueur neuf $JoueurNeuf, ordres $(Split-Path $Ordres -Leaf), ouverture $Ouverture, RAM libre $([int]((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory/1024)) Mo"
try {
  foreach ($x in $dirs) { if (Test-Path "$Mc\$x.avant-2312") { throw "$x.avant-2312 existe deja (passe interrompue)" } }
  $Nuit = "$D\$Scripts"; if (-not ((Test-Path "$Nuit\atheria_live_rallye.js") -and (Test-Path "$Nuit\zz_pilote.js") -and (Test-Path "$Nuit\atheria_redemarrage.js") -and (@(Get-ChildItem $Nuit -Filter *.js).Count -ge 29))) { throw "dossier $Scripts absent ou incomplet" }
  # cote client : l'instance a deja les fichiers du pack publie ; seule la sonde de son est ajoutee
  $C = "$D\rallye-1146-client"
  $cli = @("$E\atheria_sons.js|kubejs\client_scripts\atheria_sons.js", "$E\zz_sonde_sons_2512.js|kubejs\client_scripts\zz_sonde_sons_2512.js", "$E\sounds.json|kubejs\assets\atheria\sounds.json", "$E\zz_sonde_cloche_2512.js|kubejs\client_scripts\zz_sonde_cloche_2512.js", "$E\zz_essai_sons_g_2512.js|kubejs\client_scripts\zz_essai_sons_g_2512.js")
  $md5 = @{ 'atheria_sons.js' = 'c9cbb7d7339a75a72e73de1106bd8e37'; 'zz_sonde_sons_2512.js' = 'a8a83d5ccbc1e46921b5ec695fc9d57b'; 'sounds.json' = '742a45c343624e9a29821eed5206d2ab'; 'zz_essai_sons_2512_serveur.js' = 'e53cbd8054af9152c65c774b52c3d3ae'; 'zz_essai_sons_g_2512.js' = '2cdb1bec06e176b782f7e7298039bdad'; 'zz_essai_sons_degats_2512.js' = '801c9e2b0a3cd55f25058c2fb58ef6a8' }
  foreach ($n in $md5.Keys) { $hm = (Get-FileHash "$E\$n" -Algorithm MD5).Hash.ToLower(); if ($hm -ne $md5[$n]) { throw "fichier d essai $n : md5 $hm au lieu de $($md5[$n])" } }
  foreach ($n in 'siege_debut', 'siege_repit', 'siege_action', 'siege_victoire', 'siege_defaite') { if (-not (Test-Path "$Mc\kubejs\assets\atheria\sounds\musique\siege\$n.ogg")) { throw "musique du siege absente de l instance : $n.ogg" } }
  if ($Nether -and -not (Test-Path "$E\atheria_dimensions.js")) { throw 'copie d essai de atheria_dimensions.js absente' }
  if ($JoueurNeuf) {
    if (-not (Test-Path "$D\candidat-1146-client\level-neuf.dat")) { throw 'level-neuf.dat absent' }
    $hl = (Get-FileHash "$Monde\level.dat" -Algorithm SHA256).Hash.ToLower(); if ($hl -ne 'd68ce3b4b45ffd01bc2e427f9d7ed78577d2226034cd72a8e9d5a57976633032') { L "level.dat du monde d essai a change depuis la copie sans joueur ($hl) : level-neuf.dat pose quand meme (l original est remis a la fin)" }
  }
  # essai refuse si l'instance n'est pas au pack publie 1.1.47 (jars dont les reglages 1.0.24, script des sons, musiques du rallye)
  L "jars maison de l instance : $(@(Get-ChildItem "$Mc\mods" -Filter 'atheria*.jar' | ForEach-Object { $_.Name }) -join ', ')"
  foreach ($n in 'SVMP3.7.3 1.16+.jar', 'atheria_hud-1.1.31.jar', 'atheria_correctifs-1.0.16.jar', 'atheria_accueil-1.0.15.jar', 'atheria_emotes-1.0.5.jar', 'atheria-maj.jar', 'atheria_reglages-1.0.24.jar') { if (-not (Test-Path -LiteralPath "$Mc\mods\$n")) { throw "instance pas a la version publiee 1.1.47 : $n absent" } }
  foreach ($n in 'atheria_hud-1.1.20.jar', 'atheria_correctifs-1.0.8.jar', 'atheria_accueil-1.0.12.jar', 'atheria_emotes-1.0.4.jar', 'atheria_correctifs-1.0.13.jar', 'atheria_accueil-1.0.14.jar', 'atheria_reglages-1.0.23.jar') { if (Test-Path -LiteralPath "$Mc\mods\$n") { throw "ancien jar encore present dans l instance : $n" } }
  $hs = (Get-FileHash "$Mc\kubejs\client_scripts\atheria_sons.js" -Algorithm SHA256).Hash.ToLower(); if ($hs -ne '22882223fc3b5c69e2f78f747d7ac82e4e44581dc4988c7dd1e79056d643fbed') { throw "atheria_sons.js de l instance n est pas celui du pack publie ($hs)" }
  $hc = (Get-FileHash "$Mc\mods\atheria_correctifs-1.0.16.jar" -Algorithm SHA256).Hash.ToLower(); if ($hc -ne 'e5589bcfd831d550ba2a9e51452eb853a648fc3493069ce8632bc29376842c22') { throw "correctifs 1.0.16 de l instance n est pas celui du pack publie ($hc)" }
  foreach ($n in 'rallye_course', 'rallye_boucle', 'rallye_fin') { if (-not (Test-Path "$Mc\kubejs\assets\atheria\sounds\musique\rallye\$n.ogg")) { throw "musique du rallye absente de l instance : $n.ogg" } }
  $hr = (Get-FileHash "$Mc\mods\atheria_reglages-1.0.24.jar" -Algorithm SHA256).Hash.ToLower(); if ($hr -ne '13f5e8064c958d114ed113272006519c885ca0762ca433c4594dd0bca12b5e4c') { throw "reglages 1.0.24 de l instance n est pas celui du pack publie ($hr)" }
  L "instance au pack publie 1.1.47 : jars (reglages 1.0.24 compris), script des sons et musiques du rallye verifies"
  Copy-Item "$Inst\instance.cfg" $cfgSauve
  # pas de packwiz avant le jeu pendant l'essai (il remettrait les fichiers du pack client) : remis a la fin avec instance.cfg
  $tC = [IO.File]::ReadAllText("$Inst\instance.cfg"); [IO.File]::WriteAllText("$Inst\instance.cfg", [regex]::Replace($tC, '(?m)^PreLaunchCommand=.*$', 'PreLaunchCommand='), $u8)
  foreach ($x in $dirs) { if (Test-Path "$Mc\$x") { Rename-Item "$Mc\$x" "$(Split-Path $x -Leaf).avant-2312" } else { New-Item -ItemType Directory "$Mc\$x.avant-2312" | Out-Null }; $faits += $x; Copy-Item "$Src\$x" "$Mc\$x" -Recurse }
  Copy-Item "$Rac\outils\test-beta\tests-pc-1213\outils\zz_essais_serveur.js" "$Mc\kubejs\server_scripts\zz_essais_serveur.js"
  Copy-Item "$D\zz_2312_serveur.js" "$Mc\kubejs\server_scripts\zz_2312_serveur.js"
  $nNuit = 0; Get-ChildItem $Nuit -Filter *.js | ForEach-Object { Copy-Item $_.FullName "$Mc\kubejs\server_scripts\$($_.Name)" -Force; $nNuit++ }
  Copy-Item "$E\zz_essai_sons_2512_serveur.js" "$Mc\kubejs\server_scripts\zz_essai_sons_2512_serveur.js"
  Copy-Item "$E\zz_essai_sons_degats_2512.js" "$Mc\kubejs\server_scripts\zz_essai_sons_degats_2512.js"
  if ($Nether) { Copy-Item "$E\atheria_dimensions.js" "$Mc\kubejs\server_scripts\atheria_dimensions.js" -Force; L 'copie d essai de atheria_dimensions.js posee (le Nether est accepte pour cet essai)' }
  foreach ($n in 'essai_sons_2512.json', 'essai_sons_cmd.json', 'essai_sons_g5.json') { if (Test-Path "$Mc\kubejs\$n") { throw "$n existe deja dans le jeu" } }
  $cx = if ($Connexion -eq 'aucun') { '' } else { $Connexion }   # « aucun » : rien n'est renvoye a la connexion (passe G, cas G5)
  [IO.File]::WriteAllText("$Mc\kubejs\essai_sons_2512.json", "{`"connexion`":`"$cx`",`"ticks`":$Ticks}", $u8); $poses += "$Mc\kubejs\essai_sons_2512.json"
  [IO.File]::WriteAllText("$Mc\kubejs\essai_sons_cmd.json", '{"id":0}', $u8); $poses += "$Mc\kubejs\essai_sons_cmd.json"
  [IO.File]::WriteAllText("$Mc\kubejs\essai_sons_g5.json", '{"id":0}', $u8); $poses += "$Mc\kubejs\essai_sons_g5.json"; $poses += "$Mc\kubejs\essai_sons_g5.json.tmp"; $poses += "$Mc\kubejs\essai_sons_cmd.json.tmp"
  L "script serveur d essai et fichiers essai_sons poses (connexion $Connexion, $Ticks ticks)"
  L "scripts de $Scripts poses par-dessus : $nNuit ; scripts serveur en tout : $(@(Get-ChildItem "$Mc\kubejs\server_scripts" -Filter *.js).Count)"
  [IO.File]::WriteAllText("$Mc\kubejs\config\zz_2312.json", "{`"ouverture`": $(if ($Ouverture) { 'true' } else { 'false' })}", $u8); $poses += "$Mc\kubejs\config\zz_2312.json"
  if ($JoueurNeuf) {
    # comme la remise a neuf de samedi : donnees des joueurs et de la saison mises de cote ; en solo le joueur est aussi dans level.dat
    New-Item -ItemType Directory -Force "$cote\data" | Out-Null
    foreach ($n in 'level.dat', 'level.dat_old', 'playerdata', 'stats', 'advancements', 'ftbquests', 'ftbteams', 'deaths', 'kubejs_persistent_data.nbt',
        'data\scoreboard.dat', 'data\hordes.dat', 'data\puffish_skills.dat', 'data\atheria_accueil.dat', 'data\openpartiesandclaims', 'data\lootr', 'data\sophisticatedbackpacks.dat', 'data\conditionalvideos.dat') {
      if (Test-Path "$Monde\$n") { Move-Item "$Monde\$n" "$cote\$n"; $mis += $n } }
    Copy-Item "$D\candidat-1146-client\level-neuf.dat" "$Monde\level.dat"
    L "joueur neuf : $($mis.Count) elements mis de cote ($($mis -join ', ')), level.dat sans joueur pose"
  }
  if (-not (Test-Path $lien)) { New-Item -ItemType Junction -Path $lien -Target "$D\monde" | Out-Null }
  L 'scripts poses, monde lie, jeu lance'
  try { $garde = Start-Job -ArgumentList "$env:FILE_PC_ARRET", $J -ScriptBlock { param($arret, $journal)
    while ($true) { Start-Sleep 15
      $g = @(Get-Process java, javaw -ErrorAction SilentlyContinue | Where-Object { $_.WorkingSet64 -gt 1.5GB })
      if ($g.Count -ge 2 -and $arret) { [IO.File]::WriteAllText($arret, 'un autre jeu a demarre'); "$(Get-Date -Format 'dd/MM HH:mm:ss') GARDE : un autre jeu a demarre (2 java de plus de 1,5 Go), essai arrete pour lui laisser la memoire" | Add-Content $journal -Encoding UTF8; break } } } } catch { L "garde non demarree : $_" }
  # garde du premier plan (regle de Mika du 06/12 : le jeu d'essai ne prend jamais sa souris ni son clavier). Le pilote rend deja la main
  # tout de suite si le jeu la prend ; si malgre cela la fenetre du jeu d'essai reste devant 3 s, l'essai est arrete (fichier d'arret de la file).
  try { $gardeFocus = Start-Job -ArgumentList "$env:FILE_PC_ARRET", $J, "$E\garde-premier-plan-$(Get-Date -Format HHmmss).txt" -ScriptBlock { param($arret, $journal, $suivi)
    Add-Type -TypeDefinition 'using System;using System.Runtime.InteropServices;public class WGF{[DllImport("user32.dll")]public static extern IntPtr GetForegroundWindow();[DllImport("user32.dll")]public static extern uint GetWindowThreadProcessId(IntPtr h,out uint p);}'
    $n = 0; $vus = 0; $suite = 0
    while ($true) { Start-Sleep -Milliseconds 1000
      try {
        $h = [WGF]::GetForegroundWindow(); $p = [uint32]0; [void][WGF]::GetWindowThreadProcessId($h, [ref]$p); $n++; $devant = $false
        $pr = Get-Process -Id $p -ErrorAction SilentlyContinue
        if ($pr -and $pr.ProcessName -match '^javaw?$') { $cl = (Get-CimInstance Win32_Process -Filter "ProcessId=$p" -Property CommandLine).CommandLine; if ($cl -match 'Atheria-test-beta') { $devant = $true } }
        if ($devant) { $vus++; $suite++; "$(Get-Date -Format 'dd/MM HH:mm:ss') GARDE DU PREMIER PLAN : la fenetre du jeu d essai est devant ($suite s de suite)" | Add-Content $journal -Encoding UTF8 } else { $suite = 0 }
        if ($n % 15 -eq 1 -or $devant) { [IO.File]::WriteAllText($suivi, "$(Get-Date -Format 'dd/MM HH:mm:ss') garde du premier plan : $n controles (1 par seconde), jeu d essai vu devant $vus fois") }
        if ($suite -ge 3 -and $arret) { [IO.File]::WriteAllText($arret, 'la fenetre du jeu d essai est restee au premier plan 3 s'); "$(Get-Date -Format 'dd/MM HH:mm:ss') GARDE DU PREMIER PLAN : essai arrete (le jeu ne doit jamais prendre la main de Mika)" | Add-Content $journal -Encoding UTF8; break }
      } catch { } } } } catch { L "garde du premier plan non demarree : $_" }
  # relais des ordres envoyes en direct : ce qui est deja dans le fichier au depart n'est pas rejoue
  $poses += "$Mc\kubejs\config\zz_ordres.json"   # si le relais le reecrit apres le rangement du pilote, il est range ici
  try { $relais = Start-Job -ArgumentList "$E\ordres-direct-sons.json", "$Mc\kubejs\config\zz_ordres.json", $J -ScriptBlock { param($src, $dst, $journal)
    $dern = ''; if (Test-Path $src) { try { $dern = [IO.File]::ReadAllText($src) } catch { } }
    while ($true) { Start-Sleep -Milliseconds 1000
      try {
        if (-not (Test-Path $src)) { continue }
        $t = [IO.File]::ReadAllText($src); if ($t -eq $dern -or $t.Length -lt 10) { continue }
        $o = $t | ConvertFrom-Json; if (-not $o.n) { continue }
        [IO.File]::WriteAllText($dst, $t, (New-Object Text.UTF8Encoding $false)); $dern = $t
        "$(Get-Date -Format 'dd/MM HH:mm:ss') RELAIS : ordre $($o.n) transmis au jeu ($(@($o.a).Count) actions)" | Add-Content $journal -Encoding UTF8
      } catch { } } } } catch { L "relais non demarre : $_" }
  # jeu presque muet : si le script des reglages imposes est dans l'instance, il remonterait le volume a 34 % au premier
  # instant : on le remplace, le temps de l'essai, par sa copie a 1 % (remis a la fin)
  $ft = @(); $plus = @(); $imp = 'kubejs\client_scripts\atheria_reglages_imposes.js'
  if (Test-Path "$Mc\$imp") {
    if (-not (Test-Path "$C\atheria_reglages_imposes.js")) { throw 'reglages imposes presents dans l instance et copie presque muette absente : le jeu ne serait pas muet' }
    $ft += "$C\atheria_reglages_imposes.js|$imp"; L 'reglages imposes presents dans l instance : copie a volume 1 % posee le temps de l essai'
  } else { L 'reglages imposes absents de l instance : le volume general reste a 0' }
  foreach ($p in $cli) { $ft += $p }; L "$($cli.Count) fichiers client d essai du son poses le temps de l essai"
  $sortiePy = "$E\pilote-sons-$Phase-$(Get-Date -Format HHmmss).txt"
  $pyP = Start-Process python -ArgumentList '-u', "`"$E\pilote_sons.py`"", $Phase -WindowStyle Hidden -PassThru -RedirectStandardOutput $sortiePy -RedirectStandardError "$sortiePy.err"; L "pilote du son lance (PID $($pyP.Id), sortie $(Split-Path $sortiePy -Leaf))"
  if ($ft.Count) { $plus = @('-FichierTest', ($ft -join ';')) }
  & powershell -NoProfile -ExecutionPolicy Bypass -File "$D\pilote-2312.ps1" -Mode partie -Instance Atheria-test-beta -MaxMin $MaxMin -Ordres $Ordres -JvmArgs 'Datheria.intro.solo=true -Datheria.relance=true' @plus *> "$E\pilote-sortie-$([IO.Path]::GetFileNameWithoutExtension($Ordres)).txt"
  L "pilote code $LASTEXITCODE"
} catch { L "ERREUR $_" } finally {
  if ($pyP -and -not $pyP.HasExited) { Stop-Process -Id $pyP.Id -Force -ErrorAction SilentlyContinue; L 'pilote du son arrete (il tournait encore)' }
  foreach ($jb in @($garde, $relais, $gardeFocus)) { if ($jb) { Stop-Job $jb -ErrorAction SilentlyContinue; Remove-Job $jb -Force -ErrorAction SilentlyContinue } }
  foreach ($x in $faits) { if (Test-Path "$Mc\$x") { Move-Item "$Mc\$x" "$R\$($x -replace '\\','-')" }; Rename-Item "$Mc\$x.avant-2312" (Split-Path $x -Leaf) }
  foreach ($p in $poses) { if (Test-Path $p) { Move-Item $p $R -Force } }
  if (Test-Path $lien) { [IO.Directory]::Delete($lien, $false) }   # le lien seulement, pas le monde
  if ($mis.Count) {
    # le monde d'essai retrouve son etat d'avant : les donnees creees par la partie sont rangees, celles d'origine remises
    try {
      $apres = "$R\monde-apres"; New-Item -ItemType Directory -Force "$apres\data" | Out-Null
      foreach ($n in $mis) { if (Test-Path "$Monde\$n") { Move-Item "$Monde\$n" "$apres\$n" }; Move-Item "$cote\$n" "$Monde\$n" }
      L "joueur neuf : monde d essai remis comme avant ($($mis.Count) elements), donnees de la partie rangees dans $apres"
    } catch { L "ERREUR remise du monde d essai : $_ (originaux dans $cote)" }
  }
  if (Test-Path $cfgSauve) { Copy-Item $cfgSauve "$Inst\instance.cfg" -Force }
  L "instance remise (ranges dans $R)"
}
