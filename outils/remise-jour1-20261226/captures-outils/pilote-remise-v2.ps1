# 23/12 v2 (un seul lancement, avec shaders) : phare + vues lointaines refaites, cour de la citerne apres les 4 lampes, rues eclairees ; placements 1..5 -> 2..6 corrige.
# 23/12 remise a neuf du 26/12 : captures de controle sur monde-test (solo, copie gel + 24 corrigees). Aucune donnee serveur.
# Methode = pilote-ciel-tous-0712.ps1 (Prism --world, kubejs/capt/cmd.json, serie-p2.ps1) + fenetre SansFocus du 06/12 (test-beta\pilote.ps1) :
# hors ecran, au fond, WS_EX_NOACTIVATE|TRANSPARENT|LAYERED, jamais de focus, jamais de clavier ni de souris.
# Deux lancements : shaders (Iris) puis sans shaders ; le 2e reprend exactement les placements du 1er (lignes [CAPT] place).
# Tout ce qui est touche dans l'instance est sauvegarde puis remis : iris.properties, options.txt, DistantHorizons.toml, script client, cmd.json, lien du monde.
param([string]$Passes = 'avec', [string]$Instance = 'Atheria-test-accueil')
$R = 'C:\Users\El-Afdal\Desktop\Atheria Zombie Edition'; $D = "$R\instances\$Instance"; $M = "$D\minecraft"
$W = "$R\outils\remise-jour1-20261226"; $O = "$W\captures-outils"; $S = "$W\captures"; $B = "$O\sauvegarde-instance"; $MONDE = 'remise-jour1-test'
New-Item -ItemType Directory -Force $S, $B | Out-Null
function J($t) { $l = "$(Get-Date -Format HH:mm:ss) $t"; Add-Content "$O\journal-pilote-v2.txt" $l -Encoding UTF8; $l }
Add-Type -TypeDefinition 'using System;using System.Runtime.InteropServices;public class Wr{[StructLayout(LayoutKind.Sequential)]public struct RECT{public int L,T,R,B;}[DllImport("user32.dll")]public static extern bool GetClientRect(IntPtr h,out RECT r);[DllImport("user32.dll")]public static extern bool GetWindowRect(IntPtr h,out RECT r);[DllImport("user32.dll")]public static extern bool MoveWindow(IntPtr h,int x,int y,int w,int t,bool p);[DllImport("user32.dll")]public static extern bool SetProcessDPIAware();[DllImport("user32.dll",EntryPoint="GetWindowLongPtrW")]public static extern IntPtr Get(IntPtr h,int i);[DllImport("user32.dll",EntryPoint="SetWindowLongPtrW")]public static extern IntPtr Set(IntPtr h,int i,IntPtr v);[DllImport("user32.dll")]public static extern bool SetLayeredWindowAttributes(IntPtr h,uint k,byte a,uint f);public static void SansFocus(IntPtr h){long e=Get(h,-20).ToInt64();long v=e|0x08000000L|0x20L|0x80000L;if(v!=e){Set(h,-20,new IntPtr(v));SetLayeredWindowAttributes(h,0,255,2);}}}'
[void][Wr]::SetProcessDPIAware()
function Jeu { $d = @($script:pp.Id); $all = Get-CimInstance Win32_Process; for ($k = 0; $k -lt 4; $k++) { $d += @($all | ? { $d -contains $_.ParentProcessId -and $d -notcontains $_.ProcessId } | % { $_.ProcessId }) }; $all | ? { $_.Name -match '^javaw?\.exe$' -and $d -contains $_.ProcessId -and $_.CreationDate -ge $script:t0 } | sort CreationDate -desc | select -First 1 }
function Taille($id) { $h = (Get-Process -Id $id -ea SilentlyContinue).MainWindowHandle; if (-not $h -or $h -eq 0) { return }; try { [Wr]::SansFocus($h) } catch {}; $a = New-Object Wr+RECT; $b = New-Object Wr+RECT; [void][Wr]::GetClientRect($h, [ref]$a); if ($a.R -ne 1920 -or $a.B -ne 1080) { [void][Wr]::GetWindowRect($h, [ref]$b); [void][Wr]::MoveWindow($h, -5000, -5000, 1920 + ($b.R - $b.L) - $a.R, 1080 + ($b.B - $b.T) - $a.B, $true); [void][Wr]::GetClientRect($h, [ref]$a); J "fenetre $($a.R)x$($a.B)" } }
function Log { try { $f = [IO.File]::Open("$M\logs\latest.log", 'Open', 'Read', 'ReadWrite'); $s = New-Object IO.StreamReader($f); $t = $s.ReadToEnd(); $s.Close(); $t } catch { '' } }
function Ecrire($p, $t) { [IO.File]::WriteAllText($p, $t, (New-Object Text.UTF8Encoding $false)) }
function Arret { $env:FILE_PC_ARRET -and (Test-Path $env:FILE_PC_ARRET) }

# --- la serie : 11 placements x (jour 6000, nuit 18000) ---
$vues = @(
  @{ cle = '02_portail_cour_citerne_lampes'; place = 'regard'; tx = 2665; ty = 68; tz = -2980 },
  @{ cle = '02b_cour_citerne_dedans'; place = 'regard'; tx = 2672; ty = 68; tz = -2978 },
  @{ cle = '04_esplanade_phare_v2'; place = 'regard'; tx = 2914; tz = -2949 },
  @{ cle = '06b_rue_eclairee_1'; place = 'autorue'; rang = 0; tx = 2500; ty = 66; tz = -3030; rayon = 6; charge = 300 },
  @{ cle = '06c_rue_eclairee_2'; place = 'autorue'; rang = 1; tx = 2500; ty = 66; tz = -3030; rayon = 6; charge = 300 },
  @{ cle = '07a_dh_hameau_nord_v2'; place = 'haut'; tx = 2411; tz = -2757; yaw = 180; pitch = 8; dessus = 40; attente_jour = 4800 },
  @{ cle = '07b_dh_hameau_est_v2'; place = 'haut'; tx = 2411; tz = -2757; yaw = -90; pitch = 8; dessus = 40; attente_jour = 2400 },
  @{ cle = '07c_dh_hameau_sud_v2'; place = 'haut'; tx = 2411; tz = -2757; yaw = 0; pitch = 8; dessus = 40; attente_jour = 2400 }
)
function Serie($tag, $fixes) {
  $l = @()
  foreach ($v in $vues) {
    foreach ($h in @(@{ n = 'jour'; t = 6000 }, @{ n = 'nuit'; t = 18000 })) {
      $p = [ordered]@{ id = "rj_$($v.cle)_$($h.n)_$tag"; cle = $v.cle; temps = $h.t; fov = 70 }
      foreach ($k in 'place', 'tx', 'ty', 'tz', 'yaw', 'pitch', 'rang', 'rayon', 'charge', 'dessus') { if ($v.ContainsKey($k)) { $p[$k] = $v[$k] } }
      $p.attente = if ($h.n -eq 'jour') { if ($v.attente_jour) { $v.attente_jour } else { 1200 } } else { 600 }
      if ($fixes -and $fixes[$v.cle]) { $f = $fixes[$v.cle]; $p.place = 'fixe'; $p.x = $f[0]; $p.y = $f[1]; $p.z = $f[2]; $p.yaw = $f[3]; $p.pitch = $f[4] }
      $l += [pscustomobject]$p
    }
  }
  $l
}

# --- garde-fous avant de toucher l'instance ---
if (Get-Process javaw, java -ea SilentlyContinue | ? { $_.WorkingSet64 -gt 1GB }) { J 'ERREUR un gros java tourne deja'; exit 3 }
if (Get-Process prismlauncher -ea SilentlyContinue) { J 'ERREUR Prism deja ouvert'; exit 3 }
if (-not (Test-Path "$W\monde-test\level.dat")) { J 'ERREUR monde-test absent'; exit 3 }
if (Test-Path "$M\saves\$MONDE") { J "ERREUR saves\$MONDE existe deja (passe precedente non remise ?)"; exit 3 }
$js = "$M\kubejs\client_scripts\zz_captures_remise.js"; $cmd = "$M\kubejs\capt\cmd.json"
$aRemettre = @('config\iris.properties', 'options.txt', 'config\DistantHorizons.toml')
foreach ($f in $aRemettre) { Copy-Item "$M\$f" "$B\$(($f -replace '\\','__')).avant" -Force }
J "sauvegarde instance : $($aRemettre -join ', ')"
$cmdAvant = $null; if (Test-Path $cmd) { $cmdAvant = "$cmd.avant-remise-$(Get-Date -Format yyyyMMdd-HHmmss)"; Move-Item $cmd $cmdAvant }
$fixes = @{ '02_portail_cour_citerne_lampes' = @(2658.43, 68.00, -2986.57, -45.0, 3.5); '02b_cour_citerne_dedans' = @(2677.50, 68.00, -2983.50, 45.0, 5.0) }
try {
  cmd /c mklink /J "$M\saves\$MONDE" "$W\monde-test" | Out-Null
  if (-not (Test-Path "$M\saves\$MONDE\level.dat")) { throw 'lien du monde rate' }
  Copy-Item "$O\zz_captures_remise_v2.js" $js -Force; New-Item -ItemType Directory -Force "$M\kubejs\capt" | Out-Null
  # DH : plus de fils pendant la passe pour que les lointains se chargent (remis apres)
  $dh = [IO.File]::ReadAllText("$M\config\DistantHorizons.toml"); $dh2 = $dh -replace '(?m)^(\s*numberOfThreads\s*=\s*)\d+', '${1}4' -replace '(?m)^(\s*threadRunTimeRatio\s*=\s*)"[\d.]+"', '${1}"1.0"'
  Ecrire "$M\config\DistantHorizons.toml" $dh2
  foreach ($tag in ($Passes -split ',')) {
    if (Arret) { J 'arret demande par la file'; break }
    $ir = [IO.File]::ReadAllText("$B\config__iris.properties.avant") -replace '(?m)^enableShaders=.*$', "enableShaders=$(if ($tag -eq 'avec') { 'true' } else { 'false' })"
    Ecrire "$M\config\iris.properties" $ir
    $serie = @(Serie "$tag-shaders" $fixes); Ecrire "$O\serie_v2_$tag.json" (ConvertTo-Json $serie -Depth 5)
    if (Test-Path $cmd) { Move-Item $cmd "$cmd.remise-$tag-$(Get-Date -Format HHmmss)" }
    $script:t0 = Get-Date; J "passe $tag shaders : $($serie.Count) prises, lancement"
    $script:pp = Start-Process "$env:LOCALAPPDATA\Programs\PrismLauncher\prismlauncher.exe" -ArgumentList '--launch', $Instance, '--world', $MONDE, '--profile', 'MikaMsaa' -PassThru
    $bg = Start-Process conhost.exe -ArgumentList '--headless', 'powershell.exe', '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', "`"$O\arriere-plan-remise.ps1`"", $PID -PassThru
    try {
      $fin = (Get-Date).AddMinutes(30); $vu = 0; $dep = $null; $go = $false
      while ((Get-Date) -lt $fin -and -not $go) {
        Start-Sleep 5; if (Arret) { throw 'arret demande par la file' }
        $lg = Log
        if ($vu -and $lg -match 'logged in with entity id' -and (Get-Item "$M\logs\latest.log").LastWriteTime -gt $script:t0) { J 'monde charge'; Start-Sleep 60; $go = $true }
        $j = Jeu; if ($j) { if ($j.ProcessId -ne $vu) { $vu = $j.ProcessId; J "jeu PID $vu" }; Taille $vu; $dep = $null } elseif ($vu) { if (-not $dep) { $dep = Get-Date }; if (((Get-Date) - $dep).TotalSeconds -gt 60) { throw 'jeu ferme' } }
      }
      if (-not $go) { throw 'monde pas charge en 30 min' }
      Taille $vu
      & powershell -NoProfile -ExecutionPolicy Bypass -File "$R\outils\captures-chargement-dh\serie-p2.ps1" -Jeu $M -Serie "$O\serie_v2_$tag.json" | % { J $_; if (-not (Get-Process -Id $vu -ea SilentlyContinue)) { throw 'jeu mort' }; Taille $vu; if (Arret) { throw 'arret demande par la file' } }
      Start-Sleep 10
    } catch { J "ERREUR passe $tag : $_" } finally {
      $j = Jeu; if ($j) { $p = Get-Process -Id $j.ProcessId; [void]$p.CloseMainWindow(); if (-not $p.WaitForExit(120000)) { Stop-Process -Id $p.Id -Force; J 'java arrete (le notre)' } else { J 'jeu quitte proprement' } }
      if ($pp -and -not $pp.HasExited) { Stop-Process -Id $pp.Id }
      if ($bg -and -not $bg.HasExited) { Stop-Process -Id $bg.Id -ea SilentlyContinue }
      $lg = Log; Ecrire "$S\latest-$tag.log" $lg
      Get-ChildItem "$M\screenshots" -Filter 'capt_rj_*.png' -ea SilentlyContinue | ? { $_.LastWriteTime -ge $script:t0 } | % { Move-Item $_.FullName "$S\$($_.Name.Substring(5))" -Force }
      foreach ($rx in [regex]::Matches($lg, '\[CAPT\] place (\S+) (-?[\d.]+) (-?[\d.]+) (-?[\d.]+) (-?[\d.]+) (-?[\d.]+)')) { if (-not $fixes[$rx.Groups[1].Value]) { $fixes[$rx.Groups[1].Value] = @(2..6 | % { [double]$rx.Groups[$_].Value }) } }
      J "passe $tag : $(@(Get-ChildItem $S -Filter "rj_*_$tag-shaders.png").Count) captures rangees, $($fixes.Count) placements connus"
    }
    Start-Sleep 30
  }
} catch { J "ERREUR $_" } finally {
  foreach ($f in $aRemettre) { Copy-Item "$B\$(($f -replace '\\','__')).avant" "$M\$f" -Force }
  if (Test-Path $js) { Move-Item $js "$js.desactive-remise" -Force }
  if (Test-Path $cmd) { Move-Item $cmd "$cmd.remise-fin" -Force }
  if ($cmdAvant) { Move-Item $cmdAvant $cmd -Force }
  # lien seulement (jonction) : Directory.Delete sans recursion retire le lien, jamais le contenu de monde-test
  if (Test-Path "$M\saves\$MONDE") { if ((Get-Item "$M\saves\$MONDE" -Force).Attributes -band [IO.FileAttributes]::ReparsePoint) { [IO.Directory]::Delete("$M\saves\$MONDE", $false); J 'lien du monde retire' } else { J "ATTENTION saves\$MONDE n'est pas un lien, laisse en place" } }
  $ok = $true; foreach ($f in $aRemettre) { if ((Get-FileHash "$M\$f" -Algorithm MD5).Hash -ne (Get-FileHash "$B\$(($f -replace '\\','__')).avant" -Algorithm MD5).Hash) { $ok = $false } }
  J "INSTANCE_REMISE identique=$ok"
  ConvertTo-Json $fixes -Depth 4 | % { Ecrire "$S\placements-v2.json" $_ }
  J "FIN_PILOTE_REMISE $(@(Get-ChildItem $S -Filter 'rj_*.png').Count) captures"
}
exit 0
