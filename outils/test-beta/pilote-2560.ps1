# 23/12 : copie de pilote.ps1 avec la fenetre du jeu en 2560x1440 (ecran de Mika) au lieu de 1920x1080, pour l'essai tout-en-un.
# Pilote du test beta (lance par la file PC, verrou "file").
#  -Mode installation : lancement jusqu'a l'ecran titre (instance Atheria-test-beta), mesures, fermeture.
#  -Mode partie       : partie du joueur-robot sur l'instance donnee (par defaut l'instance principale Atheria, demande de Mika 4/12),
#                       par phases (-Phases arrivee,hameau,quetes,annexes,pnj,situations,perf). Tout ce qui est pose est retire a la fin.
# Garde-fous : RAM libre (film coupe < 700 Mo, jeu ferme < 400 Mo pendant 30 s), GEL = 30 s sans signe de vie (pile des fils + capture,
# fermeture a 150 s), chargement muet 30 s (pile des fils, fermeture a 240 s), un seul ffmpeg a duree max, delai global, arret de la file.
param([ValidateSet('installation', 'partie', 'multi')][string]$Mode = 'partie', [int]$MaxMin = 60, [string]$Instance = 'Atheria', [string]$Phases = 'arrivee,hameau', [int]$XmxMo = 0, [string]$JarTest = '', [string]$JarCible = '', [string]$JvmArgs = '', [string]$Sans = '', [string]$SansMods = '', [string]$ScriptTest = '', [string]$Modrinth = '', [string]$MainDir = '', [string]$FichierTest = '', [string]$Serveur = '')
$ErrorActionPreference = 'Stop'
$Rac = 'C:\Users\El-Afdal\Desktop\Atheria Zombie Edition'; $Dir = "$Rac\outils\test-beta"
if ($Mode -eq 'installation') { $Instance = 'Atheria-test-beta' }
$Inst = "$Rac\instances\$Instance"; $Mc = "$Inst\minecraft"
# -Modrinth <dossier du profil> : meme essai, lance par Modrinth App (lien modrinth://launch/instance/<id>), reglages de lancement dans sa base
if ($Modrinth) { $Inst = "$env:APPDATA\ModrinthApp\profiles\$Modrinth"; $Mc = $Inst; $Instance = "Modrinth:$Modrinth" }
$LogCli = "$Mc\logs\latest.log"
$Prism = "$env:LOCALAPPDATA\Programs\PrismLauncher\prismlauncher.exe"; $FFexe = "$Rac\outils\ffmpeg\bin\ffmpeg.exe"; $Jcmd = 'C:\Program Files\Java\jdk-21\bin\jcmd.exe'
$Main = 'C:\Users\El-Afdal\AppData\Local\Temp\claude\s\056452569433\scratchpad\pr'
if ($MainDir) { $Main = $MainDir }  # -MainDir : scripts serveur d'un autre commit (exporte), ex. avant/apres un correctif
$Horo = Get-Date -Format 'yyyyMMdd-HHmmss'; $Sortie = "$Dir\passe-$Mode-$Horo"; New-Item -ItemType Directory -Force $Sortie, "$Sortie\films", "$Sortie\captures", "$Sortie\sauve", "$Sortie\retires" | Out-Null
$Jrn = "$Sortie\journal.txt"; $Csv = "$Sortie\memoire.csv"
function J($t) { $l = "$(Get-Date -Format HH:mm:ss) $t"; for ($k = 0; $k -lt 5; $k++) { try { Add-Content -Path $Jrn -Value $l -Encoding UTF8 -ErrorAction Stop; break } catch { Start-Sleep -Milliseconds 200 } }; $l }
function Libre { [int]((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory / 1KB) }
function LireTexte($f) { try { $fs = [IO.File]::Open($f, 'Open', 'Read', 'ReadWrite,Delete'); $sr = New-Object IO.StreamReader($fs); $tx = $sr.ReadToEnd(); $fs.Close(); $tx } catch { '' } }
Add-Type -TypeDefinition 'using System;using System.Runtime.InteropServices;public class WB{[StructLayout(LayoutKind.Sequential)]public struct RECT{public int L,T,R,B;}[DllImport("user32.dll")]public static extern bool GetClientRect(IntPtr h,out RECT r);[DllImport("user32.dll")]public static extern bool GetWindowRect(IntPtr h,out RECT r);[DllImport("user32.dll")]public static extern bool SetWindowPos(IntPtr h,IntPtr a,int x,int y,int w,int t,uint f);[DllImport("user32.dll")]public static extern bool SetProcessDPIAware();[DllImport("user32.dll")]public static extern IntPtr GetForegroundWindow();[DllImport("user32.dll")]public static extern bool SetForegroundWindow(IntPtr h);[DllImport("user32.dll")]public static extern bool IsIconic(IntPtr h);[DllImport("user32.dll")]public static extern bool ShowWindow(IntPtr h,int c);[DllImport("user32.dll")]public static extern bool PostMessage(IntPtr h,uint m,IntPtr w,IntPtr l);}'
[void][WB]::SetProcessDPIAware()
$script:avant = [IntPtr]::Zero; $script:t0 = Get-Date; $script:jeuPid = 0; $script:prismProc = $null; $script:ff = $null; $script:ffFin = $null; $script:ffNom = ''; $script:nPile = 0; $script:aides = @()
function NotreJeu {
  $ids = @($script:prismProc.Id); $tous = Get-CimInstance Win32_Process -Property ProcessId, ParentProcessId, Name, CreationDate, CommandLine
  for ($k = 0; $k -lt 5; $k++) { $ids += @($tous | Where-Object { $ids -contains $_.ParentProcessId -and $ids -notcontains $_.ProcessId } | ForEach-Object { $_.ProcessId }) }
  $nous = @($tous | Where-Object { $_.Name -match '^javaw?\.exe$' -and $ids -contains $_.ProcessId -and $_.CreationDate -ge $script:t0 })
  $script:aides = @($nous | Where-Object { $_.CommandLine -match 'installateur\.jar' })
  $nous | Where-Object { $_.CommandLine -notmatch 'installateur\.jar' } | Sort-Object CreationDate -Descending | Select-Object -First 1
}
Add-Type -TypeDefinition 'using System;using System.Runtime.InteropServices;public class WF{[StructLayout(LayoutKind.Sequential)]public struct L{public uint cb;public uint t;}[DllImport("user32.dll")]public static extern bool GetLastInputInfo(ref L l);[DllImport("kernel32.dll")]public static extern uint GetTickCount();[DllImport("user32.dll")]public static extern void keybd_event(byte k,byte s,uint f,UIntPtr e);public static uint Idle(){L l=new L();l.cb=8;GetLastInputInfo(ref l);return (GetTickCount()-l.t)/1000;}}'
Add-Type -TypeDefinition 'using System;using System.Runtime.InteropServices;public class WN{[DllImport("user32.dll",EntryPoint="GetWindowLongPtrW")]public static extern IntPtr Get(IntPtr h,int i);[DllImport("user32.dll",EntryPoint="SetWindowLongPtrW")]public static extern IntPtr Set(IntPtr h,int i,IntPtr v);[DllImport("user32.dll")]public static extern IntPtr GetShellWindow();[DllImport("user32.dll")]public static extern bool SetLayeredWindowAttributes(IntPtr h,uint k,byte a,uint f);public static void SansFocus(IntPtr h){long e=Get(h,-20).ToInt64();long v=e|0x08000000L|0x20L|0x80000L;if(v!=e){Set(h,-20,new IntPtr(v));SetLayeredWindowAttributes(h,0,255,2);}}}'
Add-Type -TypeDefinition 'using System;using System.Runtime.InteropServices;public class WG{[DllImport("user32.dll")]public static extern bool IsHungAppWindow(IntPtr h);[DllImport("user32.dll",CharSet=CharSet.Unicode)]public static extern IntPtr FindWindow(string c,string t);}'
function AuFond($h) {
  if (-not $h -or $h -eq [IntPtr]::Zero) { return }
  # -Sans agrandi : comme un joueur qui change la taille de la fenetre pendant « Loading mods » (retour beta 05/12) : une seule
  # fois, a 1600 x 900, puis on n'y touche plus. -Sans clics : clics postes au centre pendant les chargements + detection du fantome Windows.
  if ($Sans -match 'agrandi') {
    try { [WN]::SansFocus($h) } catch {}
    if (-not $script:agrandiFait) { $script:agrandiFait = $true; [void][WB]::SetWindowPos($h, [IntPtr]1, 0, 0, 1600, 900, 0x4010); J 'fenetre passee a 1600 x 900 une seule fois (comme un joueur pendant le chargement)' | Out-Null }
    if (-not $script:finChargement) {
      if (-not $script:dernImgA -or ((Get-Date) - $script:dernImgA).TotalSeconds -ge 15) { $script:dernImgA = Get-Date; $script:nImgA++; if ($script:nImgA -le 16) { Image $h ("taille_{0:00}" -f $script:nImgA) } }
      if ($Sans -match 'clics') {
        $rc = New-Object WB+RECT; [void][WB]::GetClientRect($h, [ref]$rc); $lp = [IntPtr]((([int]($rc.B / 2)) -shl 16) -bor [int]($rc.R / 2))
        [void][WB]::PostMessage($h, 0x201, [IntPtr]1, $lp); [void][WB]::PostMessage($h, 0x202, [IntPtr]0, $lp)
        $hung = [WG]::IsHungAppWindow($h); $gh = [WG]::FindWindow('Ghost', $null)
        if ($hung -or $gh -ne [IntPtr]::Zero) { $script:nHung++; if ($script:nHung -le 40) { J "CLIC pendant chargement : fenetre figee=$hung fantome Windows=$($gh -ne [IntPtr]::Zero)" | Out-Null } }
      }
    }
    return
  }
  if ([WB]::IsIconic($h)) { [void][WB]::ShowWindow($h, 4) }
  $fg = [WB]::GetForegroundWindow(); $a = New-Object WB+RECT; $b = New-Object WB+RECT; [void][WB]::GetClientRect($h, [ref]$a); [void][WB]::GetWindowRect($h, [ref]$b)
  $w = $b.R - $b.L; $t = $b.B - $b.T; if ($a.R -gt 0 -and ($a.R -ne 2560 -or $a.B -ne 1440)) { $w = 2560 + $w - $a.R; $t = 1440 + $t - $a.B }
  # -Sans fond : essai au premier plan, comme un joueur (fenetre devant et active), seulement si personne n'utilise le PC depuis 5 min
  if ($Sans -match 'fond') {
    if ([WF]::Idle() -ge 300 -or $script:devant) { if ([WB]::GetForegroundWindow() -ne $h) { if ([WB]::IsIconic($h)) { [void][WB]::ShowWindow($h, 9) }; [WF]::keybd_event(0x12, 0, 0, [UIntPtr]::Zero); [WF]::keybd_event(0x12, 0, 2, [UIntPtr]::Zero); [void][WB]::SetForegroundWindow($h); if (-not $script:devant) { J "fenetre du jeu mise au premier plan (PC inactif depuis $([WF]::Idle()) s)" | Out-Null }; $script:devant = $true } }
    [void][WB]::SetWindowPos($h, [IntPtr]0, 0, 0, $w, $t, 0x4010); return
  }
  # la fenetre du jeu ne doit jamais prendre le clavier ni la souris de Mika (retour du 05/12 : souris capturee pendant les essais) :
  # style « jamais active » (le jeu ne capture la souris que s'il est la fenetre active), et si elle l'est deja on rend la main
  # 06/12 (souris de Mika encore prise) : la fenetre devient aussi « traversable » (WS_EX_TRANSPARENT + LAYERED, opaque a 100 %) :
  # un clic de Mika dessus passe a la fenetre du dessous, le jeu ne recoit plus jamais la souris
  try { [WN]::SansFocus($h) } catch {}
  [void][WB]::SetWindowPos($h, [IntPtr]1, 0, 0, $w, $t, 0x4010)
  if ($fg -eq $h) { $cible = if ($script:avant -ne [IntPtr]::Zero) { $script:avant } else { [WN]::GetShellWindow() }; [WF]::keybd_event(0x12, 0, 0, [UIntPtr]::Zero); [WF]::keybd_event(0x12, 0, 2, [UIntPtr]::Zero); [void][WB]::SetForegroundWindow($cible); if (-not $script:rendu) { $script:rendu = $true; J 'le jeu avait pris la main : rendue a la fenetre precedente' | Out-Null } } else { $script:avant = $fg }
}
function FilmStop($raison) {
  if ($script:ff -and -not $script:ff.HasExited) { try { $script:ff.StandardInput.Write('q'); $script:ff.StandardInput.Flush() } catch {}; if (-not $script:ff.WaitForExit(20000)) { Stop-Process -Id $script:ff.Id -Force -EA SilentlyContinue } ; J "film $($script:ffNom) arrete ($raison)" | Out-Null }
  $script:ff = $null; $script:ffNom = ''
}
function FilmStart($nom, $s, $h) {
  FilmStop 'nouveau film'
  if ((Libre) -lt 330) { J "film $nom refuse : RAM libre $(Libre) Mo" | Out-Null; return }
  if (-not $h -or $h -eq [IntPtr]::Zero) { J "film $nom refuse : pas de fenetre" | Out-Null; return }
  $psi = New-Object Diagnostics.ProcessStartInfo; $psi.FileName = $FFexe
  $psi.Arguments = "-y -hide_banner -loglevel error -f lavfi -i `"gfxcapture=hwnd=$($h.ToInt64()):capture_cursor=0:max_framerate=60:width=-2:height=-2,hwdownload,format=bgra`" -c:v h264_nvenc -preset p5 -rc vbr -cq 24 -b:v 0 -pix_fmt yuv420p -t $s `"$Sortie\films\$nom.mp4`""
  $psi.UseShellExecute = $false; $psi.RedirectStandardInput = $true; $psi.RedirectStandardError = $true; $psi.CreateNoWindow = $true
  $script:ff = [Diagnostics.Process]::Start($psi); $null = $script:ff.StandardError.ReadToEndAsync(); $script:ffFin = (Get-Date).AddSeconds([int]$s + 20); $script:ffNom = $nom
  J "film $nom ($s s max) PID $($script:ff.Id)" | Out-Null
}
function Image($h, $nom) { if ($h -and $h -ne [IntPtr]::Zero) { try { $pi = Start-Process $FFexe -ArgumentList "-y -hide_banner -loglevel error -f lavfi -i `"gfxcapture=hwnd=$($h.ToInt64()):capture_cursor=0,hwdownload,format=bgra`" -frames:v 1 `"$Sortie\captures\$nom.png`"" -NoNewWindow -PassThru; if (-not $pi.WaitForExit(15000)) { Stop-Process -Id $pi.Id -Force } } catch {} } }
function Pile($nom) { $script:nPile++; if ($script:nPile -gt 20 -or -not $script:jeuPid) { return }; try { $pj = Start-Process $Jcmd -ArgumentList "$($script:jeuPid) Thread.print" -NoNewWindow -PassThru -RedirectStandardOutput "$Sortie\pile-$nom-$($script:nPile).txt"; if (-not $pj.WaitForExit(20000)) { Stop-Process -Id $pj.Id -Force } } catch { J "pile impossible : $_" | Out-Null } }

$resultat = 'en cours'; $jarsRemis = @(); $scriptsRemis = @(); $fichiersRemis = @(); $modsSans = @(); $poses = @(); $renommes = @(); $u8 = New-Object Text.UTF8Encoding $false
try {
  $srvQc = 0; if ($Serveur -and (Test-Path "$Dir\srv-copie-0612\pid.txt")) { $srvQc = [int](Get-Content "$Dir\srv-copie-0612\pid.txt") }  # serveur de la copie locale du controle qualite : attendu
  if (Get-Process java, javaw -EA SilentlyContinue | Where-Object { $_.WorkingSet64 -gt 1GB -and $_.Id -ne $srvQc }) { throw 'un java lourd tourne deja' }
  if ($Modrinth) { if (Get-Process "Modrinth App" -EA SilentlyContinue) { throw "Modrinth App est deja ouverte : essai annule (je ne la ferme pas)" }; $mrAvant = (& python -I "$Dir\modrinth_db.py" lire $Modrinth | Out-String).Trim(); [IO.File]::WriteAllText("$Sortie\sauve\modrinth-overrides.json", $mrAvant, (New-Object Text.UTF8Encoding($false))); $mrId = (& python -I "$Dir\modrinth_db.py" id $Modrinth | Out-String).Trim() }
  else { Copy-Item "$Inst\instance.cfg" "$Sortie\sauve\instance.cfg" }
  Copy-Item "$Mc\options.txt" "$Sortie\sauve\options.txt"; if (Test-Path "$Mc\atheria-maj.etat") { Copy-Item "$Mc\atheria-maj.etat" "$Sortie\sauve\atheria-maj.etat" }
  if ($Mode -eq 'partie') {
    foreach ($bak in "$Mc\kubejs\server_scripts.avant-test-beta", "$Mc\kubejs\data.avant-test-beta") { if (Test-Path $bak) { throw "instance pas propre : $bak existe (passe precedente interrompue)" } }
    # monde de test : copie de la carte avec un joueur neuf
    $W = "$Mc\saves\beta-test"
    if (-not (Test-Path $W)) { robocopy "$Rac\instances\Atheria-test-beta\minecraft\saves\beta-test" $W /E /XF session.lock /NFL /NDL /NJH /NJS /R:1 /W:1 | Out-Null; J "monde beta-test copie dans l'instance $Instance" | Out-Null }
    foreach ($d in 'playerdata', 'advancements', 'stats', 'ftbquests', 'ftbteams') { if ((Test-Path "$W\$d") -and $Phases -match 'arrivee') { Move-Item "$W\$d" "$Sortie\retires\monde-$d"; J "joueur neuf : $d du monde de test mis de cote" | Out-Null } }
    if ($Phases -match 'arrivee') { Copy-Item "$W\level.dat" "$Sortie\retires\level.dat.avant"; $rj = & python -I "$Dir\joueur_neuf.py" "$W\level.dat" 2>&1 | Out-String; J "level.dat : $($rj.Trim())" | Out-Null }
    # scripts et donnees serveur de main (depuis 1.1.31 ils ne sont plus envoyes aux joueurs) ; ce que l'instance avait est renomme puis remis
    foreach ($d in 'server_scripts', 'data') {
      if (Test-Path "$Mc\kubejs\$d") { Rename-Item "$Mc\kubejs\$d" "$d.avant-test-beta"; $renommes += $d }
      robocopy "$Main\kubejs\$d" "$Mc\kubejs\$d" /E /NFL /NDL /NJH /NJS /R:1 /W:1 | Out-Null; $poses += "$Mc\kubejs\$d"
    }
    foreach ($f in 'atheria_intro_video.js', 'atheria_ouverture.js', 'atheria_zoom_connexion.js') {
      $p = "$Mc\kubejs\server_scripts\$f"; $tx = [IO.File]::ReadAllText($p); $tx = $tx.Replace('/DedicatedServer/.test(', '/DedicatedServer|IntegratedServer/.test('); [IO.File]::WriteAllText($p, $tx, $u8)
    }
    Copy-Item "$Dir\zz_beta_a_donnees.js", "$Dir\zz_beta_serveur.js" "$Mc\kubejs\server_scripts"
    # la carte de l'ile a besoin du mod atheria-ile (cote serveur d'habitude) : pose le temps du test
    $Tb = "$Rac\instances\Atheria-test-beta\minecraft"
    if (-not (Test-Path "$Mc\mods\atheria-ile.jar")) { Copy-Item "$Tb\mods\atheria-ile.jar" "$Mc\mods\atheria-ile.jar"; $poses += "$Mc\mods\atheria-ile.jar" }
    if (-not (Test-Path "$Mc\config\atheria_ile")) { Copy-Item "$Tb\config\atheria_ile" "$Mc\config\atheria_ile" -Recurse; $poses += "$Mc\config\atheria_ile" }
    foreach ($f in 'zz_beta_a_donnees.js', 'zz_beta_client.js') { Copy-Item "$Dir\$f" "$Mc\kubejs\client_scripts\$f" -Force; $poses += "$Mc\kubejs\client_scripts\$f" }
    [IO.File]::WriteAllText("$Mc\kubejs\client_scripts\zz_beta_a_config.js", "var BETA_PHASES = ['" + (($Phases -split ',') -join "','") + "']`nvar BETA_SERVEUR = '$Serveur'`n", $u8); $poses += "$Mc\kubejs\client_scripts\zz_beta_a_config.js"
    J "pose : scripts et donnees serveur de main ($((Get-ChildItem "$Mc\kubejs\server_scripts" -Filter *.js).Count) scripts), robot, phases $Phases" | Out-Null
    $tO = [IO.File]::ReadAllText("$Mc\options.txt"); foreach ($kv in @('pauseOnLostFocus:false', 'fullscreen:false', 'soundCategory_master:0.0')) { $kk = $kv.Split(':')[0]; $tO = [regex]::Replace($tO, "(?m)^${kk}:[^\r\n]*", $kv) }; [IO.File]::WriteAllText("$Mc\options.txt", $tO, $u8)
    $kj = 0; foreach ($paire in ($JarTest -split ';')) { if (-not $paire) { continue }; $src = ($paire -split '\|')[0]; $cib = if ($paire -match '\|') { ($paire -split '\|')[1] } else { $JarCible }; Copy-Item "$Mc\mods\$cib" "$Sortie\sauve\$cib"; Copy-Item $src "$Mc\mods\$cib" -Force; $jarsRemis += $cib; J "jar de test pose a la place de $cib (sha1 $((Get-FileHash $src -Algorithm SHA1).Hash.Substring(0,8)))" | Out-Null }
    foreach ($paire in ($ScriptTest -split ';')) { if (-not $paire) { continue }; $src = ($paire -split '\|')[0]; $cib = ($paire -split '\|')[1]; Copy-Item "$Mc\kubejs\client_scripts\$cib" "$Sortie\sauve\cs-$cib"; Copy-Item $src "$Mc\kubejs\client_scripts\$cib" -Force; $scriptsRemis += $cib; J "script client de test pose a la place de $cib" | Out-Null }
    # -FichierTest "source|chemin relatif au profil;..." : n'importe quel fichier du profil (config, scripts) remplace le temps de l'essai, remis a la fin (un fichier qui n'existait pas est range dans la passe)
    $kf = 0; foreach ($paire in ($FichierTest -split ';')) { if (-not $paire) { continue }; $src = ($paire -split '\|')[0]; $rel = ($paire -split '\|')[1]; $kf++; $cible = Join-Path $Mc $rel; $exist = Test-Path $cible; if ($exist) { Copy-Item $cible "$Sortie\sauve\ft-$kf" }; New-Item -ItemType Directory -Force (Split-Path $cible) | Out-Null; Copy-Item $src $cible -Force; $fichiersRemis += [pscustomobject]@{ k = $kf; rel = $rel; existait = $exist }; J "fichier de test pose : $rel$(if (-not $exist) { ' (nouveau)' })" | Out-Null }
    # essais memoire : options Java en plus (instance.cfg est remis a la fin), shader coupe (iris.properties remis a la fin)
    if ($JvmArgs -and $JvmArgs[0] -ne '-') { $JvmArgs = '-' + $JvmArgs }  # le tiret initial est retire dans le travail : PowerShell le prendrait pour un parametre
    if ($Modrinth) { $la = @($JvmArgs -split ' ' | Where-Object { $_ }); $rm = (& python -I "$Dir\modrinth_db.py" essai $Modrinth $XmxMo @la | Out-String).Trim(); J "reglages Modrinth de l'essai : $rm" | Out-Null }
    elseif ($JvmArgs) { $tC = [IO.File]::ReadAllText("$Inst\instance.cfg"); $tC = [regex]::Replace($tC, '(?m)^OverrideJavaArgs=.*$', 'OverrideJavaArgs=true'); $tC = [regex]::Replace($tC, '(?m)^JvmArgs=.*$', "JvmArgs=$JvmArgs"); [IO.File]::WriteAllText("$Inst\instance.cfg", $tC, $u8); J "options Java de l'essai : $JvmArgs" | Out-Null }
    # -SansMods "debutA;debutB" : les jars dont le nom commence ainsi sont mis de cote le temps de l'essai (remis a la fin)
    foreach ($sm in ($SansMods -split ';')) { if (-not $sm) { continue }; foreach ($jm in @(Get-ChildItem "$Mc\mods" -Filter "$sm*.jar")) { New-Item -ItemType Directory -Force "$Sortie\sauve\mods-sans" | Out-Null; Move-Item $jm.FullName "$Sortie\sauve\mods-sans\$($jm.Name)"; $modsSans += $jm.Name; J "essai sans le mod $($jm.Name)" | Out-Null } }
    if ($Sans -match 'shader') { Copy-Item "$Mc\config\iris.properties" "$Sortie\sauve\iris.properties"; $tI = [IO.File]::ReadAllText("$Mc\config\iris.properties"); [IO.File]::WriteAllText("$Mc\config\iris.properties", ($tI -replace '(?m)^enableShaders=.*$', 'enableShaders=false'), $u8); J "essai sans shader" | Out-Null }
    if ($XmxMo -gt 0 -and -not $Modrinth) { $tC = [IO.File]::ReadAllText("$Inst\instance.cfg"); $tC = [regex]::Replace($tC, '(?m)^MaxMemAlloc=.*$', "MaxMemAlloc=$XmxMo"); [IO.File]::WriteAllText("$Inst\instance.cfg", $tC, $u8) }
  }
  if ($Mode -eq 'multi') {
    # connexion au vrai serveur : seul le petit script de mesure est pose (aucun robot, aucune commande)
    Copy-Item "$Dir\zz_beta_multi.js" "$Mc\kubejs\client_scripts\zz_beta_multi.js" -Force; $poses += "$Mc\kubejs\client_scripts\zz_beta_multi.js"
    # jars et scripts client de test aussi en mode multi (remis a la fin)
    foreach ($paire in ($JarTest -split ';')) { if (-not $paire) { continue }; $src = ($paire -split '\|')[0]; $cib = ($paire -split '\|')[1]; Copy-Item "$Mc\mods\$cib" "$Sortie\sauve\$cib"; Copy-Item $src "$Mc\mods\$cib" -Force; $jarsRemis += $cib; J "jar de test pose a la place de $cib (sha1 $((Get-FileHash $src -Algorithm SHA1).Hash.Substring(0,8)))" | Out-Null }
    foreach ($paire in ($ScriptTest -split ';')) { if (-not $paire) { continue }; $src = ($paire -split '\|')[0]; $cib = ($paire -split '\|')[1]; Copy-Item "$Mc\kubejs\client_scripts\$cib" "$Sortie\sauve\cs-$cib"; Copy-Item $src "$Mc\kubejs\client_scripts\$cib" -Force; $scriptsRemis += $cib; J "script client de test pose a la place de $cib" | Out-Null }
    $tO = [IO.File]::ReadAllText("$Mc\options.txt"); foreach ($kv in @('pauseOnLostFocus:false', 'fullscreen:false', 'soundCategory_master:0.0')) { $kk = $kv.Split(':')[0]; $tO = [regex]::Replace($tO, "(?m)^${kk}:[^\r\n]*", $kv) }; [IO.File]::WriteAllText("$Mc\options.txt", $tO, $u8)
    foreach ($sd in 'servers.dat', 'servers.dat_old') { if (Test-Path "$Mc\$sd") { Copy-Item "$Mc\$sd" "$Sortie\sauve\$sd" } }
  }
  "heure,ram_libre_mo,jeu_mo,film" | Set-Content $Csv -Encoding UTF8
  $script:t0 = Get-Date
  $args1 = @('--launch', $Instance, '--profile', 'MikaMsaa'); if ($Mode -eq 'partie') { $args1 += @('--world', 'beta-test') } elseif ($Mode -eq 'multi') { $args1 += @('--server', '91.197.6.18:28416') }
  if ($Modrinth) { $url = "modrinth://launch/instance/" + [uri]::EscapeDataString($mrId); if ($Mode -eq 'partie' -and -not $Serveur) { $url += '?singleplayer_world=beta-test' }; J "lien Modrinth : $url" | Out-Null; $script:prismProc = Start-Process "$env:LOCALAPPDATA\Modrinth App\Modrinth App.exe" -ArgumentList $url -PassThru }
  else { $script:prismProc = Start-Process $Prism -ArgumentList $args1 -PassThru }
  J "lancement $Mode sur $Instance (Prism PID $($script:prismProc.Id)), RAM libre $(Libre) Mo" | Out-Null
  $fin = $script:t0.AddMinutes($MaxMin); $lu = 0; $dernBeta = $null; $dernLog = Get-Date; $mortDepuis = $null; $basse = $null; $h = [IntPtr]::Zero; $dernCsv = Get-Date '2000-01-01'
  $jalons = @{}; $filmBas = $null; $aidesVues = @{}; $dernTas = Get-Date; $arme = $false; $gel = $false; $muet = $false; $tailleLog = -1
  while ((Get-Date) -lt $fin) {
    Start-Sleep -Milliseconds 500
    if ($env:FILE_PC_ARRET -and (Test-Path $env:FILE_PC_ARRET)) { throw 'arret demande par la file' }
    $j = NotreJeu
    if ($j) { if ($j.ProcessId -ne $script:jeuPid) { $script:jeuPid = $j.ProcessId; $dernLog = Get-Date; $dernBeta = $null; $arme = $false; J "jeu PID $($script:jeuPid) a $([int]((Get-Date)-$script:t0).TotalSeconds) s" | Out-Null }; $mortDepuis = $null }
    elseif ($script:jeuPid) { if (-not $mortDepuis) { $mortDepuis = Get-Date }; if (((Get-Date) - $mortDepuis).TotalSeconds -gt 90) { throw 'jeu ferme tout seul (crash ?)' } }
    # fenetre de l'installateur atheria-maj (question memoire, mise a jour) : notee, capturee ; la question memoire recoit « Continuer sans »
    foreach ($ai in $script:aides) {
      $ga = Get-Process -Id $ai.ProcessId -EA SilentlyContinue
      if ($ga -and $ga.MainWindowHandle -ne [IntPtr]::Zero -and -not $aidesVues[$ai.ProcessId]) {
        $aidesVues[$ai.ProcessId] = Get-Date; J "FENETRE installateur « $($ga.MainWindowTitle) » a $([int]((Get-Date)-$script:t0).TotalSeconds) s" | Out-Null
        Start-Sleep 2; Image $ga.MainWindowHandle "installateur-$($ai.ProcessId)"
        if ($ga.MainWindowTitle -match 'moire') {
          $rc = New-Object WB+RECT; [void][WB]::GetClientRect($ga.MainWindowHandle, [ref]$rc); $cx = [int]($rc.R * 0.542); $cy = [int]($rc.B * 0.911); $lp = [IntPtr](($cy -shl 16) -bor $cx)
          [void][WB]::PostMessage($ga.MainWindowHandle, 0x200, [IntPtr]0, $lp); Start-Sleep -Milliseconds 150
          [void][WB]::PostMessage($ga.MainWindowHandle, 0x201, [IntPtr]1, $lp); Start-Sleep -Milliseconds 80; [void][WB]::PostMessage($ga.MainWindowHandle, 0x202, [IntPtr]0, $lp)
          J "question memoire : clic sur « Continuer sans » ($cx,$cy sur $($rc.R)x$($rc.B))" | Out-Null
        }
      } elseif ($ga -and $ga.MainWindowTitle -match 'moire' -and $aidesVues[$ai.ProcessId] -and ((Get-Date) - $aidesVues[$ai.ProcessId]).TotalSeconds -gt 60 -and -not $aidesVues["x$($ai.ProcessId)"]) { $aidesVues["x$($ai.ProcessId)"] = 1; J "FENETRE installateur toujours ouverte apres 60 s : fermeture du processus" | Out-Null; Stop-Process -Id $ai.ProcessId -Force -EA SilentlyContinue }
    }
    $g = if ($script:jeuPid) { Get-Process -Id $script:jeuPid -EA SilentlyContinue } else { $null }
    if ($g) { $h = $g.MainWindowHandle; AuFond $h }
    $lib = Libre
    if (((Get-Date) - $dernCsv).TotalSeconds -ge 5) { $dernCsv = Get-Date; "$(Get-Date -Format HH:mm:ss),$lib,$(if($g){[int]($g.WorkingSet64/1MB)}else{0}),$($script:ffNom)" | Add-Content $Csv }
    if ($g -and ((Get-Date) - $dernTas).TotalSeconds -ge 60 -and $dernBeta) { $dernTas = Get-Date; try { $ti = & $Jcmd $script:jeuPid GC.heap_info 2>$null | Out-String; if ($ti -match 'used (\d+)K') { J "TAS utilise $([int]([long]$Matches[1] / 1024)) Mo ; processus $([int]($g.WorkingSet64/1MB)) Mo ; RAM libre $lib Mo" | Out-Null } } catch {} }
    if ($lib -lt 200 -and $script:ff) { if (-not $filmBas) { $filmBas = Get-Date } elseif (((Get-Date) - $filmBas).TotalSeconds -gt 6) { FilmStop "RAM libre $lib Mo depuis 6 s"; $filmBas = $null } } else { $filmBas = $null }
    if ($lib -lt 180) { if (-not $basse) { $basse = Get-Date; J "ALERTE RAM libre $lib Mo" | Out-Null }; if (((Get-Date) - $basse).TotalSeconds -gt 30) { throw "RAM libre sous 180 Mo pendant 30 s ($lib Mo)" } } else { $basse = $null }
    if ($script:ff -and ((Get-Date) -gt $script:ffFin)) { FilmStop 'duree max' }
    # journal du jeu
    $it = Get-Item $LogCli -EA SilentlyContinue
    if ($it -and $it.LastWriteTime -ge $script:t0) {
      if ($it.Length -ne $tailleLog) { $tailleLog = $it.Length; $dernLog = Get-Date; if ($muet) { $muet = $false; J 'chargement : le journal reprend' | Out-Null } }
      $tx = LireTexte $LogCli; if ($tx.Length -lt $lu) { $lu = 0 }; $nv = $tx.Substring($lu); $c = $nv.LastIndexOf("`n"); if ($c -lt 0) { $nv = '' } else { $nv = $nv.Substring(0, $c + 1); $lu += $c + 1 }
      foreach ($l in ($nv -split "`n")) {
        if (-not $l) { continue }
        $s = [int]((Get-Date) - $script:t0).TotalSeconds
        foreach ($jl in @(@('Sound engine started', 'moteur son (menu)'), @('Started DHLevel|joined the game', 'entree dans le monde'), @('Preparing spawn area|Preparing start region', 'chargement du monde'))) { if (-not $jalons[$jl[1]] -and $l -match $jl[0]) { $jalons[$jl[1]] = $s; J "JALON $($jl[1]) a $s s" | Out-Null } }
        if ($l -match '/(ERROR|FATAL)\]' -and $l -notmatch 'BETA') { Add-Content "$Sortie\erreurs.txt" $l.TrimEnd() }
        if ($l -notmatch '\[BETA\] (.*)$') { continue }
        $x = $Matches[1].Trim()
        if ($gel) { $gel = $false; J "GEL termine apres $([int]((Get-Date) - $dernBeta).TotalSeconds) s" | Out-Null }
        if ($x -match '^(coeur|etape) ') { $arme = $true }
        if ($arme) { $dernBeta = Get-Date }
        J "T+${s}s $x" | Out-Null
        if ($x -match '^FILM (\S+) (\d+)') { FilmStart $Matches[1] $Matches[2] $h }
        elseif ($x -match '^FILMFIN') { FilmStop 'fin demandee' }
        elseif ($x -match '^IMAGE (\S+)') { Image $h $Matches[1] }
        elseif ($x -match 'intro terminee|^RESUME') { $script:finChargement = $true; $dernBeta = Get-Date }
        elseif ($x -match '^PILES (\S+) (\d+)') { $script:nPile = 0; for ($kp = 0; $kp -lt [int]$Matches[2]; $kp++) { Pile $Matches[1]; Start-Sleep -Milliseconds 700 }; $dernBeta = Get-Date }
        elseif ($x -match '^JFR (\S+) (\d+)') { try { $pjf = Start-Process $Jcmd -ArgumentList "$($script:jeuPid) JFR.start name=$($Matches[1]) settings=default duration=$($Matches[2])s filename=C:\Users\El-Afdal\AppData\Local\Temp\claude\s\056452569433\scratchpad\jfr\$($Matches[1]).jfr" -NoNewWindow -PassThru -RedirectStandardOutput "$Sortie\jfr-$($Matches[1]).txt"; [void]$pjf.WaitForExit(20000); J "JFR $($Matches[1]) lance pour $($Matches[2]) s" | Out-Null } catch { J "JFR impossible : $_" | Out-Null } }
        elseif ($x -eq 'FIN') { $resultat = 'fini' }
      }
    }
    if ($resultat -eq 'fini') { break }
    if ($Mode -eq 'installation' -and $jalons['moteur son (menu)']) {
      if (-not $script:menuVu) { $script:menuVu = Get-Date }
      if (((Get-Date) - $script:menuVu).TotalSeconds -gt 40) { Image $h 'ecran-titre'; $resultat = 'menu atteint'; break }
    }
    # GEL en jeu : 30 s sans signe de vie du robot (il ecrit toutes les 10 s)
    if ($dernBeta -and ((Get-Date) - $dernBeta).TotalSeconds -gt 30) {
      if (-not $gel) { $gel = $true; J "GEL : jeu muet depuis 30 s (un joueur quitterait) -> pile des fils + capture" | Out-Null; Pile 'gel'; Image $h "gel-$($script:nPile)" }
      if (((Get-Date) - $dernBeta).TotalSeconds -gt 150) { Pile 'gel-fin'; throw 'jeu fige depuis 150 s' }
    }
    # chargement muet : le journal n'avance plus (avant l'entree dans le monde)
    if (-not $dernBeta -and $script:jeuPid -and ((Get-Date) - $dernLog).TotalSeconds -gt 30) {
      if (-not $muet) { $muet = $true; J "CHARGEMENT MUET depuis 30 s a $([int]((Get-Date)-$script:t0).TotalSeconds) s -> pile des fils + capture" | Out-Null; Pile 'chargement'; Image $h "chargement-muet-$($script:nPile)" }
      if (((Get-Date) - $dernLog).TotalSeconds -gt 240) { Pile 'chargement-fin'; throw 'chargement fige depuis 240 s' }
    }
  }
  if ($resultat -eq 'en cours') { $resultat = 'delai global depasse' }
} catch { $resultat = "ERREUR $_"; J "ERREUR $_" | Out-Null } finally {
  FilmStop 'fin du pilote'
  $g = if ($script:jeuPid) { Get-Process -Id $script:jeuPid -EA SilentlyContinue } else { $null }
  if ($g) { [void]$g.CloseMainWindow(); if (-not $g.WaitForExit(90000)) { Stop-Process -Id $g.Id -Force; J 'jeu tue apres 90 s' | Out-Null } else { J 'jeu quitte proprement' | Out-Null } }
  if ($script:prismProc -and -not $script:prismProc.HasExited) { Stop-Process -Id $script:prismProc.Id -EA SilentlyContinue }
  Start-Sleep 2
  # remise de l'instance : rien n'est supprime, ce qui a ete pose part dans retires\, ce qui existait reprend son nom
  foreach ($p in $poses) { if (Test-Path $p) { try { Move-Item $p "$Sortie\retires\$((Split-Path (Split-Path $p -Parent) -Leaf))-$(Split-Path $p -Leaf)" -Force } catch { J "REMISE KO $p : $_" | Out-Null } } }
  foreach ($d in $renommes) { if (-not (Test-Path "$Mc\kubejs\$d")) { Rename-Item "$Mc\kubejs\$d.avant-test-beta" $d } else { J "REMISE KO : $d encore present" | Out-Null } }
  if (Test-Path "$Sortie\sauve\atheria-maj.etat") { Copy-Item "$Mc\atheria-maj.etat" "$Sortie\atheria-maj.etat.apres" -EA SilentlyContinue; Copy-Item "$Sortie\sauve\atheria-maj.etat" "$Mc\atheria-maj.etat" -Force }
  foreach ($ms in $modsSans) { if (Test-Path "$Sortie\sauve\mods-sans\$ms") { Move-Item "$Sortie\sauve\mods-sans\$ms" "$Mc\mods\$ms" -Force; J "mod remis : $ms" | Out-Null } }
  foreach ($fr in $fichiersRemis) { $cible = Join-Path $Mc $fr.rel; if ($fr.existait) { Copy-Item "$Sortie\sauve\ft-$($fr.k)" $cible -Force; J "fichier d'origine remis : $($fr.rel)" | Out-Null } elseif (Test-Path $cible) { Move-Item $cible "$Sortie\sauve\ft-$($fr.k)-pose-$(Split-Path $cible -Leaf)" -Force; J "fichier de test retire (range dans la passe) : $($fr.rel)" | Out-Null } }
  foreach ($sr in $scriptsRemis) { Copy-Item "$Sortie\sauve\cs-$sr" "$Mc\kubejs\client_scripts\$sr" -Force; J "script client d'origine remis : $sr" | Out-Null }
  foreach ($jr in $jarsRemis) { $hf = (Get-FileHash "$Mc\mods\$jr" -Algorithm SHA1).Hash.Substring(0,8); Copy-Item "$Sortie\sauve\$jr" "$Mc\mods\$jr" -Force; J "jar d'origine remis : $jr (le jar en place a la fin avait le sha1 $hf)" | Out-Null }
  if ($Modrinth -and (Test-Path "$Sortie\sauve\modrinth-overrides.json")) { for ($k = 0; $k -lt 20 -and (Get-Process "Modrinth App" -EA SilentlyContinue); $k++) { Start-Sleep 1 }; $rr = (& python -I "$Dir\modrinth_db.py" ecrire $Modrinth "$Sortie\sauve\modrinth-overrides.json" 2>&1 | Out-String).Trim(); J "reglages Modrinth remis : $rr" | Out-Null }
  if (Test-Path "$Sortie\sauve\instance.cfg") { Copy-Item "$Sortie\sauve\instance.cfg" "$Inst\instance.cfg" -Force }
  if (Test-Path "$Sortie\sauve\iris.properties") { Copy-Item "$Sortie\sauve\iris.properties" "$Mc\config\iris.properties" -Force }
  foreach ($sd in 'servers.dat', 'servers.dat_old') { if (Test-Path "$Sortie\sauve\$sd") { Copy-Item "$Sortie\sauve\$sd" "$Mc\$sd" -Force } }
  if ($Mode -ne 'installation' -and (Test-Path "$Sortie\sauve\options.txt")) { Copy-Item "$Mc\options.txt" "$Sortie\options-apres.txt" -EA SilentlyContinue; Copy-Item "$Sortie\sauve\options.txt" "$Mc\options.txt" -Force }
  Get-ChildItem "$Mc\screenshots\beta_*.png" -EA SilentlyContinue | Move-Item -Destination "$Sortie\captures" -Force
  Copy-Item $LogCli "$Sortie\latest.log" -EA SilentlyContinue
  Copy-Item "$Mc\logs\kubejs\*.log" $Sortie -EA SilentlyContinue
  J "RESULTAT $resultat ; jalons $(($jalons.GetEnumerator() | Sort-Object Value | ForEach-Object { "$($_.Key)=$($_.Value)s" }) -join ', ')" | Out-Null
  J 'FIN_PILOTE' | Out-Null
}
if ($resultat -in 'fini', 'menu atteint') { exit 0 } else { exit 1 }
