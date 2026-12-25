# 24/12 : essai atheria-maj 1.1.8 sous Windows (veilleMs, ecran « Pas de reponse depuis 1 min », fenetre au-dessus du chargement),
# lance par la file PC sur la COPIE gelee Atheria-fps-2312-apres. 1 seul lancement jusqu'au menu, aucun clic dans la fenetre atheria-maj.
# Rien n'est supprime : originaux ranges dans passes\retires\maj-118-<date>\ puis remis ; copie de l'instance (sans saves ni videos) faite avant ;
# a la fin, empreintes MD5 de toute l'instance comparees a celles d'avant (saves : taille + date), fichiers nouveaux ranges dans retires\...\nouveaux.
param([int]$InactifMin = 10, [int]$RamMin = 4500, [int]$AttenteMax = 60, [string]$Lot = 'lancement-2')
$ErrorActionPreference = 'Stop'
$Rac = 'C:\Users\El-Afdal\Desktop\Atheria Zombie Edition'; $Dir = "$Rac\outils\essai-fps-2212"; $Pv = "$Dir\preuves\maj-118-windows-2412\$Lot"
$Inst = "$Rac\instances\Atheria-fps-2312-apres"; $Mc = "$Inst\minecraft"; $Neuf = "$Rac\outils\essai-maj-118-2412\atheria-maj-1.1.8.jar"
$ShaNeuf = '9514A0E5E9A47880D27C495201C77C532A1CBB4474987E569506DE4468B99F53'
$Ret = "$Dir\passes\retires\maj-118-$(Get-Date -Format 'yyyyMMdd-HHmmss')"; $Sauv = "$Ret\instance-avant"
New-Item -ItemType Directory -Force $Pv, $Ret | Out-Null
$Jrn = "$Pv\journal-essai.txt"
function J($t) { $l = "$(Get-Date -Format HH:mm:ss) $t"; Add-Content -Path $Jrn -Value $l -Encoding UTF8; $l }
Add-Type -TypeDefinition 'using System;using System.Runtime.InteropServices;public class II{[StructLayout(LayoutKind.Sequential)]public struct L{public uint s;public uint t;}[DllImport("user32.dll")]public static extern bool GetLastInputInfo(ref L l);public static uint Idle(){L l=new L();l.s=8;GetLastInputInfo(ref l);return ((uint)Environment.TickCount-l.t)/1000;}}'
function Libre { [int]((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory / 1KB) }
$md5 = [Security.Cryptography.MD5]::Create()
function Empreintes($sortie) {
  $n = $Inst.Length + 1; $l = New-Object Collections.Generic.List[string]
  foreach ($f in Get-ChildItem $Inst -Recurse -File -Force) {
    $r = $f.FullName.Substring($n)
    if ($r -like 'minecraft\saves\*') { $l.Add("$r|$($f.Length)|date=$($f.LastWriteTimeUtc.Ticks)"); continue }
    try { $fs = [IO.File]::Open($f.FullName, 'Open', 'Read', 'ReadWrite'); $h = [BitConverter]::ToString($md5.ComputeHash($fs)).Replace('-', ''); $fs.Close() } catch { $h = "ILLISIBLE" }
    $l.Add("$r|$($f.Length)|$h")
  }
  $l.Sort([StringComparer]::OrdinalIgnoreCase); [IO.File]::WriteAllLines($sortie, $l, (New-Object Text.UTF8Encoding $false))
  $d = @{}; foreach ($x in $l) { $p = $x.Split('|'); $d[$p[0]] = $x }; $d
}
function Comparer($a, $b) {
  $diff = @()
  foreach ($k in $a.Keys) { if (-not $b.ContainsKey($k)) { $diff += "ABSENT $k" } elseif ($a[$k] -ne $b[$k]) { $diff += "CHANGE $k" } }
  foreach ($k in $b.Keys) { if (-not $a.ContainsKey($k)) { $diff += "NOUVEAU $k" } }
  , ($diff | Sort-Object)
}
$u8 = New-Object Text.UTF8Encoding $false
$code = 1; $pose = @{}
try {
  # 0. conditions : Mika inactif depuis plus de $InactifMin min et $RamMin Mo libres (sinon attente, puis abandon sans rien toucher)
  $t = Get-Date
  while ($true) {
    $idle = [II]::Idle(); $lib = Libre
    if ($idle -ge ($InactifMin * 60 + 1) -and $lib -ge $RamMin) { J "conditions OK : Mika inactif depuis $([int]($idle/60)) min $($idle%60) s, RAM libre $lib Mo" | Out-Null; break }
    if (((Get-Date) - $t).TotalMinutes -ge $AttenteMax) { throw "ABANDON : conditions jamais reunies en $AttenteMax min (inactif $idle s, RAM $lib Mo) ; rien n'a ete touche" }
    if ($env:FILE_PC_ARRET -and (Test-Path $env:FILE_PC_ARRET)) { throw 'ABANDON : arret demande par la file avant le lancement ; rien touche' }
    Start-Sleep 30
  }
  # 1. controles
  if ((Get-FileHash $Neuf -Algorithm SHA256).Hash -ne $ShaNeuf) { throw 'SHA-256 du jar 1.1.8 inattendu' }
  if (-not (Test-Path "$Mc\atheria-maj.desactive")) { throw 'copie non gelee : atheria-maj.desactive absent' }
  if (-not (Test-Path "$Mc\mods\atheria-maj.jar")) { throw 'mods\atheria-maj.jar absent' }
  $shaOrig = (Get-FileHash "$Mc\mods\atheria-maj.jar" -Algorithm SHA256).Hash; J "atheria-maj.jar d'origine SHA-256 $shaOrig" | Out-Null
  $conf = "$Mc\config\atheria-confiance.properties"; $tc = [IO.File]::ReadAllText($conf, $u8)
  if ($tc -notmatch '(?m)^version_accueil=1\s*$') { throw 'version_accueil=1 introuvable dans atheria-confiance.properties' }
  # 2. empreintes et copie de l'instance AVANT
  J 'empreintes avant...' | Out-Null; $avant = Empreintes "$Pv\empreintes-avant.txt"; J "empreintes avant : $($avant.Count) fichiers" | Out-Null
  & robocopy $Inst $Sauv /E /XD "$Mc\saves" "$Mc\videos" /COPY:DAT /DCOPY:T /R:1 /W:1 /NFL /NDL /NP /NJH | Out-Null
  if ($LASTEXITCODE -ge 8) { throw "copie de l'instance echouee (robocopy $LASTEXITCODE)" }
  J "copie de l'instance (sans saves ni videos) dans $Sauv" | Out-Null
  # 3. pose
  Move-Item "$Mc\mods\atheria-maj.jar" "$Ret\atheria-maj.jar"; $pose.jar = $true
  Copy-Item $Neuf "$Mc\mods\atheria-maj.jar"
  if ((Get-FileHash "$Mc\mods\atheria-maj.jar" -Algorithm SHA256).Hash -ne $ShaNeuf) { throw '1.1.8 mal pose' }
  Move-Item "$Mc\atheria-maj.desactive" "$Ret\atheria-maj.desactive"; $pose.desactive = $true
  Copy-Item $conf "$Ret\atheria-confiance.properties.avant"; $pose.conf = $true
  [IO.File]::WriteAllText($conf, [regex]::Replace($tc, '(?m)^version_accueil=1(\s*)$', 'version_accueil=0$1'), $u8)
  Copy-Item "$Inst\instance.cfg" "$Ret\instance.cfg.avant"; $pose.cfg = $true
  $ic = [IO.File]::ReadAllText("$Inst\instance.cfg", $u8)
  $ic = [regex]::Replace($ic, '(?m)^OverrideEnv=false', 'OverrideEnv=true'); $ic = [regex]::Replace($ic, '(?m)^Env=\{\}', 'Env="{\"JAVA_TOOL_OPTIONS\":\"-Datheria.maj.veilleMs=60000\"}"')
  [IO.File]::WriteAllText("$Inst\instance.cfg", $ic, $u8)
  J "pose : 1.1.8 dans mods\atheria-maj.jar (original range), atheria-maj.desactive range, version_accueil=0, instance.cfg : $((Select-String -Path "$Inst\instance.cfg" -Pattern '^(OverrideEnv|Env)=' | ForEach-Object Line) -join ' ; ')" | Out-Null
  # 4. le lancement unique
  $gS = "$Pv\guetteur"; $gp = Start-Process powershell.exe -ArgumentList "-NoProfile -ExecutionPolicy Bypass -File `"$Dir\garde-maj118-2412.ps1`" -Sortie `"$gS`" -MaxMin 17" -NoNewWindow -PassThru; J "guetteur de la fenetre atheria-maj demarre PID $($gp.Id)" | Out-Null
  & "$Dir\lancer-maj118-2412.ps1" -Instance 'Atheria-fps-2312-apres' -Nom "maj-118-$Lot" -Lancements 'menu' -MaxMin 15
  $code = $LASTEXITCODE; J "lanceur code $code" | Out-Null
  New-Item -ItemType File -Force "$gS\guetteur.stop" | Out-Null; if (-not $gp.WaitForExit(30000)) { Stop-Process -Id $gp.Id -Force -EA SilentlyContinue; J 'guetteur arrete de force' | Out-Null } else { J 'guetteur fini' | Out-Null }
  $pas = Get-ChildItem "$Dir\passes" -Directory -Filter "passe-maj-118-$Lot-*" | Sort-Object LastWriteTime | Select-Object -Last 1
  if ($pas) { Copy-Item $pas.FullName "$Pv\$($pas.Name)" -Recurse -Force; J "preuves du lanceur copiees : $($pas.Name)" | Out-Null }
} catch { $code = 1; J "ERREUR $_" | Out-Null } finally {
  # 5. remise en etat
  if ($pose.jar) { if (Test-Path "$Mc\mods\atheria-maj.jar") { Move-Item "$Mc\mods\atheria-maj.jar" "$Ret\atheria-maj-1.1.8-pose.jar" -Force }; Move-Item "$Ret\atheria-maj.jar" "$Mc\mods\atheria-maj.jar" }
  if ($pose.desactive -and -not (Test-Path "$Mc\atheria-maj.desactive")) { Move-Item "$Ret\atheria-maj.desactive" "$Mc\atheria-maj.desactive" }
  if ($pose.conf) { Copy-Item "$Mc\config\atheria-confiance.properties" "$Ret\atheria-confiance.properties.apres" -Force; Copy-Item "$Ret\atheria-confiance.properties.avant" "$Mc\config\atheria-confiance.properties" -Force }
  if ($pose.cfg) { Copy-Item "$Inst\instance.cfg" "$Ret\instance.cfg.apres" -Force; Copy-Item "$Ret\instance.cfg.avant" "$Inst\instance.cfg" -Force }
  if ($avant) {
    $apres = Empreintes "$Pv\empreintes-apres-essai.txt"; $d1 = Comparer $avant $apres
    $d1 | Set-Content "$Pv\differences-apres-essai.txt" -Encoding UTF8; J "differences apres l'essai (apres remise des 4 poses) : $($d1.Count)" | Out-Null
    foreach ($x in $d1) {
      $r = $x.Substring($x.IndexOf(' ') + 1)
      try {
        if ($x -like 'NOUVEAU *') { $c = "$Ret\nouveaux\$r"; New-Item -ItemType Directory -Force (Split-Path $c) | Out-Null; Move-Item "$Inst\$r" $c -Force; J "range (nouveau) $r" | Out-Null }
        elseif (Test-Path "$Sauv\$r") { $c = "$Ret\modifies-par-l-essai\$r"; if (Test-Path "$Inst\$r") { New-Item -ItemType Directory -Force (Split-Path $c) | Out-Null; Move-Item "$Inst\$r" $c -Force }; New-Item -ItemType Directory -Force (Split-Path "$Inst\$r") | Out-Null; Copy-Item "$Sauv\$r" "$Inst\$r" -Force; J "remis depuis la copie $r" | Out-Null }
        else { J "IMPOSSIBLE A REMETTRE (hors copie) $r" | Out-Null }
      } catch { J "remise $r echouee : $_" | Out-Null }
    }
    $fin = Empreintes "$Pv\empreintes-fin.txt"; $d2 = Comparer $avant $fin
    $d2 | Set-Content "$Pv\differences-fin.txt" -Encoding UTF8
    J "INSTANCE_REMISE identique=$($d2.Count -eq 0) ($($d2.Count) differences restantes, $($fin.Count) fichiers)" | Out-Null
  }
  J 'FIN' | Out-Null
}
exit $code
