# 27/12, 2e passe : le jeu choisit seul ses reglages (ecran titre, calibrage en pleine attaque, 3 tours). Base : la 1re passe, ce que gagnent les corrections de fluidite (atheria_reglages 1.0.27, PAS publie) sur un vrai PC. UN lancement de l'instance de test :
# la meme attaque de nuit avec et sans les corrections, les niveaux du shader, un profil du jeu, 6 images. Les commandes sont dans le plan (lues dans le jeu par banc_fps).
# Methode = outils\ambiance-20261226\pilote-ambiance-v6.ps1 : Prism --world, monde solo monde-test, fenetre hors ecran sans focus, jamais de clavier ni de souris, son coupe.
# Rien n'est supprime : ce que la passe ajoute est range dans passes\, le reste est remis.
param([string]$Instance = 'Atheria-test-beta', [string]$Serie = 'f2', [int]$MaxMin = 38, [int]$Largeur = 1920, [int]$Hauteur = 1080)
$O = $PSScriptRoot; $R = Split-Path (Split-Path (Split-Path $O -Parent) -Parent) -Parent; $I = "$R\instances\$Instance"; $M = "$I\minecraft"
$Pas = "$O\passes\$Serie-$(Get-Date -Format yyyyMMdd-HHmmss)"; $B = "$Pas\avant"; $MONDE = 'fps-test'; $MT = "$R\outils\remise-jour1-20261226\monde-test"
New-Item -ItemType Directory -Force "$B\mods" | Out-Null
function J($t) { $l = "$(Get-Date -Format HH:mm:ss) $t"; Add-Content "$O\journal-$Serie.txt" $l -Encoding UTF8; $l }
Add-Type -TypeDefinition 'using System;using System.Runtime.InteropServices;public class Wr{[StructLayout(LayoutKind.Sequential)]public struct RECT{public int L,T,R,B;}[DllImport("user32.dll")]public static extern bool GetClientRect(IntPtr h,out RECT r);[DllImport("user32.dll")]public static extern bool GetWindowRect(IntPtr h,out RECT r);[DllImport("user32.dll")]public static extern bool MoveWindow(IntPtr h,int x,int y,int w,int t,bool p);[DllImport("user32.dll")]public static extern bool SetProcessDPIAware();[DllImport("user32.dll",EntryPoint="GetWindowLongPtrW")]public static extern IntPtr Get(IntPtr h,int i);[DllImport("user32.dll",EntryPoint="SetWindowLongPtrW")]public static extern IntPtr Set(IntPtr h,int i,IntPtr v);[DllImport("user32.dll")]public static extern bool SetLayeredWindowAttributes(IntPtr h,uint k,byte a,uint f);public static void SansFocus(IntPtr h){long e=Get(h,-20).ToInt64();long v=e|0x08000000L|0x20L|0x80000L;if(v!=e){Set(h,-20,new IntPtr(v));SetLayeredWindowAttributes(h,0,255,2);}}}'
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
if (Test-Path "$M\saves\$MONDE") { J "ERREUR saves\$MONDE existe deja (passe precedente non remise ?)"; exit 3 }
$ss = "$M\kubejs\server_scripts"; $ssA = "$ss.avant-fps"
if ((Test-Path $ssA) -or -not (Test-Path $ss)) { J 'ERREUR kubejs\server_scripts deja mis de cote (passe interrompue ?)'; exit 3 }
$plan = "$O\banc-$Serie.cmd"; $fond = "$R\outils\remise-jour1-20261226\captures-outils\arriere-plan-remise.ps1"
$lot = [ordered]@{ 'atheria_reglages-1.0.27.jar' = 'cb88a31a672a112303d79bfd3c23311a'; 'banc_fps-f2.jar' = '226f758130447c50ca1cce1ccb827005'; 'atheria_portage.js' = 'a8085029acd585ee1e7ffd591fc350f6' }
foreach ($n in $lot.Keys) { if ((Md5 "$O\$n") -ne $lot[$n]) { J "ERREUR $n absent ou abime : $(Md5 "$O\$n")"; exit 3 } }
foreach ($f in $plan, $fond, "$I\instance.cfg", "$M\options.txt") { if (-not (Test-Path $f)) { J "ERREUR absent : $f"; exit 3 } }
$anciens = @(Get-ChildItem "$M\mods" -Filter 'atheria_reglages-*.jar'); if ($anciens.Count -ne 1) { J "ERREUR atheria_reglages : $($anciens.Count) fichiers dans mods"; exit 3 }
if (@(Get-ChildItem "$M\mods" -Filter 'banc_fps*').Count -or (Test-Path "$M\banc.cmd") -or (Test-Path "$M\banc.csv")) { J 'ERREUR restes d une passe precedente'; exit 3 }
if ([IO.File]::ReadAllText("$I\instance.cfg") -notmatch 'atheria\.relance=true') { J 'ERREUR l instance ne coupe pas la relance du jeu'; exit 3 }
$ssN = @(Get-ChildItem $ss -Recurse -File).Count; $libre = Libre; if ($libre -lt 5500) { J "ERREUR memoire libre trop basse : $libre Mo"; exit 3 }

$js = "$M\kubejs\client_scripts\atheria_portage.js"; $jsPublie = (Md5 $js) -eq 'e21bc599b73037bded7d16f71c6b5ffd'
$aRemettre = @('config\iris.properties', 'options.txt', 'config\DistantHorizons.toml', 'config\atheria_reglages.json', 'config\sodium-options.json', 'config\dynamic_fps.json', 'shaderpacks\ComplementaryUnbound_r5.9.3.zip.txt', 'kubejs\client_scripts\atheria_portage.js')
foreach ($f in $aRemettre) { if (Test-Path "$M\$f") { Copy-Item "$M\$f" "$B\$(($f -replace '\\','__')).avant" -Force } }
Copy-Item "$I\instance.cfg" "$B\instance.cfg.avant"
$packAvant = Md5 "$M\packwiz.json"; $smi = $null; $pose = $false
J "sauvegarde faite ; RAM libre $libre Mo ; $($anciens[0].Name) ; script de portage publie : $jsPublie ; $(([IO.File]::ReadAllText("$I\instance.cfg") -split "`n" | ? { $_ -match '^(MaxMemAlloc|JvmArgs)=' }) -join ' | ' -replace "`r", '')"
try {
  cmd /c mklink /J "$M\saves\$MONDE" "$MT" | Out-Null
  if (-not (Test-Path "$M\saves\$MONDE\level.dat")) { throw 'lien du monde rate' }
  Rename-Item $ss (Split-Path $ssA -Leaf); New-Item -ItemType Directory $ss | Out-Null; J "server_scripts mis de cote ($ssN fichiers)"
  $pose = $true; Move-Item $anciens[0].FullName "$B\mods\"
  Copy-Item "$O\atheria_reglages-1.0.27.jar", "$O\banc_fps-f2.jar" "$M\mods\"; if ($jsPublie) { Copy-Item "$O\atheria_portage.js" $js -Force }; Copy-Item $plan "$M\banc.cmd"
  Ecrire "$I\instance.cfg" ([regex]::Replace([IO.File]::ReadAllText("$I\instance.cfg"), '(?m)^PreLaunchCommand=[^\r\n]*', 'PreLaunchCommand='))
  Ecrire "$M\config\iris.properties" ([IO.File]::ReadAllText("$M\config\iris.properties") -replace '(?m)^enableShaders=[^\r\n]*', 'enableShaders=true')
  # f2 : les reglages automatiques restent allumes, c'est ce qu'on essaie
  $t = [IO.File]::ReadAllText("$M\options.txt")
  foreach ($kv in 'pauseOnLostFocus:false', 'fullscreen:false', 'soundCategory_master:0.0', 'enableVsync:false') { $k = $kv.Split(':')[0]; $t = [regex]::Replace($t, "(?m)^${k}:[^\r\n]*", $kv) }
  Ecrire "$M\options.txt" $t
  $script:t0 = Get-Date; J "lancement sur $Instance"
  $script:pp = Start-Process "$env:LOCALAPPDATA\Programs\PrismLauncher\prismlauncher.exe" -ArgumentList '--launch', $Instance, '--profile', 'MikaMsaa' -PassThru
  $bg = Start-Process conhost.exe -ArgumentList '--headless', 'powershell.exe', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', "`"$fond`"", $PID -PassThru
  try { $smi = Start-Process "$env:SystemRoot\System32\nvidia-smi.exe" -ArgumentList '--query-gpu=timestamp,utilization.gpu,clocks.gr,power.draw,temperature.gpu,memory.used', '--format=csv,noheader,nounits', '-l', '1' -RedirectStandardOutput "$Pas\carte.csv" -WindowStyle Hidden -PassThru } catch { J "nvidia-smi : $_" }
  try {
    $fin = (Get-Date).AddMinutes($MaxMin); $vu = 0; $lus = 0; $fini = $false; $enJeu = $false; $proc = $null; $dernierCpu = Get-Date
    while ((Get-Date) -lt $fin -and -not $fini) {
      Start-Sleep 3; if (Arret) { throw 'arret demande par la file' }
      $l = @((Lire "$M\banc.csv") -split "`n" | ? { $_.Trim() })
      for (; $lus -lt $l.Count; $lus++) { J "[BANC] $($l[$lus].Trim())" }
      if ($l -match '^en jeu') { $enJeu = $true }
      if ($l -match '^note \[FPS\] termine') { $fini = $true }
      if (-not $proc) { $j = Jeu; if ($j) { $vu = $j.ProcessId; $proc = Get-Process -Id $vu; J "jeu PID $vu" } } elseif ($proc.HasExited) { throw 'jeu ferme' }
      if ($proc -and -not $enJeu) { Taille $vu }
      if ($proc -and $enJeu -and ((Get-Date) - $dernierCpu).TotalSeconds -ge 10) { $dernierCpu = Get-Date; $proc.Refresh(); $fr = try { (Get-CimInstance Win32_PerfFormattedData_Counters_ProcessorInformation -Filter "Name='_Total'" -ea Stop).PercentProcessorPerformance } catch { '' }; Add-Content "$Pas\processeur.csv" "$(Get-Date -Format HH:mm:ss);$([math]::Round($proc.TotalProcessorTime.TotalSeconds,1));$([int]($proc.WorkingSet64/1MB));$fr" }
    }
    if (-not $fini) { throw "pas fini en $MaxMin min" }
  } catch { J "ERREUR passe : $_" } finally {
    if ($proc -and -not $proc.HasExited) { [void]$proc.CloseMainWindow(); if (-not $proc.WaitForExit(120000)) { Stop-Process -Id $proc.Id -Force; J 'java arrete (le notre)' } else { J 'jeu quitte proprement' } }
    foreach ($p in $pp, $bg, $smi) { if ($p -and -not $p.HasExited) { Stop-Process -Id $p.Id -ea SilentlyContinue } }
    Ecrire "$Pas\latest.log" (Lire "$M\logs\latest.log")
    Get-ChildItem "$M\screenshots" -Filter 'banc_*.png' -ea SilentlyContinue | ? { $_.LastWriteTime -ge $script:t0 } | % { Move-Item $_.FullName "$Pas\$($_.Name)" -Force }
  }
} catch { J "ERREUR $_" } finally {
  Start-Sleep 5
  $aRanger = @("$M\mods\banc_fps-f2.jar", "$M\banc.cmd", "$M\banc.csv") + @(Get-ChildItem "$M\*" -Include 'banc-*.jfr', 'pile-*.txt' -ea SilentlyContinue | % { $_.FullName }); if ($pose) { $aRanger += "$M\mods\atheria_reglages-1.0.27.jar" }
  foreach ($f in $aRanger) { for ($k = 0; $k -lt 20 -and (Test-Path $f); $k++) { try { Move-Item $f "$Pas\$(Split-Path $f -Leaf)" -ErrorAction Stop } catch { Start-Sleep 3 } }; if (Test-Path $f) { J "ERREUR : $f n a pas pu etre range" } }
  foreach ($f in @(Get-ChildItem "$B\mods" -File)) { if (-not (Test-Path "$M\mods\$($f.Name)")) { Copy-Item $f.FullName "$M\mods\$($f.Name)" } }
  if (Test-Path $ssA) { if (Test-Path $ss) { Move-Item $ss "$Pas\server_scripts-de-la-passe" }; Rename-Item $ssA (Split-Path $ss -Leaf); J "server_scripts remis : $(@(Get-ChildItem $ss -Recurse -File).Count) fichiers sur $ssN" }
  # lien seulement (jonction) : Directory.Delete sans recursion retire le lien, jamais le contenu de monde-test
  if (Test-Path "$M\saves\$MONDE") { if ((Get-Item "$M\saves\$MONDE" -Force).Attributes -band [IO.FileAttributes]::ReparsePoint) { [IO.Directory]::Delete("$M\saves\$MONDE", $false); J 'lien du monde retire' } else { J "ATTENTION saves\$MONDE n'est pas un lien, laisse en place" } }
  $ok = $true; foreach ($f in $aRemettre) { $av = "$B\$(($f -replace '\\','__')).avant"; if (Test-Path $av) { Copy-Item $av "$M\$f" -Force; if ((Md5 "$M\$f") -ne (Md5 $av)) { $ok = $false } } }
  Copy-Item "$B\instance.cfg.avant" "$I\instance.cfg" -Force; if ((Md5 "$I\instance.cfg") -ne (Md5 "$B\instance.cfg.avant")) { $ok = $false }
  J "INSTANCE_REMISE identique=$ok ; pack inchange=$((Md5 "$M\packwiz.json") -eq $packAvant) ; $(@(Get-ChildItem "$M\mods" -Filter 'atheria_reglages-*.jar' | % Name) -join ', ') ; banc_fps present=$(Test-Path "$M\mods\banc_fps-f2.jar")"
  J "FIN_FPS $(@(Get-ChildItem $Pas -Filter 'banc_*.png').Count) images dans $Pas"
}
exit 0
