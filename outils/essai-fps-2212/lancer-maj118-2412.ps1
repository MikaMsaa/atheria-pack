# 24/12 : copie de lancer-annuler-2312.ps1 pour l'essai atheria-maj 1.1.8 (veilleMs) : AUCUN clic dans la fenetre atheria-maj (on attend l'ecran « Pas de reponse »),
#  releves EnumWindows + WS_EX_TOPMOST a l'ouverture et 30 s apres (avant tout changement de style), captures fenetre + bureau, film de la fenetre atheria-maj,
#  jeu pose JUSTE SOUS les fenetres « toujours devant » (HWND_TOP, jamais actif) tant que la fenetre atheria-maj est ouverte, lignes de atheria-maj.log suivies.
# 23/12 : copie de lancer-fps-2312.ps1 pour l'essai du bouton Annuler (atheria_accueil 1.0.15) : -Lancements "serveur:127.0.0.1:1" = Prism --server (quickPlayMultiplayer), film de la fenetre du menu a 25 s apres « Connecting to ».
# 23/12 : copie de essais-2212\lancer-essai.ps1 pour l'essai FPS sous l'orage (sorties dans outils\essai-fps-2212\passes).
#  -Film : film 60 i/s de la fenetre du jeu seule (gfxcapture + NVENC) de « [FPS] phase A » a « [FPS] termine ».
#  -Fps : fin a « [FPS] termine » (phase H du losange comprise) ; captures au milieu de A, B, C et en H loin/pres.
# Essais PC du 22/12 (lance par la file PC, verrou "file", client Prism). Travaille sur une COPIE d'instance seulement.
#  -Lancements "menu;menu"            : deux lancements successifs jusqu'a l'ecran titre (mise a jour atheria-maj puis jeu relance)
#  -Lancements "menu;monde:beta-test"  : menu, puis entree dans un monde solo (--world)
#  -Fps                               : dans le monde, attend la ligne « [FPS] fin » du script d'essai (captures au milieu des phases)
# Fenetre du jeu jamais active et traversable par la souris (meme bloc WN que pilote.ps1), posee au fond, client 1920x1080.
# Fermeture garantie dans le finally : seulement nos java (descendants de notre Prism, crees apres le depart) et notre Prism, par PID.
param([Parameter(Mandatory = $true)][string]$Instance, [Parameter(Mandatory = $true)][string]$Nom, [string]$Lancements = 'menu', [int]$MaxMin = 40, [switch]$Fps, [switch]$Film, [int]$Largeur = 2560, [int]$Hauteur = 1440)
$script:LX = $Largeur; $script:LY = $Hauteur
$ErrorActionPreference = 'Stop'
$Rac = 'C:\Users\El-Afdal\Desktop\Atheria Zombie Edition'; $Dir = "$Rac\outils\essai-fps-2212\passes"
$Inst = "$Rac\instances\$Instance"; $Mc = "$Inst\minecraft"; $LogCli = "$Mc\logs\latest.log"
$Prism = "$env:LOCALAPPDATA\Programs\PrismLauncher\prismlauncher.exe"; $FFexe = "$Rac\outils\ffmpeg\bin\ffmpeg.exe"
$Horo = Get-Date -Format 'yyyyMMdd-HHmmss'; $Sortie = "$Dir\passe-$Nom-$Horo"; New-Item -ItemType Directory -Force $Sortie, "$Sortie\captures" | Out-Null
$Jrn = "$Sortie\journal.txt"; $Csv = "$Sortie\memoire.csv"
function J($t) { $l = "$(Get-Date -Format HH:mm:ss) $t"; for ($k = 0; $k -lt 5; $k++) { try { Add-Content -Path $Jrn -Value $l -Encoding UTF8 -ErrorAction Stop; break } catch { Start-Sleep -Milliseconds 200 } }; $l }
function Libre { [int]((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory / 1KB) }
function LireTexte($f) { try { $fs = [IO.File]::Open($f, 'Open', 'Read', 'ReadWrite,Delete'); $sr = New-Object IO.StreamReader($fs); $tx = $sr.ReadToEnd(); $fs.Close(); $tx } catch { '' } }
function TailleMo($d) { if (-not (Test-Path $d)) { return 0 }; [int]((Get-ChildItem $d -Recurse -File -Force -EA SilentlyContinue | Measure-Object Length -Sum).Sum / 1MB) }
Add-Type -TypeDefinition 'using System;using System.Runtime.InteropServices;public class WB{[StructLayout(LayoutKind.Sequential)]public struct RECT{public int L,T,R,B;}[DllImport("user32.dll")]public static extern bool GetClientRect(IntPtr h,out RECT r);[DllImport("user32.dll")]public static extern bool GetWindowRect(IntPtr h,out RECT r);[DllImport("user32.dll")]public static extern bool SetWindowPos(IntPtr h,IntPtr a,int x,int y,int w,int t,uint f);[DllImport("user32.dll")]public static extern bool SetProcessDPIAware();[DllImport("user32.dll")]public static extern IntPtr GetForegroundWindow();[DllImport("user32.dll")]public static extern bool SetForegroundWindow(IntPtr h);[DllImport("user32.dll")]public static extern bool IsIconic(IntPtr h);[DllImport("user32.dll")]public static extern bool ShowWindow(IntPtr h,int c);[DllImport("user32.dll")]public static extern bool PostMessage(IntPtr h,uint m,IntPtr w,IntPtr l);}'
[void][WB]::SetProcessDPIAware()
Add-Type -TypeDefinition 'using System;using System.Runtime.InteropServices;public class WF{[DllImport("user32.dll")]public static extern void keybd_event(byte k,byte s,uint f,UIntPtr e);}'
Add-Type -TypeDefinition 'using System;using System.Runtime.InteropServices;public class WN{[DllImport("user32.dll",EntryPoint="GetWindowLongPtrW")]public static extern IntPtr Get(IntPtr h,int i);[DllImport("user32.dll",EntryPoint="SetWindowLongPtrW")]public static extern IntPtr Set(IntPtr h,int i,IntPtr v);[DllImport("user32.dll")]public static extern IntPtr GetShellWindow();[DllImport("user32.dll")]public static extern bool SetLayeredWindowAttributes(IntPtr h,uint k,byte a,uint f);public static void SansFocus(IntPtr h){long e=Get(h,-20).ToInt64();long v=e|0x08000000L|0x20L|0x80000L;if(v!=e){Set(h,-20,new IntPtr(v));SetLayeredWindowAttributes(h,0,255,2);}}}'
Add-Type -TypeDefinition 'using System;using System.Text;using System.Collections.Generic;using System.Runtime.InteropServices;public class WZ{public delegate bool CB(IntPtr h,IntPtr l);[DllImport("user32.dll")]public static extern bool EnumWindows(CB f,IntPtr l);[DllImport("user32.dll")]public static extern bool IsWindowVisible(IntPtr h);[DllImport("user32.dll",CharSet=CharSet.Unicode)]public static extern int GetWindowText(IntPtr h,StringBuilder s,int n);[DllImport("user32.dll",CharSet=CharSet.Unicode)]public static extern int GetClassName(IntPtr h,StringBuilder s,int n);[DllImport("user32.dll")]public static extern uint GetWindowThreadProcessId(IntPtr h,out uint p);[DllImport("user32.dll",EntryPoint="GetWindowLongPtrW")]public static extern IntPtr GetL(IntPtr h,int i);[DllImport("user32.dll")]public static extern bool GetWindowRect(IntPtr h,out RECT r);[StructLayout(LayoutKind.Sequential)]public struct RECT{public int L,T,R,B;}public static List<string> Liste(){var o=new List<string>();int i=0;EnumWindows((h,l)=>{if(!IsWindowVisible(h))return true;var t=new StringBuilder(256);GetWindowText(h,t,256);var c=new StringBuilder(128);GetClassName(h,c,128);uint p;GetWindowThreadProcessId(h,out p);long ex=GetL(h,-20).ToInt64();RECT r;GetWindowRect(h,out r);if(r.R-r.L<=1||r.B-r.T<=1)return true;o.Add(String.Format("{0,3} hwnd={1} pid={2} topmost={3} ex=0x{4:X8} rect={5},{6},{7},{8} classe={9} titre={10}",i++,h.ToInt64(),p,(ex&8)!=0?"OUI":"non",ex,r.L,r.T,r.R,r.B,c,t));return true;},IntPtr.Zero);return o;}}'
function Ordre($nom, $hMaj, $hJeu) {
  $l = [WZ]::Liste(); $f = "$Sortie\fenetres-$nom.txt"
  ("# EnumWindows a $(Get-Date -Format 'HH:mm:ss.fff') (du haut vers le bas de la pile, fenetres visibles) ; atheria-maj hwnd=$($hMaj.ToInt64()) ; jeu hwnd=$(if($hJeu){$hJeu.ToInt64()}else{0})") | Set-Content $f -Encoding UTF8
  $l | Add-Content $f -Encoding UTF8
  $iM = -1; $iJ = -1; $tM = '?'; for ($k = 0; $k -lt $l.Count; $k++) { if ($l[$k] -match "hwnd=$($hMaj.ToInt64()) ") { $iM = $k; $tM = if ($l[$k] -match 'topmost=OUI') { 'OUI' } else { 'non' } }; if ($hJeu -and $l[$k] -match "hwnd=$($hJeu.ToInt64()) ") { $iJ = $k } }
  J "ORDRE $nom : atheria-maj rang $iM topmost=$tM ; jeu rang $iJ ; $($l.Count) fenetres visibles (fenetres-$nom.txt)" | Out-Null
}
function Bureau($nom) { try { $pi = Start-Process $FFexe -ArgumentList "-y -hide_banner -loglevel error -f gdigrab -draw_mouse 0 -i desktop -frames:v 1 `"$Sortie\captures\$nom.png`"" -NoNewWindow -PassThru; if (-not $pi.WaitForExit(15000)) { Stop-Process -Id $pi.Id -Force }; J "bureau $nom" | Out-Null } catch { J "bureau $nom impossible : $_" | Out-Null } }
function Devant($h) {
  if (-not $h -or $h -eq [IntPtr]::Zero) { return }
  $fg = [WB]::GetForegroundWindow(); try { [WN]::SansFocus($h) } catch {}
  [void][WB]::SetWindowPos($h, [IntPtr]0, 0, 0, 0, 0, 0x4013)
  if ($fg -eq $h) { $cible = if ($script:avant -ne [IntPtr]::Zero) { $script:avant } else { [WN]::GetShellWindow() }; [WF]::keybd_event(0x12, 0, 0, [UIntPtr]::Zero); [WF]::keybd_event(0x12, 0, 2, [UIntPtr]::Zero); [void][WB]::SetForegroundWindow($cible); J 'le jeu avait pris la main : rendue a la fenetre precedente' | Out-Null } else { $script:avant = $fg }
}
$script:t0 = Get-Date; $script:pp = $null; $script:avant = [IntPtr]::Zero; $script:vus = @{}
function Arbre {
  $tous = @(Get-CimInstance Win32_Process -Property ProcessId, ParentProcessId, Name, CreationDate, CommandLine)
  $ids = @($script:pp.Id)
  for ($k = 0; $k -lt 6; $k++) { $ids += @($tous | Where-Object { $ids -contains $_.ParentProcessId -and $ids -notcontains $_.ProcessId } | ForEach-Object { $_.ProcessId }) }
  @($tous | Where-Object { $_.Name -match '^javaw?\.exe$' -and $ids -contains $_.ProcessId -and $_.CreationDate -ge $script:t0 })
}
function AuFond($h) {
  if (-not $h -or $h -eq [IntPtr]::Zero) { return }
  if ([WB]::IsIconic($h)) { [void][WB]::ShowWindow($h, 4) }
  $fg = [WB]::GetForegroundWindow(); $a = New-Object WB+RECT; $b = New-Object WB+RECT; [void][WB]::GetClientRect($h, [ref]$a); [void][WB]::GetWindowRect($h, [ref]$b)
  $w = $b.R - $b.L; $t = $b.B - $b.T; if ($a.R -gt 0 -and ($a.R -ne $script:LX -or $a.B -ne $script:LY)) { $w = $script:LX + $w - $a.R; $t = $script:LY + $t - $a.B }
  try { [WN]::SansFocus($h) } catch {}
  [void][WB]::SetWindowPos($h, [IntPtr]1, 0, 0, $w, $t, 0x4010)
  if ($fg -eq $h) { $cible = if ($script:avant -ne [IntPtr]::Zero) { $script:avant } else { [WN]::GetShellWindow() }; [WF]::keybd_event(0x12, 0, 0, [UIntPtr]::Zero); [WF]::keybd_event(0x12, 0, 2, [UIntPtr]::Zero); [void][WB]::SetForegroundWindow($cible); J 'le jeu avait pris la main : rendue a la fenetre precedente' | Out-Null } else { $script:avant = $fg }
}
function Image($h, $nom) { if ($h -and $h -ne [IntPtr]::Zero) { try { $pi = Start-Process $FFexe -ArgumentList "-y -hide_banner -loglevel error -f lavfi -i `"gfxcapture=hwnd=$($h.ToInt64()):capture_cursor=0,hwdownload,format=bgra`" -frames:v 1 `"$Sortie\captures\$nom.png`"" -NoNewWindow -PassThru; if (-not $pi.WaitForExit(15000)) { Stop-Process -Id $pi.Id -Force }; J "image $nom" | Out-Null } catch { J "image $nom impossible : $_" | Out-Null } } }
function Clic($h, $rx, $ry, $quoi) {
  $rc = New-Object WB+RECT; [void][WB]::GetClientRect($h, [ref]$rc); $cx = [int]($rc.R * $rx); $cy = [int]($rc.B * $ry); $lp = [IntPtr](($cy -shl 16) -bor $cx)
  [void][WB]::PostMessage($h, 0x200, [IntPtr]0, $lp); Start-Sleep -Milliseconds 200
  [void][WB]::PostMessage($h, 0x201, [IntPtr]1, $lp); Start-Sleep -Milliseconds 90; [void][WB]::PostMessage($h, 0x202, [IntPtr]0, $lp)
  J "clic sur « $quoi » ($cx,$cy sur $($rc.R)x$($rc.B))" | Out-Null
}
$script:ff = $null
function FilmStop($raison) {
  if ($script:ff -and -not $script:ff.HasExited) { try { $script:ff.StandardInput.Write('q'); $script:ff.StandardInput.Flush() } catch {}; if (-not $script:ff.WaitForExit(20000)) { Stop-Process -Id $script:ff.Id -Force -EA SilentlyContinue }; J "film arrete ($raison)" | Out-Null }
  $script:ff = $null
}
function FilmStart($h, $nom) {
  if (-not $h -or $h -eq [IntPtr]::Zero) { J "film $nom refuse : pas de fenetre" | Out-Null; return }
  New-Item -ItemType Directory -Force "$Sortie\films" | Out-Null
  $psi = New-Object Diagnostics.ProcessStartInfo; $psi.FileName = $FFexe
  $psi.Arguments = "-y -hide_banner -loglevel error -f lavfi -i `"gfxcapture=hwnd=$($h.ToInt64()):capture_cursor=0:max_framerate=60:width=-2:height=-2,hwdownload,format=bgra`" -c:v h264_nvenc -preset p5 -rc vbr -cq 22 -b:v 0 -pix_fmt yuv420p -r 60 -t 300 `"$Sortie\films\$nom.mp4`""
  $psi.UseShellExecute = $false; $psi.RedirectStandardInput = $true; $psi.RedirectStandardError = $true; $psi.CreateNoWindow = $true
  $script:ff = [Diagnostics.Process]::Start($psi); $null = $script:ff.StandardError.ReadToEndAsync()
  J "FILM $nom demarre PID $($script:ff.Id) a $(Get-Date -Format 'HH:mm:ss.fff')" | Out-Null
}
function Fermer($pidJeu) {
  $g = Get-Process -Id $pidJeu -EA SilentlyContinue
  if ($g) { [void]$g.CloseMainWindow(); if (-not $g.WaitForExit(60000)) { Stop-Process -Id $g.Id -Force -EA SilentlyContinue; J "jeu $pidJeu ferme de force apres 60 s" | Out-Null } else { J "jeu $pidJeu quitte proprement" | Out-Null } }
}

$res = @(); $ok = $true; $tailleAvant = TailleMo $Mc
J "debut $Nom sur $Instance : lancements $Lancements, minecraft\ = $tailleAvant Mo, RAM libre $(Libre) Mo" | Out-Null
"heure,ram_libre_mo,jeu_mo" | Set-Content $Csv -Encoding UTF8
try {
  if (Get-Process java, javaw -EA SilentlyContinue | Where-Object { $_.WorkingSet64 -gt 1GB }) { throw 'un java lourd tourne deja' }
  $fin = $script:t0.AddMinutes($MaxMin); $num = 0
  foreach ($lanc in ($Lancements -split ';')) {
    $num++; $monde = if ($lanc -match '^monde:(.+)$') { $Matches[1] } else { '' }
    $srv = if ($lanc -match '^serveur:(.+)$') { $Matches[1] } else { '' }; $tl = Get-Date; $args1 = @('--launch', $Instance, '--profile', 'MikaMsaa'); if ($srv) { $args1 += @('--server', $srv) }; if ($monde) { $args1 += @('--world', $(if ($monde -match ' ') { "`"$monde`"" } else { $monde })) }
    $p = Start-Process $Prism -ArgumentList $args1 -WindowStyle Minimized -PassThru; Start-Sleep 3; if (-not $script:pp -or $script:pp.HasExited) { $script:pp = $p }
    J "LANCEMENT $num ($lanc) Prism PID $($p.Id), RAM libre $(Libre) Mo" | Out-Null
    $lu = 0; $tailleLog = -1; $dernLog = Get-Date; $jal = [ordered]@{}; $etat = 'en cours'; $jeuPid = 0; $mort = $null; $basse = $null; $dernCsv = Get-Date '2000-01-01'
    $tm0 = LireTexte "$Mc\atheria-maj.log"; $script:luMaj = $tm0.Length; $script:debMaj = if ($tm0.Length -gt 40) { $tm0.Substring(0, 40) } else { $tm0 }; $script:majFermee = $null; $script:majOuverte = $false
    $prevoir = @{}; $finVue = $null; $h = [IntPtr]::Zero; $pwVu = @{}; $script:chg = $null
    while ($true) {
      Start-Sleep -Milliseconds 500
      if ((Get-Date) -gt $fin) { $etat = 'delai global depasse'; break }
      if ($env:FILE_PC_ARRET -and (Test-Path $env:FILE_PC_ARRET)) { $etat = 'arret demande par la file'; break }
      $s = [int]((Get-Date) - $tl).TotalSeconds
      $nous = @(Arbre | Where-Object { $_.CreationDate -ge $tl })
      # packwiz lance par Prism avant le jeu (installation neuve) : debut et fin notes
      foreach ($pw in @($nous | Where-Object { $_.CommandLine -match 'packwiz-installer' -and $_.CommandLine -notmatch 'installateur\.jar' })) { if (-not $pwVu[$pw.ProcessId]) { $pwVu[$pw.ProcessId] = Get-Date; J "packwiz (avant le jeu) demarre PID $($pw.ProcessId) a $s s" | Out-Null } }
      foreach ($k in @($pwVu.Keys)) { if ($pwVu[$k] -is [datetime] -and -not (Get-Process -Id $k -EA SilentlyContinue)) { J "packwiz (avant le jeu) termine apres $([int]((Get-Date) - $pwVu[$k]).TotalSeconds) s (a $s s)" | Out-Null; $jal["packwiz_s"] = [int]((Get-Date) - $pwVu[$k]).TotalSeconds; $pwVu[$k] = 'fini' } }
      # fenetre atheria-maj (installateur.jar) : capturee, jamais active ; question memoire -> « Continuer sans » ; premiere installation -> « Installer Atheria »
      $script:majOuverte = $false
      foreach ($ai in @($nous | Where-Object { $_.CommandLine -match 'installateur\.jar' })) {
        $ga = Get-Process -Id $ai.ProcessId -EA SilentlyContinue; if (-not $ga -or $ga.MainWindowHandle -eq [IntPtr]::Zero) { continue }
        $script:majOuverte = $true; $hm = $ga.MainWindowHandle
        $v = $script:vus["$($ai.ProcessId)"]
        if (-not $v) {
          $v = @{ t = Get-Date; n = 0; dern = Get-Date; t30 = $false; titre = $ga.MainWindowTitle }; $script:vus["$($ai.ProcessId)"] = $v
          J "FENETRE atheria-maj « $($ga.MainWindowTitle) » a $s s (PID $($ai.ProcessId), commande : $($ai.CommandLine))" | Out-Null
          # releves faits par garde-maj118-2412.ps1 (processus separe)
        }
        if ($ga.MainWindowTitle -ne $v.titre) { J "titre atheria-maj : « $($v.titre) » -> « $($ga.MainWindowTitle) » a $s s" | Out-Null; $v.titre = $ga.MainWindowTitle }
        $age = ((Get-Date) - $v.t).TotalSeconds

      }
      if (-not $script:majOuverte -and $script:vus.Count -and -not $script:majFermee -and -not @($nous | Where-Object { $_.CommandLine -match 'installateur\.jar' }).Count) { $script:majFermee = Get-Date; J "fenetre atheria-maj fermee a $s s" | Out-Null }
      # atheria-maj.log : chaque nouvelle ligne au journal ; « sans reponse » -> captures
      $tm = LireTexte "$Mc\atheria-maj.log"; if ($tm.Length -lt $script:luMaj -or ($script:debMaj -and -not $tm.StartsWith($script:debMaj))) { $script:luMaj = 0; $script:debMaj = '' }
      if ($tm.Length -gt $script:luMaj) { foreach ($l in ($tm.Substring($script:luMaj) -split "`r?`n")) { if ($l) { J "MAJLOG $l" | Out-Null; if ($l -match 'sans r[eé]ponse|SANS_REPONSE|veille') { Bureau ("l$num-bureau-veille-{0}" -f $s); foreach ($kk in @($script:vus.Keys)) { $gx = Get-Process -Id $kk -EA SilentlyContinue; if ($gx -and $gx.MainWindowHandle -ne [IntPtr]::Zero) { Image $gx.MainWindowHandle ("l$num-atheria-maj-veille-{0}" -f $s) } } } } }; $script:luMaj = $tm.Length }
      $j = $nous | Where-Object { $_.CommandLine -notmatch 'installateur\.jar|packwiz-installer' } | Sort-Object CreationDate -Descending | Select-Object -First 1
      if ($j) { if ($j.ProcessId -ne $jeuPid) { $jeuPid = $j.ProcessId; J "jeu PID $jeuPid a $s s" | Out-Null }; $mort = $null }
      elseif ($jeuPid) { if (-not $mort) { $mort = Get-Date }; if (((Get-Date) - $mort).TotalSeconds -gt 90) { $etat = 'jeu ferme tout seul (crash ?)'; break } }
      $g = if ($jeuPid) { Get-Process -Id $jeuPid -EA SilentlyContinue } else { $null }
      if ($g) { $h = $g.MainWindowHandle; if ($script:majFermee -or $jal.Contains('menu') -or ($s -gt 300 -and -not $script:vus.Count)) { AuFond $h } }  # avant : AUCUN appel vers la fenetre du jeu (elle attend l'installateur, un appel la bloque)
      $lib = Libre
      if (((Get-Date) - $dernCsv).TotalSeconds -ge 5) { $dernCsv = Get-Date; "$(Get-Date -Format HH:mm:ss),$lib,$(if($g){[int]($g.WorkingSet64/1MB)}else{0})" | Add-Content $Csv }
      if ($lib -lt 180) { if (-not $basse) { $basse = Get-Date; J "ALERTE RAM libre $lib Mo" | Out-Null }; if (((Get-Date) - $basse).TotalSeconds -gt 30) { $etat = "RAM libre sous 180 Mo pendant 30 s"; break } } else { $basse = $null }
      $it = Get-Item $LogCli -EA SilentlyContinue
      if ($it -and $it.LastWriteTime -ge $tl) {
        if ($it.Length -ne $tailleLog) { $tailleLog = $it.Length; $dernLog = Get-Date }
        $tx = LireTexte $LogCli; if ($tx.Length -lt $lu) { $lu = 0 }; $nv = $tx.Substring($lu); $c = $nv.LastIndexOf("`n"); if ($c -lt 0) { $nv = '' } else { $nv = $nv.Substring(0, $c + 1); $lu += $c + 1 }
        foreach ($l in ($nv -split "`n")) {
          if (-not $l) { continue }
          foreach ($jl in @(@('Sound engine started', 'menu'), @('joined the game', 'monde'), @('Preparing spawn area|Preparing start region', 'chargement_monde'))) { if (-not $jal.Contains($jl[1]) -and $l -match $jl[0]) { $jal[$jl[1]] = $s; J "JALON $($jl[1]) a $s s" | Out-Null } }
          if ($srv -and -not $jal.Contains('connexion') -and $l -match 'ConnectScreen.*Connecting to|Connecting to 127\.0\.0\.1') { $jal['connexion'] = $s; $script:tCx = Get-Date; J "JALON connexion a $s s : $($l.Trim())" | Out-Null; Image $h "l$num-connexion" }; if ($srv -and $l -match 'VerifyError|NoSuchMethodError|NoSuchFieldError|atheria_accueil.*(ERROR|Exception)') { J "LIGNE SUSPECTE : $($l.Trim())" | Out-Null }; if ($l -match '/(ERROR|FATAL)\]') { Add-Content "$Sortie\erreurs-$num.txt" $l.TrimEnd() }
          if ($l -match '\[FPS\] (.*)$') {
            $x = $Matches[1].Trim(); J "FPS : $x a $s s" | Out-Null
            if ($x -match 'phase A') { $prevoir['fps-A-milieu'] = (Get-Date).AddSeconds(22); if ($Film -and -not $script:ff) { FilmStart $h "film-$Nom" } }
            elseif ($x -match 'phase B') { $prevoir['fps-B-milieu'] = (Get-Date).AddSeconds(30); $prevoir['fps-B-debut'] = (Get-Date).AddSeconds(12) }
            elseif ($x -match 'phase C') { $prevoir['fps-C-milieu'] = (Get-Date).AddSeconds(30) }
            elseif ($x -match 'repere loin') { $prevoir['repere-loin'] = (Get-Date).AddSeconds(10) }
            elseif ($x -match 'repere pres') { $prevoir['repere-pres'] = (Get-Date).AddSeconds(8) }
            elseif ($x -match '^termine') { $finVue = Get-Date }
          }
        }
      }
      # ecran de chargement du jeu : une capture toutes les 30 s jusqu'au menu (6 au plus)
      if ($jeuPid -and $h -ne [IntPtr]::Zero -and -not $jal.Contains('menu')) { if (-not $script:chg) { $script:chg = @{ n = 0; t = Get-Date } }; if (((Get-Date) - $script:chg.t).TotalSeconds -ge 30 -and $script:chg.n -lt 6) { $script:chg.n++; $script:chg.t = Get-Date; Image $h ("l$num-chargement-{0:00}" -f $script:chg.n) } }
      foreach ($k in @($prevoir.Keys)) { if ((Get-Date) -ge $prevoir[$k]) { $prevoir.Remove($k); Image $h "l$num-$k" } }
      if ($srv) { if ($jal.Contains('menu') -and -not $script:ff -and -not $script:filmFait) { $script:filmFait = $true; FilmStart $h "film-$Nom" }; if ($jal.Contains('connexion') -and ((Get-Date) - $script:tCx).TotalSeconds -ge 12) { Image $h "l$num-ecran-suivant"; $etat = 'ok'; break }; if ($jal.Contains('menu') -and -not $jal.Contains('connexion') -and $s - $jal['menu'] -ge 240) { Image $h "l$num-sans-connexion"; $etat = 'pas de tentative de connexion 240 s apres le menu'; break } } elseif ($monde -and $Fps) { if ($finVue -and ((Get-Date) - $finVue).TotalSeconds -ge 5) { $etat = 'ok'; break } }
      elseif ($monde) { if ($jal.Contains('monde') -and $s - $jal['monde'] -ge 40) { Image $h "l$num-monde"; $etat = 'ok'; break } }
      elseif ($jal.Contains('menu') -and $s - $jal['menu'] -ge 40) { Image $h "l$num-menu"; $etat = 'ok'; break }
      if ($jeuPid -and ((Get-Date) - $dernLog).TotalSeconds -gt 240 -and -not $script:vus.Count) { $etat = 'journal fige depuis 240 s'; Image $h "l$num-fige"; break }
      if ($jeuPid -and ((Get-Date) - $dernLog).TotalSeconds -gt 900) { $etat = 'journal fige depuis 15 min'; Image $h "l$num-fige"; break }
    }
    $duree = [int]((Get-Date) - $tl).TotalSeconds
    FilmStop $etat
    if ($jeuPid) { Fermer $jeuPid }
    foreach ($jj in @(Arbre | Where-Object { $_.CreationDate -ge $tl })) { J "fermeture forcee de notre java $($jj.ProcessId)" | Out-Null; Stop-Process -Id $jj.ProcessId -Force -EA SilentlyContinue }
    Start-Sleep 3
    Copy-Item $LogCli "$Sortie\latest-$num.log" -EA SilentlyContinue
    foreach ($f in 'logs\kubejs\client.log', 'logs\kubejs\server.log', 'logs\kubejs\startup.log') { if (Test-Path "$Mc\$f") { Copy-Item "$Mc\$f" "$Sortie\$num-$(Split-Path $f -Leaf)" -EA SilentlyContinue } }
    $ligne = "lancement $num ($lanc) : $etat en $duree s ; jalons $(($jal.GetEnumerator() | ForEach-Object { "$($_.Key)=$($_.Value)s" }) -join ', ')"
    J "RESULTAT $ligne" | Out-Null; $res += $ligne
    if ($etat -ne 'ok') { $ok = $false; break }
    Start-Sleep 10
  }
} catch { $ok = $false; $res += "ERREUR $_"; J "ERREUR $_" | Out-Null } finally {
  FilmStop 'fin du script'
  if ($script:pp) {
    foreach ($jj in @(Arbre)) { J "fin : fermeture forcee de notre java $($jj.ProcessId)" | Out-Null; Stop-Process -Id $jj.ProcessId -Force -EA SilentlyContinue }
    foreach ($pr in @(Get-Process prismlauncher -EA SilentlyContinue | Where-Object { $_.Id -eq $script:pp.Id })) { J "fermeture de notre Prism $($pr.Id)" | Out-Null; Stop-Process -Id $pr.Id -Force -EA SilentlyContinue }
  }
  foreach ($f in 'atheria-maj.log', 'atheria-maj-installation.log', 'atheria_maj\nouveautes.txt', 'atheria-maj.etat') { if (Test-Path "$Mc\$f") { Copy-Item "$Mc\$f" "$Sortie\$(Split-Path $f -Leaf)" -EA SilentlyContinue } }
  $tailleApres = TailleMo $Mc
  J "minecraft\ : $tailleAvant Mo avant, $tailleApres Mo apres ; duree totale $([int]((Get-Date) - $script:t0).TotalSeconds) s" | Out-Null
  ($res + "minecraft: $tailleAvant Mo -> $tailleApres Mo") | Set-Content "$Sortie\resultat.txt" -Encoding UTF8
  J 'FIN_ESSAI' | Out-Null
}
if ($ok) { exit 0 } else { exit 1 }
