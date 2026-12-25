# 25/12 v3 (UN seul lancement, avec shaders) : avant/apres en jeu de la lumiere completee, des 8 lampadaires et des 2 pieges.
# « apres » = monde normal avec les 4 regions du kit (a-envoyer) ; « avant » = les memes regions telles que le vrai jeu les avait enregistrees le 23/12,
# rangees dans une dimension a part du monde de test (datapack atheria_avant). Monde solo monde-test seulement : aucune donnee serveur, le kit est lu, jamais ecrit.
# Methode = pilote-remise-v2.ps1 (23/12) : Prism --world, kubejs\capt\cmd.json, serie-p2.ps1, fenetre SansFocus hors ecran, jamais de clavier ni de souris.
param([string]$Instance = 'Atheria-test-beta', [string]$Serie = 'v3', [string]$Prefixe = 'rj3')
$R = 'C:\Users\El-Afdal\Desktop\Atheria Zombie Edition'; $D = "$R\instances\$Instance"; $M = "$D\minecraft"
$W = "$R\outils\remise-jour1-20261226"; $O = "$W\captures-outils"; $S = "$W\captures"; $B = "$O\sauvegarde-instance-v3"; $MONDE = 'remise-jour1-test'; $MT = "$W\monde-test"
New-Item -ItemType Directory -Force $S, $B | Out-Null
function J($t) { $l = "$(Get-Date -Format HH:mm:ss) $t"; Add-Content "$O\journal-pilote-$Serie.txt" $l -Encoding UTF8; $l }
Add-Type -TypeDefinition 'using System;using System.Runtime.InteropServices;public class Wr{[StructLayout(LayoutKind.Sequential)]public struct RECT{public int L,T,R,B;}[DllImport("user32.dll")]public static extern bool GetClientRect(IntPtr h,out RECT r);[DllImport("user32.dll")]public static extern bool GetWindowRect(IntPtr h,out RECT r);[DllImport("user32.dll")]public static extern bool MoveWindow(IntPtr h,int x,int y,int w,int t,bool p);[DllImport("user32.dll")]public static extern bool SetProcessDPIAware();[DllImport("user32.dll",EntryPoint="GetWindowLongPtrW")]public static extern IntPtr Get(IntPtr h,int i);[DllImport("user32.dll",EntryPoint="SetWindowLongPtrW")]public static extern IntPtr Set(IntPtr h,int i,IntPtr v);[DllImport("user32.dll")]public static extern bool SetLayeredWindowAttributes(IntPtr h,uint k,byte a,uint f);public static void SansFocus(IntPtr h){long e=Get(h,-20).ToInt64();long v=e|0x08000000L|0x20L|0x80000L;if(v!=e){Set(h,-20,new IntPtr(v));SetLayeredWindowAttributes(h,0,255,2);}}}'
[void][Wr]::SetProcessDPIAware()
function Jeu { $d = @($script:pp.Id); $all = Get-CimInstance Win32_Process; for ($k = 0; $k -lt 4; $k++) { $d += @($all | ? { $d -contains $_.ParentProcessId -and $d -notcontains $_.ProcessId } | % { $_.ProcessId }) }; $all | ? { $_.Name -match '^javaw?\.exe$' -and $d -contains $_.ProcessId -and $_.CreationDate -ge $script:t0 } | sort CreationDate -desc | select -First 1 }
function Taille($id) { $h = (Get-Process -Id $id -ea SilentlyContinue).MainWindowHandle; if (-not $h -or $h -eq 0) { return }; try { [Wr]::SansFocus($h) } catch {}; $a = New-Object Wr+RECT; $b = New-Object Wr+RECT; [void][Wr]::GetClientRect($h, [ref]$a); if ($a.R -ne 1920 -or $a.B -ne 1080) { [void][Wr]::GetWindowRect($h, [ref]$b); [void][Wr]::MoveWindow($h, -5000, -5000, 1920 + ($b.R - $b.L) - $a.R, 1080 + ($b.B - $b.T) - $a.B, $true); [void][Wr]::GetClientRect($h, [ref]$a); J "fenetre $($a.R)x$($a.B)" } }
function Log { try { $f = [IO.File]::Open("$M\logs\latest.log", 'Open', 'Read', 'ReadWrite'); $s = New-Object IO.StreamReader($f); $t = $s.ReadToEnd(); $s.Close(); $t } catch { '' } }
function Ecrire($p, $t) { [IO.File]::WriteAllText($p, $t, (New-Object Text.UTF8Encoding $false)) }
function Arret { $env:FILE_PC_ARRET -and (Test-Path $env:FILE_PC_ARRET) }
function Md5($f) { (Get-FileHash -LiteralPath $f -Algorithm MD5).Hash.ToLower() }

# --- garde-fous avant de toucher a quoi que ce soit ---
if (Get-Process javaw, java -ea SilentlyContinue | ? { $_.WorkingSet64 -gt 1GB }) { J 'ERREUR un gros java tourne deja'; exit 3 }
if (Get-Process prismlauncher -ea SilentlyContinue) { J 'ERREUR Prism deja ouvert'; exit 3 }
if (-not (Test-Path "$MT\level.dat")) { J 'ERREUR monde-test absent'; exit 3 }
if (Test-Path "$M\saves\$MONDE") { J "ERREUR saves\$MONDE existe deja (passe precedente non remise ?)"; exit 3 }
# scripts serveur de l'instance (6/12) mis de cote pendant la passe : atheria_dimensions.js annule tout voyage hors du monde normal
$ss = "$M\kubejs\server_scripts"; $ssA = "$ss.avant-remise-v3"
if ((Test-Path $ssA) -or -not (Test-Path $ss)) { J 'ERREUR kubejs\server_scripts deja mis de cote (passe interrompue ?)'; exit 3 }
$ssN = @(Get-ChildItem $ss -Recurse -File).Count
foreach ($f in "$O\zz_captures_remise_v3.js", "$O\serie_$Serie.json", "$O\atheria_avant\pack.mcmeta", "$O\atheria_avant\data\atheria_avant\dimension\avant.json", "$O\arriere-plan-remise.ps1", "$R\outils\captures-chargement-dh\serie-p2.ps1") { if (-not (Test-Path $f)) { J "ERREUR absent : $f"; exit 3 } }

# --- monde de test : anciennes regions rangees dans la dimension « avant », regions du kit a leur place (une seule fois, empreintes verifiees) ---
$DimA = "$MT\dimensions\atheria_avant\avant\region"; New-Item -ItemType Directory -Force $DimA, "$MT\datapacks" | Out-Null
$emp = @{}; Get-Content "$W\a-envoyer\EMPREINTES.md5" | % { if ($_ -match '^([0-9a-f]{32})\s+region/(\S+)') { $emp[$Matches[2]] = $Matches[1] } }
foreach ($n in 'r.4.-6.mca', 'r.4.-7.mca', 'r.5.-6.mca', 'r.5.-7.mca') {
  if ((Md5 "$W\a-envoyer\region\$n") -ne $emp[$n]) { J "ERREUR le kit ne correspond pas a sa liste : $n"; exit 3 }
  if (-not (Test-Path "$DimA\$n")) { Move-Item "$MT\region\$n" "$DimA\$n"; J "monde-test : ancienne $n rangee dans la dimension avant" }
  Copy-Item "$W\a-envoyer\region\$n" "$MT\region\$n" -Force
  if ((Md5 "$MT\region\$n") -ne $emp[$n]) { J "ERREUR copie abimee : $n"; exit 3 }
}
Copy-Item "$O\atheria_avant" "$MT\datapacks" -Recurse -Force
J 'monde-test pret : 4 regions du kit en place (empreintes conformes), 4 anciennes dans atheria_avant:avant'

$js = "$M\kubejs\client_scripts\zz_captures_remise.js"; $cmd = "$M\kubejs\capt\cmd.json"
$aRemettre = @('config\iris.properties', 'options.txt', 'config\DistantHorizons.toml')
foreach ($f in $aRemettre) { Copy-Item "$M\$f" "$B\$(($f -replace '\\','__')).avant" -Force }
$packAvant = Md5 "$M\packwiz.json"; J "sauvegarde instance : $($aRemettre -join ', ')"
$cmdAvant = $null; if (Test-Path $cmd) { $cmdAvant = "$cmd.avant-remise-$(Get-Date -Format yyyyMMdd-HHmmss)"; Move-Item $cmd $cmdAvant }
$prises = @(Get-Content "$O\serie_$Serie.json" -Raw -Encoding UTF8 | ConvertFrom-Json | % { $_ })
try {
  cmd /c mklink /J "$M\saves\$MONDE" "$MT" | Out-Null
  if (-not (Test-Path "$M\saves\$MONDE\level.dat")) { throw 'lien du monde rate' }
  Rename-Item $ss (Split-Path $ssA -Leaf); New-Item -ItemType Directory $ss | Out-Null; J "server_scripts mis de cote ($ssN fichiers)"
  Copy-Item "$O\zz_captures_remise_v3.js" $js -Force; New-Item -ItemType Directory -Force "$M\kubejs\capt" | Out-Null
  Ecrire "$M\config\iris.properties" ([IO.File]::ReadAllText("$B\config__iris.properties.avant") -replace '(?m)^enableShaders=.*$', 'enableShaders=true')
  $script:t0 = Get-Date; J "$($prises.Count) prises, lancement sur $Instance"
  $script:pp = Start-Process "$env:LOCALAPPDATA\Programs\PrismLauncher\prismlauncher.exe" -ArgumentList '--launch', $Instance, '--world', $MONDE, '--profile', 'MikaMsaa' -PassThru
  $bg = Start-Process conhost.exe -ArgumentList '--headless', 'powershell.exe', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', "`"$O\arriere-plan-remise.ps1`"", $PID -PassThru
  try {
    $fin = (Get-Date).AddMinutes(20); $vu = 0; $dep = $null; $go = $false
    while ((Get-Date) -lt $fin -and -not $go) {
      Start-Sleep 5; if (Arret) { throw 'arret demande par la file' }
      $lg = Log
      if ($vu -and $lg -match 'logged in with entity id' -and (Get-Item "$M\logs\latest.log").LastWriteTime -gt $script:t0) { J 'monde charge'; Start-Sleep 60; $go = $true }
      $j = Jeu; if ($j) { if ($j.ProcessId -ne $vu) { $vu = $j.ProcessId; J "jeu PID $vu" }; Taille $vu; $dep = $null } elseif ($vu) { if (-not $dep) { $dep = Get-Date }; if (((Get-Date) - $dep).TotalSeconds -gt 60) { throw 'jeu ferme' } }
    }
    if (-not $go) { throw 'monde pas charge en 20 min' }
    Taille $vu
    & powershell -NoProfile -ExecutionPolicy Bypass -File "$R\outils\captures-chargement-dh\serie-p2.ps1" -Jeu $M -Serie "$O\serie_$Serie.json" | % { J $_; if (-not (Get-Process -Id $vu -ea SilentlyContinue)) { throw 'jeu mort' }; Taille $vu; if (Arret) { throw 'arret demande par la file' } }
    Start-Sleep 5
  } catch { J "ERREUR passe : $_" } finally {
    $j = Jeu; if ($j) { $p = Get-Process -Id $j.ProcessId; [void]$p.CloseMainWindow(); if (-not $p.WaitForExit(120000)) { Stop-Process -Id $p.Id -Force; J 'java arrete (le notre)' } else { J 'jeu quitte proprement' } }
    if ($pp -and -not $pp.HasExited) { Stop-Process -Id $pp.Id }
    if ($bg -and -not $bg.HasExited) { Stop-Process -Id $bg.Id -ea SilentlyContinue }
    $lg = Log; Ecrire "$S\latest-$Serie.log" $lg
    Ecrire "$S\lumiere-$Serie.txt" ((@($lg -split "`n" | ? { $_ -match '\[CAPT\]' }) -replace '^.*?\[CAPT\]', '[CAPT]') -join "`n")
    Get-ChildItem "$M\screenshots" -Filter "capt_$($Prefixe)_*.png" -ea SilentlyContinue | ? { $_.LastWriteTime -ge $script:t0 } | % { Move-Item $_.FullName "$S\$($_.Name.Substring(5))" -Force }
  }
} catch { J "ERREUR $_" } finally {
  Start-Sleep 5
  if (Test-Path $ssA) {
    if (Test-Path $ss) { Move-Item $ss "$O\server_scripts-de-la-passe-$(Get-Date -Format yyyyMMdd-HHmmss)" }
    Rename-Item $ssA (Split-Path $ss -Leaf); J "server_scripts remis : $(@(Get-ChildItem $ss -Recurse -File).Count) fichiers sur $ssN"
  }
  if (Test-Path $js) { Move-Item $js "$js.desactive-remise" -Force }
  if (Test-Path $cmd) { Move-Item $cmd "$cmd.remise-fin" -Force }
  if ($cmdAvant) { Move-Item $cmdAvant $cmd -Force }
  # lien seulement (jonction) : Directory.Delete sans recursion retire le lien, jamais le contenu de monde-test
  if (Test-Path "$M\saves\$MONDE") { if ((Get-Item "$M\saves\$MONDE" -Force).Attributes -band [IO.FileAttributes]::ReparsePoint) { [IO.Directory]::Delete("$M\saves\$MONDE", $false); J 'lien du monde retire' } else { J "ATTENTION saves\$MONDE n'est pas un lien, laisse en place" } }
  # si le pack s'est mis a jour au lancement, ses nouveaux reglages restent : on ne remet pas les anciens
  if ((Md5 "$M\packwiz.json") -ne $packAvant) { J 'pack mis a jour pendant la passe : options.txt, iris et DH laisses tels quels (copies d avant dans sauvegarde-instance-v3)' }
  else { $ok = $true; foreach ($f in $aRemettre) { $av = "$B\$(($f -replace '\\','__')).avant"; Copy-Item $av "$M\$f" -Force; if ((Md5 "$M\$f") -ne (Md5 $av)) { $ok = $false } }; J "INSTANCE_REMISE identique=$ok" }
  J "FIN_PILOTE_REMISE_V3 $(@(Get-ChildItem $S -Filter "$($Prefixe)_*.png").Count) captures sur $($prises.Count)"
}
exit 0
