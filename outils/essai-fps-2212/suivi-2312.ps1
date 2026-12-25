# Suivi EN DIRECT de la file PC (demande de Mika 23/12 : ne pas attendre la fin d'un essai pour voir qu'il est bloque).
# Toutes les 90 s : capture JPG 1280x720 de la fenetre du jeu dans preuves\suivi-<travail>\ ; toutes les 15 s : le journal du jeu et celui du travail.
# Sort avec : 0 = travail fini ; 5 = RIEN NE BOUGE depuis -Fige s (ni latest.log, ni journal du travail) ; 6 = erreur grave vue dans latest.log ;
# 3 = Minecraft hors file (file mise en pause avant de sortir) ; 2 = point d'etape apres -MaxMin (pour regarder la capture) ; 4 = file vide.
# Ne ferme jamais rien lui-meme, sauf la mise en pause (travaux en attente ranges, rien supprime).
param([double]$MaxMin = 6, [int]$Fige = 180, [int]$RamMin = 2500)
$ErrorActionPreference = 'Continue'
$Rac = 'C:\Users\El-Afdal\Desktop\Atheria Zombie Edition'; $Fp = "$Rac\outils\file-pc"; $FF = "$Rac\outils\ffmpeg\bin\ffmpeg.exe"
$Jrn = "$Rac\outils\essai-fps-2212\passes\veille-2312.txt"
function J($t) { $l = "$(Get-Date -Format 'HH:mm:ss') $t"; try { Add-Content -Path $Jrn -Value $l -Encoding UTF8 } catch {}; Write-Output $l }
function Libre { [int]((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory / 1KB) }
$debut = Get-Date; $dernImg = Get-Date '2000-01-01'; $suspect = 0; $videDepuis = $null; $lu = -1; $logVu = ''; $jeuDepuis = $null; $progres = Get-Date; $derniereImg = ''
$vusFini = @{}; foreach ($f in @(Get-ChildItem "$Fp\fini" -Filter '*.resultat.json')) { $vusFini[$f.Name] = 1 }
function Resume($pourquoi) {
  J $pourquoi
  if ($script:cours) { J "travail : $($script:cours) ; jeu PID $($script:gp) ; RAM libre $(Libre) Mo ; derniere capture : $($script:derniereImg)" }
  if ($script:log -and (Test-Path $script:log)) { try { $fs = [IO.File]::Open($script:log, 'Open', 'Read', 'ReadWrite,Delete'); $tx = (New-Object IO.StreamReader($fs)).ReadToEnd(); $fs.Close(); Write-Output "--- latest.log (modifie $((Get-Item $script:log).LastWriteTime.ToString('HH:mm:ss')))"; ($tx -split "`n") | Where-Object { $_ -notmatch '^\s+at |^\s*$' } | Select-Object -Last 8 | ForEach-Object { Write-Output $_.Substring(0, [Math]::Min(200, $_.Length)).TrimEnd() } } catch {} }
  if ($script:jt -and (Test-Path $script:jt)) { Write-Output "--- journal du travail (modifie $((Get-Item $script:jt).LastWriteTime.ToString('HH:mm:ss')))"; Get-Content $script:jt -Tail 8 | ForEach-Object { Write-Output $_.Substring(0, [Math]::Min(200, $_.Length)) } }
}
$script:cours = ''; $script:gp = 0; $script:log = ''; $script:jt = ''
while ($true) {
  Start-Sleep -Seconds 15
  $lp = 0; try { $lp = [int]([regex]::Match((Get-Content "$Fp\lanceur.pid" -Raw), '\d+').Value) } catch {}
  $tous = @(Get-CimInstance Win32_Process -Property ProcessId, ParentProcessId, Name, CommandLine, WorkingSetSize, CreationDate)
  $ids = @($lp); for ($k = 0; $k -lt 8; $k++) { $ids += @($tous | Where-Object { $ids -contains $_.ParentProcessId -and $ids -notcontains $_.ProcessId } | ForEach-Object { $_.ProcessId }) }
  $jeux = @($tous | Where-Object { $_.Name -match '^javaw?\.exe$' -and $_.CommandLine -match 'minecraft|neoforge|ModrinthApp|fml' })
  $etr = @($jeux | Where-Object { $ids -notcontains $_.ProcessId })
  if ($etr.Count) { $suspect++ } else { $suspect = 0 }
  if ($suspect -ge 2) {
    $lib = Libre; J "MINECRAFT HORS FILE : $(($etr | ForEach-Object { "PID $($_.ProcessId) $([int]($_.WorkingSetSize/1MB)) Mo" }) -join ' ; ') ; RAM libre $lib Mo"
    $att = @(Get-ChildItem "$Fp\attente" -Filter '*.json'); if ($att.Count) { $pz = "$Fp\attente-en-pause-$(Get-Date -Format 'yyyyMMdd-HHmm')"; New-Item -ItemType Directory -Force $pz | Out-Null; foreach ($a in $att) { Move-Item $a.FullName $pz }; J "PAUSE : $($att.Count) travaux ranges dans $pz" }
    foreach ($c in @(Get-ChildItem "$Fp\en-cours" -Filter '*.json')) { if ($lib -lt $RamMin) { Set-Content "$Fp\en-cours\$($c.BaseName).annuler" 'jeu de Mika ouvert : memoire' -Encoding ASCII; J "ARRET DEMANDE : $($c.BaseName)" } else { J "EN COURS LAISSE : $($c.BaseName)" } }
    exit 3
  }
  foreach ($f in @(Get-ChildItem "$Fp\fini" -Filter '*.resultat.json')) { if (-not $vusFini[$f.Name]) { $vusFini[$f.Name] = 1; try { $r = Get-Content $f.FullName -Raw | ConvertFrom-Json; Resume "FINI $($r.id) statut=$($r.statut) code=$($r.code) duree=$($r.duree_min) min $($r.raison)" } catch { J "FINI $($f.Name)" }; J "en attente : $((Get-ChildItem "$Fp\attente" -Filter '*.json' | ForEach-Object BaseName) -join ', ')"; exit 0 } }
  $c = @(Get-ChildItem "$Fp\en-cours" -Filter '*.json') | Select-Object -First 1
  if (-not $c) { if (-not @(Get-ChildItem "$Fp\attente" -Filter '*.json').Count) { if (-not $videDepuis) { $videDepuis = Get-Date } elseif (((Get-Date) - $videDepuis).TotalSeconds -gt 60) { J 'file vide'; exit 4 } }; $progres = Get-Date; continue }
  $videDepuis = $null
  if ($c.BaseName -ne $script:cours) { $script:cours = $c.BaseName; $script:jt = "$Fp\journaux\$($c.BaseName).txt"; $script:gp = 0; $script:log = ''; $lu = -1; $jeuDepuis = $null; $progres = Get-Date; J "SUIVI de $($c.BaseName)" }
  $g = $jeux | Where-Object { $ids -contains $_.ProcessId -and $_.CommandLine -notmatch 'installateur\.jar|packwiz-installer' } | Sort-Object WorkingSetSize -Descending | Select-Object -First 1
  if ($g) {
    if ($g.ProcessId -ne $script:gp) { $script:gp = $g.ProcessId; $jeuDepuis = Get-Date; if ($g.CommandLine -match 'instances[\\/]([^\\/"]+)[\\/]minecraft') { $script:log = "$Rac\instances\$($Matches[1])\minecraft\logs\latest.log" }; if (-not $script:log) { $script:log = (Get-ChildItem "$Rac\instances\*\minecraft\logs\latest.log" | Sort-Object LastWriteTime -Descending | Select-Object -First 1).FullName }; $lu = -1; J "jeu PID $($g.ProcessId), journal $($script:log)" }
    $script:log = (Get-ChildItem "$Rac\instances\*\minecraft\logs\latest.log" | Sort-Object LastWriteTime -Descending | Select-Object -First 1).FullName
    $nomT = ($script:cours -replace '^\d-\d{8}-\d{6}-', ''); $Pv = "$Rac\outils\essai-fps-2212\preuves\suivi-$nomT"
    if (((Get-Date) - $dernImg).TotalSeconds -ge 90) {
      $dernImg = Get-Date; $h = (Get-Process -Id $g.ProcessId -EA SilentlyContinue).MainWindowHandle
      if ($h -and $h -ne [IntPtr]::Zero) { New-Item -ItemType Directory -Force $Pv | Out-Null; $img = "$Pv\suivi-$(Get-Date -Format HHmmss).jpg"; try { $pi = Start-Process $FF -ArgumentList "-y -hide_banner -loglevel error -f lavfi -i `"gfxcapture=hwnd=$($h.ToInt64()):capture_cursor=0,hwdownload,format=bgra,scale=1280:720`" -frames:v 1 -q:v 4 `"$img`"" -NoNewWindow -PassThru; if (-not $pi.WaitForExit(15000)) { Stop-Process -Id $pi.Id -Force }; if (Test-Path $img) { $script:derniereImg = $img } } catch {} }
    }
    # progres = le journal du jeu ou celui du travail a bouge
    $tl = if ($script:log -and (Test-Path $script:log)) { (Get-Item $script:log).LastWriteTime } else { Get-Date '2000-01-01' }
    $tj = if (Test-Path $script:jt) { (Get-Item $script:jt).LastWriteTime } else { Get-Date '2000-01-01' }
    $dern = @($tl, $tj, $jeuDepuis) | Sort-Object | Select-Object -Last 1
    if ($dern -gt $progres) { $progres = $dern }
    # erreurs graves dans les nouvelles lignes du journal du jeu
    if ($script:log -and (Test-Path $script:log)) { try { $fs = [IO.File]::Open($script:log, 'Open', 'Read', 'ReadWrite,Delete'); $tx = (New-Object IO.StreamReader($fs)).ReadToEnd(); $fs.Close(); if ($lu -lt 0 -or $tx.Length -lt $lu) { $lu = 0 }; $nv = $tx.Substring($lu); $lu = $tx.Length
        $m = [regex]::Match($nv, '.*(Registry loading errors|Failed to load registries|Crash report saved|Reported exception thrown|OutOfMemoryError|Preparing crash report).*'); if ($m.Success) { Resume "ERREUR GRAVE dans le journal du jeu : $($m.Value.Substring(0, [Math]::Min(220, $m.Value.Length)).Trim())"; exit 6 } } catch {} }
    if (((Get-Date) - $progres).TotalSeconds -gt $Fige) { Resume "RIEN NE BOUGE depuis $([int]((Get-Date) - $progres).TotalSeconds) s (journal du jeu et journal du travail figes)"; exit 5 }
  } else { $progres = Get-Date }
  if (((Get-Date) - $debut).TotalMinutes -gt $MaxMin) { Resume "point d'etape"; exit 2 }
}
