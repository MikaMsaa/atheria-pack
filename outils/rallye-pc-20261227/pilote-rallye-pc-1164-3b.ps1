# SERIE DU 31/12 : conduite 1.1.4 (jeu et serveur), HUD 1.1.90, robot 1.1.3, scripts 1163-retours. L instance doit etre en 1.1.64 et y revient a la fin.
# -Course 1 robot au volant, 2 jusqu au point 6200, 3 spectateur, 4 passager ; -Main pose robot-essai\main.txt (frein a main dans les virages).
# COURSE 5 (30/12) : fichiers de la mise a jour 1.1.63 (vehicules 12.1, conduite 1.1.3, HUD 1.1.78, garde 1.0.9, scripts-serveur-1163), 8 min de course, vue exterieure. -ScriptsF : scripts serie-f a la place.
# COURSE 4 (29/12) : copie du pilote course 3 ; conduite 1.1.2 (jeu et serveur), scripts serie-d, saut de 400 points a 6 min.
# COURSE 3 (29/12 soir) : copie du pilote 1162, conduite et robot 1.1.1, garde 1.0.7 et sentinelle 1.1.1 sur le serveur seulement, scripts serie-b, 5 faux joueurs.
# SERIE DU 29/12 (1.1.62) : copie du pilote 1161. Course 1 = le robot conduit la voiture 1 ; course 2 = le robot passager tire. HUD de n importe quel numero, conduite et robot poses puis ranges, -Robot <ping>.
# VERSION EN LIGNE 1.1.60 (27/12 nuit) : l'instance doit deja etre en 1.1.60, aucun jar n'est remplace ; le serveur de la passe prend les scripts du vrai serveur de ce soir (kubejs-serveur-1160.zip) + les 3 scripts d'essai.
# VARIANTE SERVEUR A PART (27/12 soir) : le jeu se connecte a un serveur local monte pour la passe, au lieu d'un monde solo (en solo, la vue lointaine garde 12 fois plus de troncons et la memoire du jeu se remplit).
# 27/12 : une course de rallye entiere a 12 voitures (joueur dans la voiture 1, pilote automatique, 11 faux joueurs) avec l'ecran de course du HUD 1.1.42. Images regulieres, images par seconde, decor a pleine vitesse, compte a rebours de fin. Son coupe.
# Pose les fichiers PAS ENCORE PUBLIES (HUD 1.1.42, vehicules 10.2, mod du banc pour les faux joueurs, scripts serveur du banc avec le lot rallye), puis remet l'instance a l'identique (MD5 verifies).
# Methode = pilote-aeronefs-v4.ps1 du fil vehicules (lui-meme pilote-fps-2712-f3.ps1) : Prism, monde solo monde-test, fenetre hors ecran sans focus, jamais de clavier ni de souris.
# Rien n'est supprime : ce que la passe ajoute est range dans passes\, le reste est remis.
param([string]$Instance = 'Atheria-test-beta', [string]$Serie = 'serie-1164-course1', [int]$MaxMin = 40, [int]$Largeur = 1920, [int]$Hauteur = 1080, [string]$Reglages = '', [string]$Phares = '', [string]$Hud = "$PSScriptRoot\essai-serie-20261231\atheria_hud-1.1.90.jar", [string]$CorrectifsSrv = "$PSScriptRoot\essai-long-d\atheria_correctifs-1.0.26.jar", [int]$SrvXmx = 3000, [string]$JvmPlus = '', [switch]$Zgc, [switch]$SansImages, [string]$ScriptsPlus = "$PSScriptRoot\essai-serie-20261231\scripts-banc", [switch]$Shaders, [switch]$Titre, [switch]$ShadersJoueur, [int]$RamMin = 6000, [int]$RamAttenteMin = 0, [string]$Robot = '', [int]$Course = 1, [switch]$Main)
$O = $PSScriptRoot; $DS = "$O\essai-serie-20261229"; $D4 = "$O\essai-serie-20261231"; $R = Split-Path (Split-Path $O -Parent) -Parent; $I = "$R\instances\$Instance"; $M = "$I\minecraft"
$Pas = "$O\passes\$Serie-$(Get-Date -Format yyyyMMdd-HHmmss)"; $B = "$Pas\avant"; $MONDE = 'rallye-test'; $MT = "$R\outils\remise-jour1-20261226\monde-test"
New-Item -ItemType Directory -Force "$B\mods" | Out-Null
function J($t) { $l = "$(Get-Date -Format HH:mm:ss) $t"; Add-Content "$O\journal-$Serie.txt" $l -Encoding UTF8; $l }
Add-Type -TypeDefinition 'using System;using System.Runtime.InteropServices;public class Wr{[StructLayout(LayoutKind.Sequential)]public struct RECT{public int L,T,R,B;}[DllImport("user32.dll")]public static extern bool GetClientRect(IntPtr h,out RECT r);[DllImport("user32.dll")]public static extern bool GetWindowRect(IntPtr h,out RECT r);[DllImport("user32.dll")]public static extern bool MoveWindow(IntPtr h,int x,int y,int w,int t,bool p);[DllImport("user32.dll")]public static extern bool SetProcessDPIAware();[DllImport("user32.dll",EntryPoint="GetWindowLongPtrW")]public static extern IntPtr Get(IntPtr h,int i);[DllImport("user32.dll",EntryPoint="SetWindowLongPtrW")]public static extern IntPtr Set(IntPtr h,int i,IntPtr v);[DllImport("user32.dll")]public static extern bool SetLayeredWindowAttributes(IntPtr h,uint k,byte a,uint f);public static void SansFocus(IntPtr h){long e=Get(h,-20).ToInt64();long v=e|0x08000000L;if(v!=e)Set(h,-20,new IntPtr(v));}}'
[void][Wr]::SetProcessDPIAware()
function Jeu { $d = @($script:pp.Id); $all = Get-CimInstance Win32_Process; for ($k = 0; $k -lt 4; $k++) { $d += @($all | ? { $d -contains $_.ParentProcessId -and $d -notcontains $_.ProcessId } | % { $_.ProcessId }) }; $all | ? { $_.Name -match '^javaw?\.exe$' -and $d -contains $_.ProcessId -and $_.CreationDate -ge $script:t0 } | sort CreationDate -desc | select -First 1 }
function Taille($id) { $h = (Get-Process -Id $id -ea SilentlyContinue).MainWindowHandle; if (-not $h -or $h -eq 0) { return }; try { [Wr]::SansFocus($h) } catch {}; $a = New-Object Wr+RECT; $b = New-Object Wr+RECT; [void][Wr]::GetClientRect($h, [ref]$a); if ($a.R -ne $Largeur -or $a.B -ne $Hauteur) { [void][Wr]::GetWindowRect($h, [ref]$b); [void][Wr]::MoveWindow($h, -5000, -5000, $Largeur + ($b.R - $b.L) - $a.R, $Hauteur + ($b.B - $b.T) - $a.B, $true); [void][Wr]::GetClientRect($h, [ref]$a); J "fenetre $($a.R)x$($a.B)" } }
function Lire($p) { try { $f = [IO.File]::Open($p, 'Open', 'Read', 'ReadWrite,Delete'); $s = New-Object IO.StreamReader($f); $t = $s.ReadToEnd(); $s.Close(); $t } catch { '' } }
function Ecrire($p, $t) { [IO.File]::WriteAllText($p, $t, (New-Object Text.UTF8Encoding $false)) }
function Arret { $env:FILE_PC_ARRET -and (Test-Path $env:FILE_PC_ARRET) }
function Md5($f) { if (Test-Path -LiteralPath $f) { (Get-FileHash -LiteralPath $f -Algorithm MD5).Hash.ToLower() } else { 'absent' } }
function Libre { [int]((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory / 1024) }

# --- garde-fous avant de toucher a quoi que ce soit ---
if (Get-Process javaw, java -ea SilentlyContinue | ? { $_.WorkingSet64 -gt 1GB }) { J 'ERREUR un gros java tourne deja'; exit 3 }
if (Get-Process prismlauncher -ea SilentlyContinue) { J 'ERREUR Prism deja ouvert'; exit 3 }
if (-not (Test-Path "$MT\level.dat")) { J 'ERREUR monde-test absent'; exit 3 }

$S = "$Pas\serveur"; $LIB = "$R\outils\test-beta\srv-copie-0612\libraries"; $srv = $null
$java = 'C:\Program Files\Java\jdk-21\bin\java.exe'; if (-not (Test-Path $java)) { $java = (Get-Command java.exe -ea SilentlyContinue).Source }
if (-not $java) { J 'ERREUR java absent pour le serveur'; exit 3 }
if (-not (Test-Path "$LIB\net\neoforged\neoforge\21.1.265\win_args.txt")) { J 'ERREUR bibliotheques du serveur absentes'; exit 3 }
if (-not (Test-Path "$D4\mods-serveur-1164.txt")) { J 'ERREUR mods-serveur.txt absent'; exit 3 }
if (Get-NetTCPConnection -LocalPort 25590 -State Listen -ea SilentlyContinue) { J 'ERREUR port 25590 deja pris'; exit 3 }
function Lien($p) { if ((Test-Path $p) -and ((Get-Item $p -Force).Attributes -band [IO.FileAttributes]::ReparsePoint)) { [IO.Directory]::Delete($p, $false) } }
$fond = "$O\arriere-plan-fps.ps1"
$zipK = "$D4\kubejs-serveur-1163-retours.zip"; $zipF = "$DS\course5\kubejs-serveur-1162-serie-f.zip"
foreach ($x in @($zipK, 'cb6501185190177cb048be3ea4a2efce'), @($zipF, '13e41c2c027db55c249ab6a3c85432ec')) { if ((Md5 $x[0]) -ne $x[1]) { J "ERREUR absent ou abime : $($x[0])"; exit 3 } }
# nom dans l instance = fichier d origine, md5
$lot = [ordered]@{ 'mods\atheria_banc-1.0.0.jar' = @("$O\pose\mods\atheria_banc-1.0.0.jar", '93103d8706334cde592f8097ee9486dd'); 'mods\atheria_conduite-1.1.4.jar' = @("$D4\atheria_conduite-1.1.4.jar", 'c416127b687d2e3ee0779c22a10690cd'); 'mods\atheria_robot_essai-1.1.3.jar' = @("$D4\atheria_robot_essai-1.1.3.jar", 'a22611d85b9e9da7995f87cf01d93cb3'); 'kubejs\client_scripts\zz_ral_pc.js' = @("$D4\pose-jeu-3b\zz_ral_pc.js", '045978af74d4be9292c3a2a47b9c2f4a'); 'mods\banc_fps.jar' = @("$O\pose\mods\banc_fps.jar", '67c1b158d78ab7fdce957aa536cdac5e') }; if (-not $Titre) { $lot.Remove('mods\banc_fps.jar') }
foreach ($n in $lot.Keys) { if ((Md5 $lot[$n][0]) -ne $lot[$n][1]) { J "ERREUR $n absent ou abime : $(Md5 $lot[$n][0])"; exit 3 } }
if ((Md5 $Hud) -ne '3657e00801a814aca52d645f9d8f3027') { J "ERREUR HUD abime : $(Md5 $Hud)"; exit 3 }
foreach ($f in $fond, "$I\instance.cfg", "$M\options.txt") { if (-not (Test-Path $f)) { J "ERREUR absent : $f"; exit 3 } }
$anciens = @(Get-ChildItem "$M\mods" -Filter 'atheria-vehicules-*.jar') + @(Get-ChildItem "$M\mods" -Filter 'atheria_hud-*.jar') + @(Get-ChildItem "$M\mods" -Filter 'atheria_reglages-*.jar'); if ($anciens.Count -ne 3 -or $anciens[0].Name -ne 'atheria-vehicules-12.1.jar' -or $anciens[1].Name -ne 'atheria_hud-1.1.78.1.jar' -or $anciens[2].Name -ne 'atheria_reglages-1.0.39.jar' -or (Md5 "$M\mods\atheria_conduite-1.1.3.jar") -ne 'e277537debc8060b218ae11df8a88312') { J "ERREUR l instance n est pas en 1.1.64 : $($anciens.Name -join ', ')"; exit 3 }
$hudAvant = $anciens[1].Name; $modsAvant = @{}; Get-ChildItem "$M\mods" -File | % { $modsAvant[$_.Name] = Md5 $_.FullName }
if ((Test-Path "$M\kubejs\vpc") -or (Test-Path "$M\kubejs\client_scripts\zz_ral_pc.js") -or (Test-Path "$M\mods\atheria_banc-1.0.0.jar") -or (Test-Path "$M\mods\atheria_robot_essai-1.1.3.jar") -or (Test-Path "$M\mods\atheria_conduite-1.1.4.jar") -or (Test-Path "$M\robot-essai")) { J 'ERREUR restes d une passe precedente'; exit 3 }
if ([IO.File]::ReadAllText("$I\instance.cfg") -notmatch 'atheria\.relance=true') { J 'ERREUR l instance ne coupe pas la relance du jeu'; exit 3 }
foreach ($f in $Reglages, $Phares, $Hud, $CorrectifsSrv, $ScriptsPlus) { if ($f -and -not (Test-Path $f)) { J "ERREUR absent : $f"; exit 3 } }
if ($Robot -ne '') { $JvmPlus = ("$JvmPlus -Drobot.ping=$Robot").Trim() }
if ($Zgc) { $JvmPlus = '-XX:+UseZGC -XX:+ZGenerational' }
# -RamAttenteMin : attendre jusqu a ce nombre de minutes que la memoire libre remonte, pour comparer deux passes sur un PC au calme
$libre = Libre; $finAttente = (Get-Date).AddMinutes($RamAttenteMin); while ($libre -lt $RamMin -and (Get-Date) -lt $finAttente) { Start-Sleep 30; $libre = Libre }
if ($libre -lt $RamMin) { J "ERREUR memoire libre trop basse : $libre Mo (il en faut $RamMin)"; exit 3 }

$aRemettre = @('banc.cmd', 'config\mtscraftingoverrides.json', 'config\mtsconfig.json', 'config\mtsconfigclient.json', 'config\iris.properties', 'options.txt', 'config\DistantHorizons.toml', 'config\atheria_reglages.json', 'config\sodium-options.json', 'config\dynamic_fps.json', 'shaderpacks\ComplementaryUnbound_r5.9.3.zip.txt')
$neufs = @($lot.Keys | ? { -not (Test-Path "$M\$_") })
foreach ($f in $aRemettre) { if (Test-Path "$M\$f") { Copy-Item "$M\$f" "$B\$(($f -replace '\\','__')).avant" -Force } }
Copy-Item "$I\instance.cfg" "$B\instance.cfg.avant"
$arretLe = $null; $motifErreur = '/(ERROR|FATAL)\].*(rallye|[^a-z]ral[A-Z]|rmts|RALLYE|atheria_carte|conduite|zz_|Error loading KubeJS)|/WARN\].*Atheria rallye.*(Error|Exception|absent)'
$packAvant = Md5 "$M\packwiz.json"; $smi = $null; $suivi = $null; $pose = $false
J "sauvegarde faite ; RAM libre $libre Mo ; $($anciens.Name -join ', ') ; $(([IO.File]::ReadAllText("$I\instance.cfg") -split "`n" | ? { $_ -match '^(MaxMemAlloc|JvmArgs)=' }) -join ' | ' -replace "`r", '')"
try {
  $pose = $true; New-Item -ItemType Directory "$M\kubejs\vpc" | Out-Null
  foreach ($n in $lot.Keys) { Copy-Item $lot[$n][0] "$M\$n" -Force; if ((Md5 "$M\$n") -ne $lot[$n][1]) { throw "mal pose : $n" } }; Ecrire "$M\kubejs\vpc\rallye.json" "{`"essai`":`"serie-1164`",`"course`":$Course}"; J "$($lot.Count) fichiers du lot poses"
  if ($SansImages) { Ecrire "$M\kubejs\vpc\sans-images.txt" '1' }
  # jar de reglages a l essai : l ancien va dans la passe, il revient a la fin
  if ($Reglages) { Move-Item "$M\mods\atheria_reglages-1.0.36.jar" "$B\atheria_reglages-1.0.36.jar"; Copy-Item $Reglages "$M\mods\$(Split-Path $Reglages -Leaf)"; J "reglages a l essai : $(Split-Path $Reglages -Leaf) $(Md5 $Reglages)" }
  Move-Item "$M\mods\atheria_conduite-1.1.3.jar" "$B\atheria_conduite-1.1.3.jar"; J "conduite a l essai : 1.1.4 $(Md5 "$M\mods\atheria_conduite-1.1.4.jar")"
  if ($Main) { New-Item -ItemType Directory -Force "$M\robot-essai" | Out-Null; Ecrire "$M\robot-essai\main.txt" ''; J 'robot : main.txt pose (frein a main dans les virages)' }
  if ($Hud) { Move-Item "$M\mods\$hudAvant" "$B\$hudAvant"; Copy-Item $Hud "$M\mods\$(Split-Path $Hud -Leaf)"; J "HUD a l essai : $(Split-Path $Hud -Leaf) $(Md5 $Hud)" }
  Ecrire "$I\instance.cfg" ([regex]::Replace([IO.File]::ReadAllText("$I\instance.cfg"), '(?m)^PreLaunchCommand=[^\r\n]*', 'PreLaunchCommand='))
  # profil du jeu (Java Flight Recorder) pour voir ce qui limite les images par seconde ; fichier range dans la passe a la fin
  Ecrire "$I\instance.cfg" ([regex]::Replace([IO.File]::ReadAllText("$I\instance.cfg"), '(?m)^JvmArgs="([^"\r\n]*)"', 'JvmArgs="$1 -XX:StartFlightRecording=filename=vpc-jeu.jfr,settings=profile,dumponexit=true,jdk.NativeMethodSample#period=2ms -XX:+SafepointTimeout -XX:SafepointTimeoutDelay=100 -Xlog:safepoint=info:file=vpc-arrets.log' + $(if ($JvmPlus) { " $JvmPlus" }) + '"'))
  if ($JvmPlus) { J "options Java en plus : $JvmPlus" }
  # memoire libre, pages lues du disque et temps de lecture du disque, 1 fois par seconde (classes CIM : les noms de typeperf changent avec la langue de Windows)
  $suivi = Start-Process powershell -WindowStyle Hidden -PassThru -ArgumentList '-NoProfile', '-Command', "while (1) { `$m = Get-CimInstance Win32_PerfFormattedData_PerfOS_Memory; `$d = Get-CimInstance Win32_PerfFormattedData_PerfDisk_PhysicalDisk -Filter 'Name=''_Total'''; Add-Content -LiteralPath '$Pas\memoire-disque.csv' ((Get-Date -Format HH:mm:ss) + ';' + `$m.AvailableMBytes + ';' + `$m.PagesInputPersec + ';' + `$d.AvgDisksecPerRead + ';' + `$d.DiskReadBytesPersec); Start-Sleep -Milliseconds 800 }"
  if ([IO.File]::ReadAllText("$I\instance.cfg") -notmatch 'StartFlightRecording') { J 'profil non pose (JvmArgs introuvable)' }
  Ecrire "$M\config\iris.properties" ([IO.File]::ReadAllText("$M\config\iris.properties") -replace '(?m)^enableShaders=[^\r\n]*', "enableShaders=$(if ($Shaders) { 'true' } else { 'false' })")
  # reglage que le mod donne a un joueur de ce PC (MEDIUM, sans ombre des voitures ni des personnages) : le pilote coupe le mode automatique, donc on l'ecrit a la main
  if ($ShadersJoueur) { $sp = "$M\shaderpacks\ComplementaryUnbound_r5.9.3.zip.txt"; Ecrire $sp (([IO.File]::ReadAllText($sp)).TrimEnd() + "`nshadowDistance=128.0`nBLOCK_REFLECT_QUALITY=1`nLIGHTSHAFT_QUALI_DEFINE=1`nENTITY_SHADOW=-1`n"); J 'shaders : reglage joueur pose (4 lignes)' }
  if (Test-Path "$M\config\atheria_reglages.json") { Ecrire "$M\config\atheria_reglages.json" ([IO.File]::ReadAllText("$M\config\atheria_reglages.json") -replace '"auto"\s*:\s*true', '"auto": false') }
  $t = [IO.File]::ReadAllText("$M\options.txt")
  foreach ($kv in 'pauseOnLostFocus:false', 'fullscreen:false', 'soundCategory_master:0.0', 'enableVsync:false') { $k = $kv.Split(':')[0]; $t = [regex]::Replace($t, "(?m)^${k}:[^\r\n]*", $kv) }
  Ecrire "$M\options.txt" $t
  # --- le serveur a part : monte dans le dossier de la passe a partir de l'instance (memes mods que le jeu, en liens physiques : aucune place prise)
  $noms = @(Get-Content "$D4\mods-serveur-1164.txt" | ? { $_ }); New-Item -ItemType Directory -Force "$S\mods", "$S\kubejs" | Out-Null; $nb = 0
  foreach ($f in Get-ChildItem "$M\mods" -Filter '*.jar') { $tige = ($f.BaseName.ToLower() -split '[-_+ ]v?\d', 2)[0]; if ($noms -contains $tige -and $tige -notin 'atheria_garde', 'atheria_sentinelle' -and $f.Name -notmatch 'Celestials-2-Shaders' -and -not ($CorrectifsSrv -and $tige -eq 'atheria_correctifs')) { cmd /c mklink /H "$S\mods\$($f.Name)" "$($f.FullName)" | Out-Null; if (-not (Test-Path -LiteralPath "$S\mods\$($f.Name)")) { Copy-Item -LiteralPath $f.FullName "$S\mods\" }; $nb++ } }
  foreach ($x in @('atheria_garde-1.0.9.jar', '76358cfe92f9ab3bba4db75039dc8293'), @('atheria_sentinelle-1.1.1.jar', 'ac423ce31f6ba50d999ff3c8591e5467')) { Copy-Item "$DS\$(if ($x[0] -like '*garde*') { 'course5' } else { 'course3' })\$($x[0])" "$S\mods\"; if ((Md5 "$S\mods\$($x[0])") -ne $x[1]) { throw "abime : $($x[0])" }; $nb++; J "serveur : $($x[0])" }
  if ($CorrectifsSrv) { Copy-Item $CorrectifsSrv "$S\mods\"; $nb++; J "correctifs du serveur a l essai : $(Split-Path $CorrectifsSrv -Leaf) $(Md5 $CorrectifsSrv)" }
  robocopy "$M\config" "$S\config" /E /XD atheria_hud /NFL /NDL /NJH /NJS /R:1 /W:1 | Out-Null; robocopy "$M\kubejs" "$S\kubejs" /E /XD vpc assets client_scripts server_scripts /NFL /NDL /NJH /NJS /R:1 /W:1 | Out-Null; Expand-Archive -LiteralPath $zipK -DestinationPath $S -Force; $tf = "$Pas\serie-f"; Expand-Archive -LiteralPath $zipF -DestinationPath $tf -Force; if (-not (Test-Path "$S\kubejs\data\atheria_arene")) { Copy-Item "$tf\kubejs\data\atheria_arene" "$S\kubejs\data\" -Recurse }; J "scripts du serveur : 1163-retours, $((Get-ChildItem "$S\kubejs\server_scripts" -File).Count) fichiers (data et startup de l instance 1.1.64, atheria_arene de serie-f)"; if ($ScriptsPlus) { Copy-Item "$ScriptsPlus\*.js" "$S\kubejs\server_scripts\" -Force; J "scripts serveur d essai : $((Get-ChildItem "$ScriptsPlus\*.js").Count) fichiers de $ScriptsPlus" }; if ($Phares) { Copy-Item $Phares "$S\kubejs\server_scripts\atheria_phares.js" -Force; J "phares a l essai : $(Md5 $Phares)" }; if (Test-Path "$M\tacz") { robocopy "$M\tacz" "$S\tacz" /E /NFL /NDL /NJH /NJS /R:1 /W:1 | Out-Null }
  if (Test-Path "$M\defaultconfigs") { robocopy "$M\defaultconfigs" "$S\defaultconfigs" /E /NFL /NDL /NJH /NJS /R:1 /W:1 | Out-Null }
  cmd /c mklink /J "$S\world" "$MT" | Out-Null; cmd /c mklink /J "$S\libraries" "$LIB" | Out-Null; cmd /c mklink /J "$S\kubejs\vpc" "$M\kubejs\vpc" | Out-Null
  if (-not (Test-Path "$S\world\level.dat") -or -not (Test-Path "$S\kubejs\vpc\rallye.json")) { throw 'liens du serveur rates' }
  Ecrire "$S\eula.txt" "eula=true`n"; Ecrire "$S\user_jvm_args.txt" "-Xmx$($SrvXmx)M`n-Xms1000M`n-XX:StartFlightRecording=filename=serveur.jfr,dumponexit=true,maxsize=400m`n"
  Ecrire "$S\server.properties" "server-port=25590`nonline-mode=false`nlevel-name=world`nview-distance=8`nsimulation-distance=6`nmax-tick-time=-1`nspawn-protection=0`ndifficulty=peaceful`nmax-players=40`nallow-flight=true`nenable-command-block=true`nwhite-list=false`nserver-ip=127.0.0.1`nmotd=essai rallye`n"
  Ecrire "$S\kubejs\server_scripts\zz_op.js" "// essai PC seulement : le joueur de l'essai peut lancer les commandes de la passe`nPlayerEvents.loggedIn(e => { e.server.runCommandSilent('op ' + e.player.username) })`n"
  Ecrire "$S\vide.txt" ''
  $srv = Start-Process $java -WorkingDirectory $S -WindowStyle Hidden -PassThru -RedirectStandardInput "$S\vide.txt" -RedirectStandardOutput "$Pas\serveur-console.txt" -RedirectStandardError "$Pas\serveur-erreurs.txt" -ArgumentList '@user_jvm_args.txt', '@libraries/net/neoforged/neoforge/21.1.265/win_args.txt', 'nogui'
  try { $srv.PriorityClass = 'BelowNormal' } catch { J "priorite du serveur : $_" }   # le jeu passe avant le serveur de l'essai (a 19:52 le serveur prenait 8 a 11 coeurs et le jeu 2)
  J "serveur lance (PID $($srv.Id)), $nb mods relies sur $($noms.Count) attendus, $(@(Get-ChildItem "$S\kubejs\server_scripts" -File).Count) scripts"
  $pret = $false; for ($k = 0; $k -lt 160 -and -not $pret; $k++) { Start-Sleep 3; if (Arret) { throw 'arret demande par la file' }; if ($srv.HasExited) { throw "serveur ferme pendant son demarrage : $((Lire "$Pas\serveur-console.txt") -split "`n" | select -Last 6)" }; $pret = (Lire "$Pas\serveur-console.txt") -match 'Done \(' }
  if (-not $pret) { throw 'serveur pas pret en 8 min' }; $srv.Refresh(); J "serveur pret en $([int]((Get-Date) - $srv.StartTime).TotalSeconds) s, $([int]($srv.WorkingSet64/1MB)) Mo ; RAM libre $(Libre) Mo"
  $ko = @((Lire "$Pas\serveur-console.txt") -split "`n" | ? { $_ -cmatch $motifErreur }); if ($ko.Count) { $ko | select -First 8 | % { J ('ERREUR RALLYE ' + $_.Trim()) }; throw 'erreur de script du rallye au demarrage du serveur' }
  $script:t0 = Get-Date; J "lancement sur $Instance"
  # entree depuis l ecran titre (banc_fps.jar du fil des mods) : le jeu part sans adresse, attend l ecran titre puis rejoint
  if ($Titre) { Ecrire "$M\banc.cmd" "titre`nrejoindre 127.0.0.1:25590`n"; $script:pp = Start-Process "$env:LOCALAPPDATA\Programs\PrismLauncher\prismlauncher.exe" -ArgumentList '--launch', $Instance, '--profile', 'MikaMsaa' -PassThru } else {
  $script:pp = Start-Process "$env:LOCALAPPDATA\Programs\PrismLauncher\prismlauncher.exe" -ArgumentList '--launch', $Instance, '--server', '127.0.0.1:25590', '--profile', 'MikaMsaa' -PassThru }
  $bg = Start-Process conhost.exe -ArgumentList '--headless', 'powershell.exe', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', "`"$fond`"", $PID -PassThru
  try { $smi = Start-Process "$env:SystemRoot\System32\nvidia-smi.exe" -ArgumentList '--query-gpu=timestamp,utilization.gpu,clocks.gr,power.draw,temperature.gpu,memory.used', '--format=csv,noheader,nounits', '-l', '1' -RedirectStandardOutput "$Pas\carte.csv" -WindowStyle Hidden -PassThru } catch { J "nvidia-smi : $_" }
  try {
    $fin = (Get-Date).AddMinutes($MaxMin); $vu = 0; $lus = 0; $fini = $false; $enJeu = $false; $proc = $null; $dernierCpu = Get-Date
    while ((Get-Date) -lt $fin -and -not $fini) {
      Start-Sleep 3; if (Arret) { throw 'arret demande par la file' }
      if ((Test-Path "$M\logs\latest.log") -and (Get-Item "$M\logs\latest.log").LastWriteTime -gt $script:t0) {
        $l = @((Lire "$M\logs\latest.log") -split "`n" | ? { $_ -match '\[VPC\]' }); if ($l.Count -lt $lus) { $lus = 0 }
        for (; $lus -lt $l.Count; $lus++) { J ($l[$lus] -replace '^.*?\[(VPC)\]', '[$1]').Trim() }
        if ($l -match '\[VPC\] pret') { $enJeu = $true }
        if ($l -match '\[VPC\] (FINI|ERREUR)') { $fini = $true }
      }
      # premiere erreur de script du rallye : arret propre demande au script du client (live stop, puis stop du serveur), coupure au bout de 90 s
      if (-not $arretLe) { $bad = @((Lire "$Pas\serveur-console.txt") -split "`n" | ? { $_ -cmatch $motifErreur -and $_ -notmatch 'vide sur la carte' }); if ($bad.Count) { $arretLe = Get-Date; Ecrire "$M\kubejs\vpc\arret.txt" '1'; $bad | select -First 5 | % { J ('ERREUR RALLYE ' + $_.Trim()) } } elseif (Test-Path "$M\kubejs\vpc\arret.txt") { $arretLe = Get-Date } }
      if ($arretLe -and ((Get-Date) - $arretLe).TotalSeconds -gt 90 -and -not $fini) { throw 'arret apres une erreur du rallye' }
      if ($srv.HasExited -and -not $fini) { Start-Sleep 5; if ((Lire "$M\logs\latest.log") -match '\[VPC\] FINI') { $fini = $true; J 'course finie, serveur arrete' } else { throw 'serveur ferme pendant la passe' } }
      if (-not $proc) { $j = Jeu; if ($j) { $vu = $j.ProcessId; $proc = Get-Process -Id $vu; J "jeu PID $vu" } } elseif ($proc.HasExited) { throw 'jeu ferme' }
      if ($proc -and -not $enJeu) { Taille $vu }
      if ($proc -and $enJeu -and ((Get-Date) - $dernierCpu).TotalSeconds -ge 10) { $dernierCpu = Get-Date; $proc.Refresh(); $fr = try { (Get-CimInstance Win32_PerfFormattedData_Counters_ProcessorInformation -Filter "Name='_Total'" -ea Stop).PercentProcessorPerformance } catch { '' }; Add-Content "$Pas\processeur.csv" "$(Get-Date -Format HH:mm:ss);$([math]::Round($proc.TotalProcessorTime.TotalSeconds,1));$([int]($proc.WorkingSet64/1MB));$fr;$(if ($srv -and -not $srv.HasExited) { $srv.Refresh(); "$([math]::Round($srv.TotalProcessorTime.TotalSeconds,1));$([int]($srv.WorkingSet64/1MB))" })" }
    }
    if (-not $fini) { throw "pas fini en $MaxMin min" }
  } catch { J "ERREUR passe : $_" } finally {
    if ($proc -and -not $proc.HasExited) { [void]$proc.CloseMainWindow(); if (-not $proc.WaitForExit(120000)) { Stop-Process -Id $proc.Id -Force; J 'java arrete (le notre)' } else { J 'jeu quitte proprement' } }
    if ($srv -and -not $srv.HasExited) { if (-not $srv.WaitForExit(90000)) { Stop-Process -Id $srv.Id -Force; J 'serveur arrete (le notre)' } else { J 'serveur arrete proprement' } }
    $ts = Lire "$S\logs\latest.log"; if ($ts) { Ecrire "$Pas\serveur-latest.log" $ts; J "serveur : $(@($ts -split "`n" | ? { $_ -match "Can't keep up" }).Count) lignes de retard, $(@($ts -split "`n" | ? { $_ -match 'KubeJS' -and $_ -match '/ERROR\]' }).Count) erreurs de script" }
    foreach ($p in $pp, $bg, $smi) { if ($p -and -not $p.HasExited) { Stop-Process -Id $p.Id -ea SilentlyContinue } }
    $t = Lire "$M\logs\latest.log"; Ecrire "$Pas\latest.log" $t; $er = @($t -split "`n" | ? { $_ -match 'MTSERROR|atheria_hud|fr\.atheria\.hud|atheriavh|KubeJS' -and $_ -match '/(ERROR|WARN)\]' }); J "lignes d erreur ou d avertissement vehicules, interface, scripts : $($er.Count)"; $er | select -First 20 | % { J ('LOG ' + $_.Trim()) }
    if ($suivi -and -not $suivi.HasExited) { Stop-Process -Id $suivi.Id -Force }
    if (Test-Path "$M\vpc-arrets.log") { Move-Item "$M\vpc-arrets.log" "$Pas\arrets.log" -Force }
    if (Test-Path "$M\vpc-jeu.jfr") { Move-Item "$M\vpc-jeu.jfr" "$Pas\jeu.jfr" -Force; J "profil : $([int]((Get-Item "$Pas\jeu.jfr").Length/1MB)) Mo" }
    Get-ChildItem "$M\screenshots" -Filter 'vpc_*.png' -ea SilentlyContinue | ? { $_.LastWriteTime -ge $script:t0 } | % { Move-Item $_.FullName "$Pas\$($_.Name)" -Force }
  }
} catch { J "ERREUR $_" } finally {
  if ($suivi -and -not $suivi.HasExited) { Stop-Process -Id $suivi.Id -Force }
  Start-Sleep 5
  if ($srv -and -not $srv.HasExited) { Stop-Process -Id $srv.Id -Force; J 'serveur arrete (le notre)'; Start-Sleep 3 }
  foreach ($l in "$S\kubejs\vpc", "$S\world", "$S\libraries") { Lien $l }; if ((Test-Path "$S\world") -or (Test-Path "$S\libraries")) { J 'ATTENTION un lien du serveur est reste' } else { J 'liens du serveur retires' }
  $aRanger = @("$M\kubejs\vpc") + @(if ($pose) { $neufs | ? { $_ -notlike 'kubejs\vpc*' } | % { "$M\$_" } })
  foreach ($f in $aRanger) { for ($k = 0; $k -lt 20 -and (Test-Path $f); $k++) { try { Move-Item $f "$Pas\$($f.Substring($M.Length + 1) -replace '\\', '__')" -ErrorAction Stop } catch { Start-Sleep 3 } }; if (Test-Path $f) { J "ERREUR : $f n a pas pu etre range" } }
  # lien seulement (jonction) : Directory.Delete sans recursion retire le lien, jamais le contenu de monde-test
  if (Test-Path "$M\saves\$MONDE") { if ((Get-Item "$M\saves\$MONDE" -Force).Attributes -band [IO.FileAttributes]::ReparsePoint) { [IO.Directory]::Delete("$M\saves\$MONDE", $false); J 'lien du monde retire' } else { J "ATTENTION saves\$MONDE n'est pas un lien, laisse en place" } }
  if ($Reglages -and (Test-Path "$B\atheria_reglages-1.0.36.jar")) { $e = "$M\mods\$(Split-Path $Reglages -Leaf)"; if (Test-Path $e) { Move-Item $e "$Pas\" -Force }; Move-Item "$B\atheria_reglages-1.0.36.jar" "$M\mods\atheria_reglages-1.0.36.jar" }
  if (Test-Path "$B\atheria_conduite-1.1.3.jar") { Move-Item "$B\atheria_conduite-1.1.3.jar" "$M\mods\atheria_conduite-1.1.3.jar" }
  if ($Hud -and (Test-Path "$B\$hudAvant")) { $e = "$M\mods\$(Split-Path $Hud -Leaf)"; if (Test-Path $e) { Move-Item $e "$Pas\" -Force }; Move-Item "$B\$hudAvant" "$M\mods\$hudAvant" }
  $ok = $true; foreach ($f in $aRemettre) { $av = "$B\$(($f -replace '\\','__')).avant"; if (Test-Path $av) { Copy-Item $av "$M\$f" -Force; if ((Md5 "$M\$f") -ne (Md5 $av)) { $ok = $false } } }
  Copy-Item "$B\instance.cfg.avant" "$I\instance.cfg" -Force; if ((Md5 "$I\instance.cfg") -ne (Md5 "$B\instance.cfg.avant")) { $ok = $false }
  if (Test-Path "$M\robot-essai") { Move-Item "$M\robot-essai" "$Pas\robot-essai" }
  $ecarts = @(); $la = @(Get-ChildItem "$M\mods" -File); foreach ($f in $la) { if ($modsAvant[$f.Name] -ne (Md5 $f.FullName)) { $ecarts += $f.Name } }; foreach ($n in $modsAvant.Keys) { if ($la.Name -notcontains $n) { $ecarts += "manque $n" } }; J "mods : $($la.Count) fichiers, ecarts : $($ecarts.Count) $($ecarts -join ', ')"
  J "INSTANCE_REMISE identique=$ok ; pack inchange=$((Md5 "$M\packwiz.json") -eq $packAvant) ; $(@($anciens | ? { Test-Path "$M\mods\$($_.Name)" }).Count) jars d origine sur 3 ; restes $(@($neufs | ? { Test-Path "$M\$_" }).Count)"
  J "FIN_RALLYE $(@(Get-ChildItem $Pas -Filter 'vpc_*.png').Count) images dans $Pas"
}
exit 0
