# Kit videos 60 i/s Atheria : rejoue des scenes sur un serveur LOCAL (copie) et les filme.
# Aucun fichier n'est supprime : les fichiers remplaces sont sauvegardes puis remis, les ajouts sont renommes en *.kitoff.
# Usage :
#   powershell -ExecutionPolicy Bypass -File tourner.ps1 -Srv <copie du serveur> -Monde <copie gelee de la carte> -Jeu <instance\minecraft> -Instance Atheria-videos -Prism <prismlauncher.exe> [-Plans 04-arrivee-longoni,01-bakoutoubo] [-Fenetre] [-Audio "Mixage stereo (Realtek...)"]
param(
  [Parameter(Mandatory)][string]$Srv,
  [Parameter(Mandatory)][string]$Jeu,
  [Parameter(Mandatory)][string]$Instance,
  [Parameter(Mandatory)][string]$Prism,
  [string[]]$Plans = @(),
  [string]$Monde = '',
  [string]$Joueur = '',
  [string]$Ffmpeg = 'ffmpeg',
  [string]$Audio = '',
  [int]$Port = 25599,
  [switch]$Fenetre,
  [switch]$PrendreVerrou
)
$ErrorActionPreference = 'Stop'
$Kit = $PSScriptRoot
$Sortie = Join-Path $Kit 'sortie'; New-Item -ItemType Directory -Force $Sortie | Out-Null
$Journal = Join-Path $Sortie 'journal.txt'
function J($m) { $l = '{0:HH:mm:ss} {1}' -f (Get-Date), $m; Write-Host $l; Add-Content -Path $Journal -Value $l -Encoding UTF8 }

# Garde-fous : jamais le vrai serveur, jamais l'instance Atheria elle-meme
$srvFull = (Resolve-Path $Srv).Path.TrimEnd('\')
if ($srvFull -match '\\serveur$') { throw "Srv doit etre une COPIE du serveur, pas le dossier serveur lui-meme" }
if ($Instance -eq 'Atheria') { throw "Instance doit etre une copie (ex. Atheria-videos), pas Atheria" }

Add-Type @'
using System; using System.Runtime.InteropServices;
public static class Kb {
  [StructLayout(LayoutKind.Sequential)] public struct MI { public int dx, dy; public uint data, flags, time; public IntPtr extra; }
  [StructLayout(LayoutKind.Sequential)] public struct KI { public ushort vk, scan; public uint flags, time; public IntPtr extra; }
  [StructLayout(LayoutKind.Explicit)] public struct IN { [FieldOffset(0)] public uint type; [FieldOffset(8)] public MI mi; [FieldOffset(8)] public KI ki; }
  [DllImport("user32.dll")] public static extern uint SendInput(uint n, IN[] i, int size);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int c);
  [DllImport("user32.dll")] public static extern uint MapVirtualKey(uint c, uint t);
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h, IntPtr apres, int x, int y, int cx, int cy, uint f);
  [DllImport("user32.dll")] public static extern bool PostMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
  // touche et clic envoyes a la fenetre sans lui donner le focus
  public static void KeyPost(IntPtr h, ushort vk, bool up) {
    // lettres : place physique du clavier US (comme le jeu), quelle que soit la disposition AZERTY
    uint sc = MapVirtualKey(vk, 0);
    if (vk >= 0x41 && vk <= 0x5A) { int[] us = { 30, 48, 46, 32, 18, 33, 34, 35, 23, 36, 37, 38, 50, 49, 24, 25, 16, 19, 31, 20, 22, 47, 17, 45, 21, 44 }; sc = (uint)us[vk - 0x41]; }
    long l = 1L | ((long)sc << 16);
    if (vk >= 0x21 && vk <= 0x2E) l |= 1L << 24;
    if (up) l |= (1L << 30) | (1L << 31);
    PostMessage(h, up ? 0x101u : 0x100u, (IntPtr)vk, (IntPtr)l);
  }
  public static void ClickPost(IntPtr h, bool right, bool up) {
    IntPtr c = (IntPtr)((540 << 16) | 960);
    uint m = right ? (up ? 0x205u : 0x204u) : (up ? 0x202u : 0x201u);
    PostMessage(h, m, (IntPtr)(up ? 0 : (right ? 2 : 1)), c);
  }
  public static void Key(ushort vk, bool up) {
    var a = new IN[1]; a[0].type = 1; a[0].ki.vk = 0; a[0].ki.scan = (ushort)MapVirtualKey(vk, 0);
    a[0].ki.flags = 0x0008u | (up ? 0x0002u : 0u);
    if (vk >= 0x21 && vk <= 0x2E) a[0].ki.flags |= 0x0001u;
    SendInput(1, a, Marshal.SizeOf(typeof(IN)));
  }
  public static void Click(bool right, bool up) {
    var a = new IN[1]; a[0].type = 0; a[0].mi.flags = right ? (up ? 0x0010u : 0x0008u) : (up ? 0x0004u : 0x0002u);
    SendInput(1, a, Marshal.SizeOf(typeof(IN)));
  }
}
'@

$VK = @{ 'space' = 0x20; 'esc' = 0x1B; 'enter' = 0x0D; 'shift' = 0x10; 'ctrl' = 0x11; 'tab' = 0x09
  'f1' = 0x70; 'f2' = 0x71; 'f3' = 0x72; 'f5' = 0x74; 'f8' = 0x77; 'up' = 0x26; 'down' = 0x28; 'left' = 0x25; 'right' = 0x27 }
function VkDe($t) { $t = $t.ToLower(); if ($VK.ContainsKey($t)) { return $VK[$t] }; if ($t.Length -eq 1) { return [int][char]$t.ToUpper() }; throw "touche inconnue $t" }

# ---------- journal serveur (lecture incrementale) ----------
$script:logPos = 0L
function LogNouveau {
  $f = Join-Path $Srv 'logs\latest.log'; if (-not (Test-Path $f)) { return '' }
  $fs = [IO.File]::Open($f, 'Open', 'Read', 'ReadWrite,Delete')
  try {
    if ($fs.Length -lt $script:logPos) { $script:logPos = 0 }
    $fs.Seek($script:logPos, 'Begin') | Out-Null
    $r = New-Object IO.StreamReader($fs, [Text.Encoding]::UTF8); $t = $r.ReadToEnd(); $script:logPos = $fs.Length; return $t
  } finally { $fs.Close() }
}
$script:tampon = ''
function AttendreLog($regex, $maxS) {
  $t0 = Get-Date
  while (((Get-Date) - $t0).TotalSeconds -lt $maxS) {
    $script:tampon += (LogNouveau)
    $m = [regex]::Match($script:tampon, $regex)
    if ($m.Success) { $script:tampon = $script:tampon.Substring($m.Index + $m.Length); return $m }
    if ($script:tampon.Length -gt 200000) { $script:tampon = $script:tampon.Substring($script:tampon.Length - 20000) }
    Focus; Start-Sleep -Milliseconds 400
  }
  return $null
}

# ---------- surcouches de fichiers (sauvegarde + remise) ----------
$script:remise = New-Object System.Collections.ArrayList
function Surcouche($src, $dest, $etiquette) {
  if (-not (Test-Path $src)) { return }
  $sauve = Join-Path $Kit ("travail\sauve\" + $etiquette)
  Get-ChildItem $src -Recurse -File | ForEach-Object {
    $rel = $_.FullName.Substring((Resolve-Path $src).Path.Length).TrimStart('\')
    $d = Join-Path $dest $rel; New-Item -ItemType Directory -Force (Split-Path $d) | Out-Null
    if (Test-Path $d) {
      $b = Join-Path $sauve $rel
      if (-not (Test-Path $b)) { New-Item -ItemType Directory -Force (Split-Path $b) | Out-Null; Copy-Item $d $b }
      [void]$script:remise.Add(@{ d = $d; b = $b })
    } else { [void]$script:remise.Add(@{ d = $d; b = $null }) }
    Copy-Item $_.FullName $d -Force
  }
}
function ReglerFichier($chemin, $cle, $valeur, $sep, $etiquette) {
  $sauve = Join-Path $Kit ("travail\sauve\" + $etiquette + '\' + (Split-Path $chemin -Leaf))
  if ((Test-Path $chemin) -and -not (Test-Path $sauve)) { New-Item -ItemType Directory -Force (Split-Path $sauve) | Out-Null; Copy-Item $chemin $sauve }
  [void]$script:remise.Add(@{ d = $chemin; b = $(if (Test-Path $sauve) { $sauve } else { $null }) })
  $l = @(); if (Test-Path $chemin) { $l = @(Get-Content $chemin -Encoding UTF8) }
  $motif = '^\s*' + [regex]::Escape($cle) + '\s*' + [regex]::Escape($sep.Trim())
  $vu = $false; $l = $l | ForEach-Object { if ($_ -match $motif) { $vu = $true; ($_ -replace ('^(\s*)' + [regex]::Escape($cle) + '.*$'), ('${1}' + $cle + $sep + $valeur)) } else { $_ } }
  if (-not $vu) { $l = @($l) + ($cle + $sep + $valeur) }
  [IO.File]::WriteAllLines($chemin, [string[]]$l, (New-Object Text.UTF8Encoding $false))
}
function Desactiver($racine, $rel) {
  $d = Join-Path $racine $rel
  if (Test-Path $d) { $n = $d + '.kitpause'; Rename-Item $d (Split-Path $n -Leaf); [void]$script:remise.Add(@{ d = $n; renommer = $d }) }
}
function Remettre {
  for ($i = $script:remise.Count - 1; $i -ge 0; $i--) {
    $e = $script:remise[$i]
    if ($e.renommer) { if (Test-Path $e.d) { Rename-Item $e.d (Split-Path $e.renommer -Leaf) } }
    elseif ($e.b) { Copy-Item $e.b $e.d -Force }
    elseif (Test-Path $e.d) { $n = $e.d + '.kitoff'; if (Test-Path $n) { $n = $e.d + '.kitoff' + (Get-Date -Format 'HHmmss') }; Rename-Item $e.d (Split-Path $n -Leaf) }
  }
  $script:remise.Clear()
}

# ---------- UUID hors ligne (comme le serveur en online-mode=false) ----------
function UuidHorsLigne($nom) {
  $h = [Security.Cryptography.MD5]::Create().ComputeHash([Text.Encoding]::UTF8.GetBytes('OfflinePlayer:' + $nom))
  $h[6] = ($h[6] -band 0x0f) -bor 0x30; $h[8] = ($h[8] -band 0x3f) -bor 0x80
  $x = ($h | ForEach-Object { $_.ToString('x2') }) -join ''
  return '{0}-{1}-{2}-{3}-{4}' -f $x.Substring(0, 8), $x.Substring(8, 4), $x.Substring(12, 4), $x.Substring(16, 4), $x.Substring(20, 12)
}
function NomJoueur {
  if ($Joueur) { return $Joueur }
  $acc = Join-Path (Split-Path (Split-Path (Split-Path $Jeu))) 'accounts.json'
  if (Test-Path $acc) {
    try { $a = Get-Content $acc -Raw | ConvertFrom-Json; foreach ($c in $a.accounts) { if ($c.active -and $c.profile.name) { return $c.profile.name } }; foreach ($c in $a.accounts) { if ($c.profile.name) { return $c.profile.name } } } catch {}
  }
  return $null
}

# ---------- serveur ----------
$script:srvProc = $null
function Cmd($c) { if ($script:srvProc -and -not $script:srvProc.HasExited) { $script:srvProc.StandardInput.WriteLine($c); $script:srvProc.StandardInput.Flush() } }
function DemarrerServeur {
  $script:logPos = 0; $script:tampon = ''
  $old = Join-Path $Srv 'logs\latest.log'; if (Test-Path $old) { $script:logPos = (Get-Item $old).Length }
  $psi = New-Object Diagnostics.ProcessStartInfo
  $psi.FileName = 'cmd.exe'; $psi.Arguments = '/c run.bat nogui'; $psi.WorkingDirectory = $Srv
  $psi.UseShellExecute = $false; $psi.RedirectStandardInput = $true; $psi.CreateNoWindow = $false
  $script:srvProc = [Diagnostics.Process]::Start($psi)
  J "serveur lance (pid $($script:srvProc.Id))"
  Start-Sleep 8; $script:logPos = 0; $script:tampon = ''
  if (-not (AttendreLog 'Done \(' 600)) { throw "le serveur n'a pas demarre en 10 min (voir $Srv\logs\latest.log)" }
  J "serveur pret"
}
function ArreterServeur {
  if ($script:srvProc -and -not $script:srvProc.HasExited) { Cmd 'stop'; if (-not $script:srvProc.WaitForExit(180000)) { J "serveur lent a s'arreter" } }
  $script:srvProc = $null
}

# ---------- client ----------
# fenetre du jeu lance par ce script : titre libre (le pack le change), mais processus plus recent que le lancement
$script:lanceA = [datetime]::MaxValue
function FenetreJeu {
  Get-Process javaw, java -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowHandle -ne 0 -and $_.StartTime -gt $script:lanceA } | Sort-Object StartTime -Descending | Select-Object -First 1
}
# arriere-plan (demande de Mika 3/12) : la fenetre reste derriere, le focus est rendu a la fenetre d'avant
$script:avant = [IntPtr]::Zero
function Focus {
  $p = FenetreJeu; if (-not $p) { return }
  $h = $p.MainWindowHandle
  $f = [Kb]::GetForegroundWindow()
  if ($f -eq $h) { [Kb]::SetWindowPos($h, [IntPtr]1, 0, 0, 0, 0, 0x13) | Out-Null; if ($script:avant -ne [IntPtr]::Zero) { [Kb]::SetForegroundWindow($script:avant) | Out-Null } }
  else { $script:avant = $f }
}
function Touche($t, $tenir) { $p = FenetreJeu; if (-not $p) { return }; $h = $p.MainWindowHandle; $v = VkDe $t; [Kb]::KeyPost($h, $v, $false); Start-Sleep -Milliseconds ([int](1000 * $(if ($tenir) { $tenir } else { 0.06 }))); [Kb]::KeyPost($h, $v, $true) }
function Clic($b) { $p = FenetreJeu; if (-not $p) { return }; $h = $p.MainWindowHandle; $r = ($b -eq 'droit'); [Kb]::ClickPost($h, $r, $false); Start-Sleep -Milliseconds 50; [Kb]::ClickPost($h, $r, $true) }
function FermerClient {
  $p = FenetreJeu
  if ($p) { $p.CloseMainWindow() | Out-Null; if (-not $p.WaitForExit(60000)) { J "client toujours ouvert, fermeture forcee du jeu"; Stop-Process -Id $p.Id -Force } }
}

# ---------- ffmpeg ----------
$script:ff = $null
function Encodeur {
  $ErrorActionPreference = 'Continue'
  $t = cmd /c "`"$Ffmpeg`" -hide_banner -loglevel error -f lavfi -i color=c=black:s=256x256:d=0.2 -c:v h264_nvenc -f null - 2>&1"
  if ($LASTEXITCODE -eq 0) { return @('-c:v', 'h264_nvenc', '-preset', 'p5', '-rc', 'vbr', '-cq', '19', '-b:v', '0') }
  return @('-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18')
}
function DebutFilm($nom) {
  $f = Join-Path $Sortie ($nom + '.mkv'); if (Test-Path $f) { Rename-Item $f ($nom + '.ancien' + (Get-Date -Format 'HHmmss') + '.mkv') }
  $hj = (FenetreJeu).MainWindowHandle; if (-not $hj) { throw 'fenetre du jeu introuvable' }; J "fenetre du jeu : $((FenetreJeu).MainWindowTitle)"
  $a = @('-y', '-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', "gfxcapture=hwnd=${hj}:capture_cursor=0:max_framerate=60:width=-2:height=-2,hwdownload,format=bgra")
  if ($Audio) { $a += @('-thread_queue_size', '1024', '-f', 'dshow', '-i', "audio=$Audio", '-c:a', 'aac', '-b:a', '192k') }
  $a += (Encodeur); $a += @('-pix_fmt', 'yuv420p', $f)
  $psi = New-Object Diagnostics.ProcessStartInfo
  $psi.FileName = $Ffmpeg; $psi.Arguments = ($a | ForEach-Object { if ($_ -match '\s') { '"' + $_ + '"' } else { $_ } }) -join ' '
  $psi.UseShellExecute = $false; $psi.RedirectStandardInput = $true; $psi.CreateNoWindow = $true
  $script:ff = [Diagnostics.Process]::Start($psi); J "film $nom demarre"
  return $f
}
function FinFilm($mkv) {
  if ($script:ff -and -not $script:ff.HasExited) { $script:ff.StandardInput.Write('q'); $script:ff.StandardInput.Flush(); if (-not $script:ff.WaitForExit(30000)) { J "ffmpeg ne repond pas" } }
  $script:ff = $null
  $mp4 = [IO.Path]::ChangeExtension($mkv, '.mp4')
  if (Test-Path $mp4) { Rename-Item $mp4 ([IO.Path]::GetFileNameWithoutExtension($mp4) + '.ancien' + (Get-Date -Format 'HHmmss') + '.mp4') }
  $ErrorActionPreference = 'Continue'
  & $Ffmpeg -hide_banner -loglevel error -i $mkv -c copy -movflags +faststart $mp4
  J ("video : $mp4 ({0:n0} Mo)" -f ((Get-Item $mp4).Length / 1MB))
}

[void][Kb]::SetProcessDPIAware()
Add-Type -AssemblyName System.Windows.Forms
$script:ecran = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
# ---------- execution des etapes ----------
function Sub($s) { return ($s -replace '\bCapture\b', $script:joueur) }
function Etapes($liste, $fin) {
  foreach ($e in $liste) {
    if ((Get-Date) -gt $fin) { J "duree max atteinte"; return $false }
    if ($e -is [string]) { Cmd (Sub $e); Start-Sleep -Milliseconds 150; continue }
    $n = $e.PSObject.Properties.Name
    if ($n -contains 'fin') { return $false }
    elseif ($n -contains 'cmd') { Cmd (Sub $e.cmd); Start-Sleep -Milliseconds 150 }
    elseif ($n -contains 'attendre_log') { $m = AttendreLog (Sub $e.attendre_log) $(if ($e.max_s) { $e.max_s } else { 60 }); J ("log '{0}' : {1}" -f $e.attendre_log, $(if ($m) { 'vu' } else { 'PAS VU (on continue)' })) }
    elseif ($n -contains 'attendre') { Start-Sleep -Milliseconds ([int](1000 * $e.attendre)) }
    elseif ($n -contains 'touche') { Touche $e.touche $e.tenir }
    elseif ($n -contains 'clic') { Clic $e.clic }
    elseif ($n -contains 'tire') {
      # vise la cible, 3 tirs, degats, petit recul si l'arriere est libre
      $c = Sub $e.tire; $dg = $(if ($e.degats) { $e.degats } else { 40 })
      Cmd "execute as $($script:joueur) at @s run tp @s ~ ~ ~ facing entity $c eyes"; Start-Sleep -Milliseconds 300
      1..3 | ForEach-Object { Clic 'gauche'; Start-Sleep -Milliseconds 250 }
      Cmd "execute as $($script:joueur) at @s run damage $c $dg minecraft:player_attack by @s"
      Cmd "execute as $($script:joueur) at @s rotated ~ 0 if block ^ ^ ^-3 #minecraft:replaceable if block ^ ^1 ^-3 #minecraft:replaceable run tp @s ^ ^ ^-3"
    }
    elseif ($n -contains 'repeter') { for ($i = 0; $i -lt $e.repeter; $i++) { if (-not (Etapes $e.etapes $fin)) { return $false } } }
    elseif ($n -contains 'note') { J $e.note }
    else { J "etape inconnue : $($e | ConvertTo-Json -Compress)" }
  }
  return $true
}

# ---------- verrou PC (seulement avec -PrendreVerrou, hors file PC) ----------
$Verrou = Join-Path (Split-Path $Kit) 'pause-file.lock'
$script:monVerrou = $false
if ($PrendreVerrou) {
  J "attente du verrou $Verrou"
  $t0 = Get-Date
  while ($true) {
    $libre = $true
    if (Test-Path $Verrou) {
      $txt = Get-Content $Verrou -Raw -ErrorAction SilentlyContinue
      $m = [regex]::Match("$txt", 'PID (\d+)')
      if ($m.Success -and (Get-Process -Id ([int]$m.Groups[1].Value) -ErrorAction SilentlyContinue)) { $libre = $false }
      elseif (-not $m.Success) { $libre = $false }
    }
    $gros = Get-Process java, javaw -ErrorAction SilentlyContinue | Where-Object { $_.WorkingSet64 -gt 1GB }
    if ($libre -and -not $gros) {
      try { $fs = [IO.File]::Open($Verrou, 'CreateNew', 'Write'); $b = [Text.Encoding]::UTF8.GetBytes("videos-60fps PID $PID " + (Get-Date -Format s)); $fs.Write($b, 0, $b.Length); $fs.Close(); $script:monVerrou = $true; break } catch { }
    }
    if (((Get-Date) - $t0).TotalHours -gt 12) { throw "verrou jamais libre en 12 h" }
    Start-Sleep -Seconds 120
  }
  J "verrou pris"
}
function RendreVerrou { if ($script:monVerrou -and (Test-Path $Verrou) -and ((Get-Content $Verrou -Raw) -match "PID $PID ")) { Move-Item $Verrou (Join-Path $Kit ('sortie\verrou-rendu-' + (Get-Date -Format 'HHmmss') + '.txt')) } }

# ---------- preparation unique ----------
$script:joueur = NomJoueur
if (-not $script:joueur) { throw "nom du joueur introuvable dans accounts.json de Prism : passer par -Joueur" }
$uuid = UuidHorsLigne $script:joueur
J "joueur $($script:joueur) (uuid hors ligne $uuid)"
# monde : une copie de travail world-video, faite une fois depuis la copie gelee (jamais la copie gelee elle-meme)
$wv = Join-Path $Srv 'world-video'
if (-not (Test-Path (Join-Path $wv 'level.dat'))) {
  if (-not $Monde) { throw "world-video absent : passer -Monde <copie gelee>" }
  J "copie du monde vers $wv"; robocopy $Monde $wv /E /NFL /NDL /NJH /NJS /R:1 /W:1 | Out-Null
  if (-not (Test-Path (Join-Path $wv 'level.dat'))) { throw "copie du monde ratee" }
}
$Plans = @($Plans | ForEach-Object { $_ -split ',' } | ForEach-Object { $_.Trim() } | Where-Object { $_ })
$tousPlans = Get-ChildItem (Join-Path $Kit 'plans') -Directory | Sort-Object Name
if ($Plans.Count -gt 0) { $tousPlans = $tousPlans | Where-Object { $Plans -contains $_.Name } }

foreach ($dir in $tousPlans) {
  $plan = Get-Content (Join-Path $dir.FullName 'plan.json') -Raw -Encoding UTF8 | ConvertFrom-Json
  $nom = $dir.Name; J "===== plan $nom ====="
  try {
    # serveur local : reglages de la COPIE seulement
    $sp = Join-Path $Srv 'server.properties'
    foreach ($kv in @(@('online-mode', 'false'), @('server-port', "$Port"), @('difficulty', 'hard'), @('white-list', 'false'), @('enforce-whitelist', 'false'), @('spawn-protection', '0'), @('level-name', 'world-video'), @('motd', 'Atheria videos (local)'), @('max-players', '2'), @('server-ip', '127.0.0.1'))) { ReglerFichier $sp $kv[0] $kv[1] '=' $nom }
    foreach ($r in @($plan.desactiver)) { if ($r) { Desactiver $Srv $r; Desactiver $Jeu $r } }
    if ($plan.commun) { Surcouche (Join-Path $Kit 'commun\serveur') $Srv "$nom-srv"; Surcouche (Join-Path $Kit 'commun\client') $Jeu "$nom-jeu" }
    Surcouche (Join-Path $dir.FullName 'serveur') $Srv "$nom-srv"
    Surcouche (Join-Path $dir.FullName 'client') $Jeu "$nom-jeu"
    # vue et options client
    $ss = Join-Path $Jeu 'config\shouldersurfing-client.toml'
    if (Test-Path $ss) {
      $v = $(if ($plan.vue -eq 'epaule') { '"SHOULDER_SURFING"' } else { '"FIRST_PERSON"' })
      ReglerFichier $ss 'default_perspective' $v ' = ' $nom; ReglerFichier $ss 'remember_last_perspective' 'false' ' = ' $nom
    }
    $op = Join-Path $Jeu 'options.txt'
    ReglerFichier $op 'pauseOnLostFocus' 'false' ':' $nom
    ReglerFichier $op 'fullscreen' $(if ($Fenetre) { 'false' } else { 'true' }) ':' $nom
    ReglerFichier $op 'hideGui' $(if ($plan.hud -eq $false) { 'true' } else { 'false' }) ':' $nom
    # joueur : neuf (fichier mis de cote) ou etat du banc des demos
    $pd = Join-Path $Srv 'world-video\playerdata'; New-Item -ItemType Directory -Force $pd | Out-Null
    $pf = Join-Path $pd "$uuid.dat"
    if (Test-Path $pf) { Rename-Item $pf ("$uuid.dat.avant-" + $nom + (Get-Date -Format '-HHmmss')) }
    # le jeu relit uuid.dat_old quand uuid.dat manque : a mettre de cote aussi (et progres/stats pour un joueur neuf)
    $autres = @("$pd\$uuid.dat_old"); if ($plan.joueur_neuf) { $autres += @((Join-Path $Srv "world-video\advancements\$uuid.json"), (Join-Path $Srv "world-video\stats\$uuid.json")) }
    foreach ($x in $autres) { if (Test-Path $x) { Rename-Item $x ((Split-Path $x -Leaf) + '.avant-' + $nom + (Get-Date -Format '-HHmmss')) } }
    if ($plan.joueur -eq 'banc') { Copy-Item (Join-Path $Kit 'commun\joueur\joueur-banc.dat') $pf }

    DemarrerServeur
    foreach ($c in @('difficulty hard', "op $($script:joueur)")) { Cmd $c }
    J "lancement du jeu"
    $script:avant = [Kb]::GetForegroundWindow(); $script:lanceA = Get-Date
    Start-Process -FilePath $Prism -ArgumentList @('--launch', "`"$Instance`"", '--server', "127.0.0.1:$Port")
    if (-not (AttendreLog ([regex]::Escape($script:joueur) + ' joined the game') 600)) { throw "le jeu ne s'est pas connecte en 10 min" }
    J "joueur connecte"; Start-Sleep -Seconds $(if ($plan.chargement_s) { $plan.chargement_s } else { 40 })
    Focus
    $fin = (Get-Date).AddSeconds(3600)
    [void](Etapes $plan.avant $fin)
    $mkv = DebutFilm ('demo-' + $plan.nom)
    $fin = (Get-Date).AddSeconds($plan.duree_max_s)
    try { [void](Etapes $plan.etapes $fin) } finally { FinFilm $mkv }
  } catch { J "ERREUR plan $nom : $_" }
  finally {
    if ($script:ff) { FinFilm $mkv }
    FermerClient; ArreterServeur; Remettre
    J "plan $nom termine, fichiers remis"
  }
}
J "fini. Videos dans $Sortie"
RendreVerrou
