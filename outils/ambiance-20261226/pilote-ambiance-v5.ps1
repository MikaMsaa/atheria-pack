# 26/12 : même ambiance avec et sans shader. UN lancement de l'instance de test : mêmes vues sans le mod, avec lui, avec le shader ; images par seconde et temps de la carte graphique.
# Méthode = pilote-remise-v4.ps1 (25/12) : Prism --world, monde solo monde-test, fenêtre hors écran sans focus, jamais de clavier ni de souris. Rien n'est supprimé : tout ce que la passe ajoute est rangé, le reste remis.
param([string]$Instance = 'Atheria-test-beta', [string]$Serie = 'a2', [int]$MaxMin = 25, [string]$NomJar = 'atheria_ambiance-1.0.0.jar', [string]$Json = 'ambiance.json', [switch]$Integree, [switch]$Moyen)
$O = $PSScriptRoot; $R = Split-Path (Split-Path $O -Parent) -Parent; $M = "$R\instances\$Instance\minecraft"
$Pas = "$O\passes\$Serie-$(Get-Date -Format yyyyMMdd-HHmmss)"; $B = "$Pas\avant"; $MONDE = 'ambiance-test'; $MT = "$R\outils\remise-jour1-20261226\monde-test"
New-Item -ItemType Directory -Force $B | Out-Null
function J($t) { $l = "$(Get-Date -Format HH:mm:ss) $t"; Add-Content "$O\journal-$Serie.txt" $l -Encoding UTF8; $l }
Add-Type -TypeDefinition 'using System;using System.Runtime.InteropServices;public class Wr{[StructLayout(LayoutKind.Sequential)]public struct RECT{public int L,T,R,B;}[DllImport("user32.dll")]public static extern bool GetClientRect(IntPtr h,out RECT r);[DllImport("user32.dll")]public static extern bool GetWindowRect(IntPtr h,out RECT r);[DllImport("user32.dll")]public static extern bool MoveWindow(IntPtr h,int x,int y,int w,int t,bool p);[DllImport("user32.dll")]public static extern bool SetProcessDPIAware();[DllImport("user32.dll",EntryPoint="GetWindowLongPtrW")]public static extern IntPtr Get(IntPtr h,int i);[DllImport("user32.dll",EntryPoint="SetWindowLongPtrW")]public static extern IntPtr Set(IntPtr h,int i,IntPtr v);[DllImport("user32.dll")]public static extern bool SetLayeredWindowAttributes(IntPtr h,uint k,byte a,uint f);public static void SansFocus(IntPtr h){long e=Get(h,-20).ToInt64();long v=e|0x08000000L|0x20L|0x80000L;if(v!=e){Set(h,-20,new IntPtr(v));SetLayeredWindowAttributes(h,0,255,2);}}}'
[void][Wr]::SetProcessDPIAware()
function Jeu { $d = @($script:pp.Id); $all = Get-CimInstance Win32_Process; for ($k = 0; $k -lt 4; $k++) { $d += @($all | ? { $d -contains $_.ParentProcessId -and $d -notcontains $_.ProcessId } | % { $_.ProcessId }) }; $all | ? { $_.Name -match '^javaw?\.exe$' -and $d -contains $_.ProcessId -and $_.CreationDate -ge $script:t0 } | sort CreationDate -desc | select -First 1 }
function Taille($id) { $h = (Get-Process -Id $id -ea SilentlyContinue).MainWindowHandle; if (-not $h -or $h -eq 0) { return }; try { [Wr]::SansFocus($h) } catch {}; $a = New-Object Wr+RECT; $b = New-Object Wr+RECT; [void][Wr]::GetClientRect($h, [ref]$a); if ($a.R -ne 1920 -or $a.B -ne 1080) { [void][Wr]::GetWindowRect($h, [ref]$b); [void][Wr]::MoveWindow($h, -5000, -5000, 1920 + ($b.R - $b.L) - $a.R, 1080 + ($b.B - $b.T) - $a.B, $true); [void][Wr]::GetClientRect($h, [ref]$a); J "fenetre $($a.R)x$($a.B)" } }
function Log { try { $f = [IO.File]::Open("$M\logs\latest.log", 'Open', 'Read', 'ReadWrite'); $s = New-Object IO.StreamReader($f); $t = $s.ReadToEnd(); $s.Close(); $t } catch { '' } }
function Ecrire($p, $t) { [IO.File]::WriteAllText($p, $t, (New-Object Text.UTF8Encoding $false)) }
function Arret { $env:FILE_PC_ARRET -and (Test-Path $env:FILE_PC_ARRET) }
function Md5($f) { if (Test-Path -LiteralPath $f) { (Get-FileHash -LiteralPath $f -Algorithm MD5).Hash.ToLower() } else { 'absent' } }

# --- garde-fous avant de toucher a quoi que ce soit ---
if (Get-Process javaw, java -ea SilentlyContinue | ? { $_.WorkingSet64 -gt 1GB }) { J 'ERREUR un gros java tourne deja'; exit 3 }
if (Get-Process prismlauncher -ea SilentlyContinue) { J 'ERREUR Prism deja ouvert'; exit 3 }
if (-not (Test-Path "$MT\level.dat")) { J 'ERREUR monde-test absent'; exit 3 }
if (Test-Path "$M\saves\$MONDE") { J "ERREUR saves\$MONDE existe deja (passe precedente non remise ?)"; exit 3 }
$ss = "$M\kubejs\server_scripts"; $ssA = "$ss.avant-ambiance"
if ((Test-Path $ssA) -or -not (Test-Path $ss)) { J 'ERREUR kubejs\server_scripts deja mis de cote (passe interrompue ?)'; exit 3 }
$jar = Get-Item "$O\$NomJar" -ea SilentlyContinue; $plan = "$O\plan-$Serie.json"
$fond = "$R\outils\remise-jour1-20261226\captures-outils\arriere-plan-remise.ps1"
foreach ($f in $jar.FullName, $plan, "$O\$Json", "$O\zz_ambiance_pc-v5.js", $fond) { if (-not $f -or -not (Test-Path $f)) { J "ERREUR absent : $f"; exit 3 } }
if (@(Get-ChildItem "$M\mods" -Filter 'atheria_ambiance*').Count) { J 'ERREUR le mod est deja dans l instance'; exit 3 }
$ssN = @(Get-ChildItem $ss -Recurse -File).Count

$aRemettre = @('config\iris.properties', 'options.txt', 'config\DistantHorizons.toml', 'config\atheria_reglages.json', 'shaderpacks\ComplementaryUnbound_r5.9.3.zip.txt')
foreach ($f in $aRemettre) { if (Test-Path "$M\$f") { Copy-Item "$M\$f" "$B\$(($f -replace '\\','__')).avant" -Force } }
$packAvant = Md5 "$M\packwiz.json"; $js = "$M\kubejs\client_scripts\zz_ambiance_pc.js"; $amb = "$M\kubejs\amb"
if (Test-Path $amb) { Move-Item $amb "$B\amb-precedent" }
J "sauvegarde : $($aRemettre -join ', ') ; RAM libre $([int]((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory/1024)) Mo"
try {
  cmd /c mklink /J "$M\saves\$MONDE" "$MT" | Out-Null
  if (-not (Test-Path "$M\saves\$MONDE\level.dat")) { throw 'lien du monde rate' }
  Rename-Item $ss (Split-Path $ssA -Leaf); New-Item -ItemType Directory $ss | Out-Null; J "server_scripts mis de cote ($ssN fichiers)"
  New-Item -ItemType Directory $amb | Out-Null
  Copy-Item $jar.FullName "$M\mods\"; Copy-Item "$O\zz_ambiance_pc-v5.js" $js -Force; Copy-Item "$O\$Json" "$amb\ambiance.json"; Copy-Item $plan "$amb\plan.json"
  Ecrire "$M\config\iris.properties" ([IO.File]::ReadAllText("$M\config\iris.properties") -replace '(?m)^enableShaders=.*$', 'enableShaders=true')
  if (Test-Path "$M\config\atheria_reglages.json") { Ecrire "$M\config\atheria_reglages.json" ([IO.File]::ReadAllText("$M\config\atheria_reglages.json") -replace '"auto"\s*:\s*true', '"auto": false') }
  # carte integree du processeur : variable lue par le pilote NVIDIA, pour ce lancement seulement (aucun reglage de Windows ne change)
  if ($Integree) { $env:SHIM_MCCOMPAT = '0x800000000' }
  # shader en qualite MEDIUM, celle qu'atheria_reglages donne a une RTX 3060 portable (le fichier est remis a la fin)
  if ($Moyen) { $sh = "$M\shaderpacks\ComplementaryUnbound_r5.9.3.zip.txt"; Ecrire $sh (([IO.File]::ReadAllText($sh) -replace '(?m)^(shadowDistance|LIGHTSHAFT_QUALI_DEFINE|BLOCK_REFLECT_QUALITY|ENTITY_SHADOW)=.*\r?\n?', '').TrimEnd() + "`nBLOCK_REFLECT_QUALITY=1`nENTITY_SHADOW=-1`nLIGHTSHAFT_QUALI_DEFINE=1`nshadowDistance=128.0`n"); J 'shader en qualite moyenne' }
  $script:t0 = Get-Date; J "mod $($jar.Name) pose, lancement sur $Instance$(if ($Integree) { ', carte integree demandee' })"
  $script:pp = Start-Process "$env:LOCALAPPDATA\Programs\PrismLauncher\prismlauncher.exe" -ArgumentList '--launch', $Instance, '--world', $MONDE, '--profile', 'MikaMsaa' -PassThru
  $bg = Start-Process conhost.exe -ArgumentList '--headless', 'powershell.exe', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', "`"$fond`"", $PID -PassThru
  try {
    $fin = (Get-Date).AddMinutes($MaxMin); $vu = 0; $dep = $null; $lus = 0; $fini = $false
    while ((Get-Date) -lt $fin -and -not $fini) {
      Start-Sleep 3; if (Arret) { throw 'arret demande par la file' }
      if ((Test-Path "$M\logs\latest.log") -and (Get-Item "$M\logs\latest.log").LastWriteTime -gt $script:t0) {
        $l = @((Log) -split "`n" | ? { $_ -match '\[AMB\]|\[Ambiance\]' }); if ($l.Count -lt $lus) { $lus = 0 }
        for (; $lus -lt $l.Count; $lus++) { J ($l[$lus] -replace '^.*?\[(AMB|Ambiance)\]', '[$1]').Trim() }
        if ($Integree -and ($l -match 'pret, carte NVIDIA')) { throw 'carte NVIDIA malgre la demande : passe sans objet' }
        if ($l -match '\[AMB\] (FINI|ERREUR)') { $fini = $true }
      }
      $j = Jeu; if ($j) { if ($j.ProcessId -ne $vu) { $vu = $j.ProcessId; J "jeu PID $vu" }; Taille $vu; $dep = $null } elseif ($vu) { if (-not $dep) { $dep = Get-Date }; if (((Get-Date) - $dep).TotalSeconds -gt 60) { throw 'jeu ferme' } }
    }
    if (-not $fini) { throw "pas fini en $MaxMin min" }
    Start-Sleep 5
  } catch { J "ERREUR passe : $_" } finally {
    $j = Jeu; if ($j) { $p = Get-Process -Id $j.ProcessId; [void]$p.CloseMainWindow(); if (-not $p.WaitForExit(120000)) { Stop-Process -Id $p.Id -Force; J 'java arrete (le notre)' } else { J 'jeu quitte proprement' } }
    if ($pp -and -not $pp.HasExited) { Stop-Process -Id $pp.Id }
    if ($bg -and -not $bg.HasExited) { Stop-Process -Id $bg.Id -ea SilentlyContinue }
    Ecrire "$Pas\latest.log" (Log)
    Get-ChildItem "$M\screenshots" -Filter 'amb_*.png' -ea SilentlyContinue | ? { $_.LastWriteTime -ge $script:t0 } | % { Move-Item $_.FullName "$Pas\$($_.Name)" -Force }
  }
} catch { J "ERREUR $_" } finally {
  Start-Sleep 5
  foreach ($f in @("$M\mods\$($jar.Name)", $js, $amb)) { for ($k = 0; $k -lt 20 -and (Test-Path $f); $k++) { try { Move-Item $f "$Pas\$(Split-Path $f -Leaf)" -ErrorAction Stop } catch { Start-Sleep 3 } }; if (Test-Path $f) { J "ERREUR : $f n a pas pu etre range" } }
  if (Test-Path $ssA) { if (Test-Path $ss) { Move-Item $ss "$Pas\server_scripts-de-la-passe" }; Rename-Item $ssA (Split-Path $ss -Leaf); J "server_scripts remis : $(@(Get-ChildItem $ss -Recurse -File).Count) fichiers sur $ssN" }
  # lien seulement (jonction) : Directory.Delete sans recursion retire le lien, jamais le contenu de monde-test
  if (Test-Path "$M\saves\$MONDE") { if ((Get-Item "$M\saves\$MONDE" -Force).Attributes -band [IO.FileAttributes]::ReparsePoint) { [IO.Directory]::Delete("$M\saves\$MONDE", $false); J 'lien du monde retire' } else { J "ATTENTION saves\$MONDE n'est pas un lien, laisse en place" } }
  # si le pack s'est mis a jour au lancement, ses nouveaux reglages restent : on ne remet pas les anciens
  if ((Md5 "$M\packwiz.json") -ne $packAvant) { J "pack mis a jour pendant la passe : reglages laisses tels quels (copies d avant dans $B)" }
  else { $ok = $true; foreach ($f in $aRemettre) { $av = "$B\$(($f -replace '\\','__')).avant"; if (Test-Path $av) { Copy-Item $av "$M\$f" -Force; if ((Md5 "$M\$f") -ne (Md5 $av)) { $ok = $false } } }; J "INSTANCE_REMISE identique=$ok" }
  J "FIN_AMBIANCE $(@(Get-ChildItem $Pas -Filter 'amb_*.png').Count) images dans $Pas"
}
exit 0
