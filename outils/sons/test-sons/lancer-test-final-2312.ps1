# Test des sons sur la COPIE Atheria-Test-Sons. Lancé par la file PC (verrou "file", client Prism).
# Ne touche ni l'instance Atheria ni le serveur. Le scénario est dans kubejs\client_scripts\zz_test_sons.js de la copie.
# 02/12 : le java du jeu est repéré comme DESCENDANT de notre Prism (sa ligne de commande ne contient pas le chemin de
# l'instance), et il est TOUJOURS fermé par son PID dans le finally, de force au plus tard 14 min après le lancement.
$ErrorActionPreference = 'Continue'
$Racine = 'C:\Users\El-Afdal\Desktop\Atheria Zombie Edition'
$Inst = 'Atheria-Test-Sons'
$M = "$Racine\instances\$Inst\minecraft"
$Sortie = "$Racine\outils\sons\inventaire\test-final-2312"
$Prism = 'C:\Users\El-Afdal\AppData\Local\Programs\PrismLauncher\prismlauncher.exe'
$DelaiMaxMin = 15
$FF = 'C:\Users\El-Afdal\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.1-full_build\bin\ffmpeg.exe'
$Film = "$Racine\outils\test-beta\A REGARDER\sons-2312"
New-Item -ItemType Directory -Force $Film | Out-Null
New-Item -ItemType Directory -Force $Sortie | Out-Null
$Journal = "$Sortie\journal-lanceur.txt"
function J($t) { "$(Get-Date -Format 'HH:mm:ss') $t" | Tee-Object -FilePath $Journal -Append }
# java descendants d'un PID (enfants, petits-enfants), créés après $Depuis
function JavaDescendants($racinePid, $Depuis) {
  $tous = @(Get-CimInstance Win32_Process)
  # les java deja vus servent aussi de racines : si le jeu se relance puis que l'ancien java meurt, on garde le nouveau
  $ids = @($racinePid) + @($jeux.Keys | ForEach-Object { [uint32]$_ }); $res = @(); $ajout = $true
  while ($ajout) {
    $ajout = $false
    foreach ($p in $tous) {
      if ($ids -contains $p.ParentProcessId -and -not ($ids -contains $p.ProcessId) -and $p.CreationDate -ge $Depuis) {
        $ids += $p.ProcessId; $ajout = $true
        if ($p.Name -match '^javaw?\.exe$') { $res += $p }
      }
    }
  }
  return $res
}

. "$PSScriptRoot\inactivite.ps1"
Add-Type -TypeDefinition 'using System;using System.Runtime.InteropServices;public class WN{[DllImport("user32.dll",EntryPoint="GetWindowLongPtrW")]public static extern IntPtr Get(IntPtr h,int i);[DllImport("user32.dll",EntryPoint="SetWindowLongPtrW")]public static extern IntPtr Set(IntPtr h,int i,IntPtr v);[DllImport("user32.dll")]public static extern IntPtr GetShellWindow();[DllImport("user32.dll")]public static extern bool SetLayeredWindowAttributes(IntPtr h,uint k,byte a,uint f);[DllImport("user32.dll")]public static extern bool SetWindowPos(IntPtr h,IntPtr a,int x,int y,int cx,int cy,uint f);public static void SansFocus(IntPtr h){long e=Get(h,-20).ToInt64();long v=e|0x08000000L|0x20L|0x80000L;if(v!=e){Set(h,-20,new IntPtr(v));SetLayeredWindowAttributes(h,0,255,2);}}}'
J "debut du test (session Windows $((Get-Process -Id $PID).SessionId), inactivite $(Get-Inactivite) s)"
# Mika actif : on rend la main tout de suite, le guetteur redéposera
$libre = "$PSScriptRoot\pc-libre.txt"   # 13/12 : Mika a dit « le pc est libre » ; vaut 15 min
$ok = (Test-Path $libre) -and ((Get-Date) - (Get-Item $libre).LastWriteTime).TotalMinutes -lt 15
if ((Get-Inactivite) -lt 900 -and -not $ok) { J "REFUS : Mika est actif, rien lance"; exit 3 }
if (Test-Path "$M\saves\test-sons") { $n = "$M\saves\test-sons-avant-$(Get-Date -Format 'HHmmss')"; Rename-Item "$M\saves\test-sons" $n; J "ancien monde renomme en $n" }
if (Test-Path "$M\logs") { $n = "$M\logs-avant-$(Get-Date -Format 'HHmmss')"; Rename-Item "$M\logs" $n; J "anciens journaux renommes en $n" }

$T0 = Get-Date
$pp = $null
$jeux = @{}   # PID -> heure de création, tous les java du jeu vus (le jeu peut se relancer une fois)
try {
  $pp = Start-Process $Prism -ArgumentList @('--launch', $Inst) -WindowStyle Minimized -PassThru
  J "Prism lance PID $($pp.Id)"
  $vu = $false; $finJeu = $null; $discret = @{}; $place = @{}; $filmLance = $false; $procImage = $null; $procSon = $null
  while (((Get-Date) - $T0).TotalMinutes -lt $DelaiMaxMin) {
    Start-Sleep -Seconds 1
    foreach ($id in @($jeux.Keys)) {
      $g = Get-Process -Id $id -ErrorAction SilentlyContinue
      if (-not $g) { continue }
      if (-not $discret[$id]) { $discret[$id] = Get-Date; try { $g.PriorityClass = 'BelowNormal'; J "priorite BelowNormal pour $id" } catch { J "priorite : $_" } }
      # fenêtre réduite sans activation, pendant les 4 premières minutes seulement (fenêtre de chargement puis du jeu)
      if ($g.MainWindowHandle -ne [IntPtr]::Zero -and $place[$id] -ne $g.MainWindowHandle) { try { [WN]::SansFocus($g.MainWindowHandle) } catch {}; if ([Disc]::IsIconic($g.MainWindowHandle)) { [void][Disc]::ShowWindowAsync($g.MainWindowHandle, 4) }; [void][WN]::SetWindowPos($g.MainWindowHandle, [IntPtr](-1), 0, 0, 2560, 1440, 0x0010); $place[$id] = $g.MainWindowHandle; J "fenetre placee au premier plan sans focus ($id)" }
      if (-not $filmLance -and $place[$id]) { $filmLance = $true; $V0 = [double]([DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()) / 1000
        $procImage = Start-Process $FF -ArgumentList @('-hide_banner','-loglevel','error','-y','-f','lavfi','-i','ddagrab=output_idx=0:framerate=60:draw_mouse=0','-c:v','h264_nvenc','-preset','p4','-cq','23',"`"$Film\image.mkv`"") -WindowStyle Hidden -PassThru
        $procSon = Start-Process 'py' -ArgumentList @("`"$PSScriptRoot\enregistrer-son-2312.py`"","`"$Film\son.wav`"","`"$Film\stop-son`"",'1000') -WindowStyle Hidden -PassThru
        "$V0" | Out-File "$Film\image.debut.txt" -Encoding ascii; J "film demarre : ffmpeg $($procImage.Id), son $($procSon.Id)" }
    }
    if ($env:FILE_PC_ARRET -and (Test-Path $env:FILE_PC_ARRET)) { J "arret demande par la file"; break }
    $js = @(JavaDescendants $pp.Id $T0)
    foreach ($p in $js) { if (-not $jeux.ContainsKey([int]$p.ProcessId)) { $jeux[[int]$p.ProcessId] = $p.CreationDate; J "jeu demarre PID $($p.ProcessId)" } }
    $vivants = @($jeux.Keys | Where-Object { Get-Process -Id $_ -ErrorAction SilentlyContinue })
    if ($vivants.Count -gt 0) { $vu = $true; $finJeu = $null; continue }
    if ($vu) {
      if (-not $finJeu) { $finJeu = Get-Date }
      if (((Get-Date) - $finJeu).TotalSeconds -ge 60) { J "jeu termine"; break }
    } elseif (((Get-Date) - $T0).TotalMinutes -gt 6) { J "ECHEC : le jeu ne demarre pas"; break }
  }
  if (((Get-Date) - $T0).TotalMinutes -ge $DelaiMaxMin) { J "delai maximum de $DelaiMaxMin min atteint" }
} catch { J "ERREUR $_ ligne $($_.InvocationInfo.ScriptLineNumber)" } finally {
  # fermeture garantie : uniquement nos PID (descendants de notre Prism, vérifiés par heure de création)
  foreach ($p in @(JavaDescendants $(if ($pp) { $pp.Id } else { -1 }) $T0)) { if (-not $jeux.ContainsKey([int]$p.ProcessId)) { $jeux[[int]$p.ProcessId] = $p.CreationDate } }
  foreach ($id in @($jeux.Keys)) {
    $pr = Get-CimInstance Win32_Process -Filter "ProcessId=$id" -ErrorAction SilentlyContinue
    if ($pr -and $pr.CreationDate -eq $jeux[$id]) { J "fermeture forcee de notre java $id"; Stop-Process -Id $id -Force -ErrorAction SilentlyContinue }
  }
  if ($pp -and -not $pp.HasExited) { J "fermeture de notre Prism $($pp.Id)"; Stop-Process -Id $pp.Id -Force -ErrorAction SilentlyContinue }
  # fin du film : son par fichier stop, image par PID (mkv lisible meme coupe)
  if ($procSon) { New-Item -ItemType File -Force "$Film\stop-son" | Out-Null; $procSon.WaitForExit(15000) | Out-Null; if (-not $procSon.HasExited) { Stop-Process -Id $procSon.Id -Force }; J "son arrete" }
  if ($procImage -and -not $procImage.HasExited) { Stop-Process -Id $procImage.Id -Force; J "image arretee ($($procImage.Id))" }
  J "duree totale $([int]((Get-Date) - $T0).TotalSeconds) s"
  foreach ($f in @('logs\latest.log', 'logs\kubejs\client.log', 'logs\kubejs\server.log', 'logs\kubejs\startup.log')) {
    if (Test-Path "$M\$f") { Copy-Item "$M\$f" "$Sortie\$((Split-Path $f -Leaf))" -Force }
  }
  J "journaux copies dans $Sortie"
}
