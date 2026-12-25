# 24/12 : guetteur SEPARE de la fenetre atheria-maj (installateur.jar) pour l'essai 1.1.8. Processus a part : rien de ce qu'il fait ne peut etre bloque
# par la fenetre du jeu (au 1er lancement, le lanceur est reste fige 110 s sur un appel vers la fenetre du jeu pendant que le jeu attendait l'installateur).
# Aucun clic, aucun changement de style ni de position : il regarde seulement (EnumWindows, GetWindowLong, captures ffmpeg).
param([Parameter(Mandatory = $true)][string]$Sortie, [int]$MaxMin = 14)
$ErrorActionPreference = 'Continue'
$FFexe = 'C:\Users\El-Afdal\Desktop\Atheria Zombie Edition\outils\ffmpeg\bin\ffmpeg.exe'
New-Item -ItemType Directory -Force $Sortie, "$Sortie\captures" | Out-Null; $Jrn = "$Sortie\journal-guetteur.txt"
function J($t) { $l = "$(Get-Date -Format HH:mm:ss.fff) $t"; for ($k = 0; $k -lt 5; $k++) { try { Add-Content -Path $Jrn -Value $l -Encoding UTF8 -ErrorAction Stop; break } catch { Start-Sleep -Milliseconds 100 } } }
Add-Type -TypeDefinition 'using System;using System.Runtime.InteropServices;public class WD{[DllImport("user32.dll")]public static extern bool SetProcessDPIAware();[DllImport("user32.dll")]public static extern IntPtr GetForegroundWindow();}'
[void][WD]::SetProcessDPIAware()
Add-Type -TypeDefinition 'using System;using System.Text;using System.Collections.Generic;using System.Runtime.InteropServices;public class WZ{public delegate bool CB(IntPtr h,IntPtr l);[DllImport("user32.dll")]public static extern bool EnumWindows(CB f,IntPtr l);[DllImport("user32.dll")]public static extern bool IsWindowVisible(IntPtr h);[DllImport("user32.dll",CharSet=CharSet.Unicode)]public static extern int GetWindowText(IntPtr h,StringBuilder s,int n);[DllImport("user32.dll",CharSet=CharSet.Unicode)]public static extern int GetClassName(IntPtr h,StringBuilder s,int n);[DllImport("user32.dll")]public static extern uint GetWindowThreadProcessId(IntPtr h,out uint p);[DllImport("user32.dll",EntryPoint="GetWindowLongPtrW")]public static extern IntPtr GetL(IntPtr h,int i);[DllImport("user32.dll")]public static extern bool GetWindowRect(IntPtr h,out RECT r);[StructLayout(LayoutKind.Sequential)]public struct RECT{public int L,T,R,B;}public static List<string> Liste(){var o=new List<string>();int i=0;EnumWindows((h,l)=>{if(!IsWindowVisible(h))return true;var t=new StringBuilder(256);GetWindowText(h,t,256);var c=new StringBuilder(128);GetClassName(h,c,128);uint p;GetWindowThreadProcessId(h,out p);long ex=GetL(h,-20).ToInt64();RECT r;GetWindowRect(h,out r);if(r.R-r.L<=1||r.B-r.T<=1)return true;o.Add(String.Format("{0,3} hwnd={1} pid={2} topmost={3} ex=0x{4:X8} rect={5},{6},{7},{8} classe={9} titre={10}",i++,h.ToInt64(),p,(ex&8)!=0?"OUI":"non",ex,r.L,r.T,r.R,r.B,c,t));return true;},IntPtr.Zero);return o;}}'
function Ordre($nom, $pidMaj) {
  $l = [WZ]::Liste(); $f = "$Sortie\fenetres-$nom.txt"; $fg = [WD]::GetForegroundWindow().ToInt64()
  "# EnumWindows a $(Get-Date -Format 'HH:mm:ss.fff') (du haut vers le bas de la pile, fenetres visibles) ; atheria-maj pid=$pidMaj ; fenetre au premier plan hwnd=$fg" | Set-Content $f -Encoding UTF8
  $l | Add-Content $f -Encoding UTF8
  $m = @($l | Where-Object { $_ -match " pid=$pidMaj " }); $jx = @($l | Where-Object { $_ -match 'titre=(Minecraft|Atheria Zombie Edition)' -and $_ -notmatch " pid=$pidMaj " })
  J "ORDRE $nom : atheria-maj = $(if ($m) { $m[0].Trim() } else { 'absente' }) || jeu = $(if ($jx) { $jx[0].Trim() } else { 'absent' }) || premier plan hwnd=$fg"
}
function Bureau($nom) { $pi = Start-Process $FFexe -ArgumentList "-y -hide_banner -loglevel error -f gdigrab -draw_mouse 0 -i desktop -frames:v 1 `"$Sortie\captures\$nom.png`"" -NoNewWindow -PassThru; if (-not $pi.WaitForExit(12000)) { Stop-Process -Id $pi.Id -Force }; J "bureau $nom" }
function Image($h, $nom) { $pi = Start-Process $FFexe -ArgumentList "-y -hide_banner -loglevel error -f lavfi -i `"gfxcapture=hwnd=$h`:capture_cursor=0,hwdownload,format=bgra`" -frames:v 1 `"$Sortie\captures\$nom.png`"" -NoNewWindow -PassThru; if (-not $pi.WaitForExit(12000)) { Stop-Process -Id $pi.Id -Force }; J "image $nom" }
$ff = $null; $t0 = Get-Date; $vu = $null; $dern = Get-Date '2000-01-01'; $t30 = $false; $titre = ''; $bur = @{}
J "guetteur demarre (PID $PID)"
while (((Get-Date) - $t0).TotalMinutes -lt $MaxMin) {
  Start-Sleep -Milliseconds 250
  if (Test-Path "$Sortie\guetteur.stop") { J 'arret demande'; break }
  $ai = Get-CimInstance Win32_Process -Filter "Name='javaw.exe' OR Name='java.exe'" -Property ProcessId, CommandLine | Where-Object { $_.CommandLine -match 'installateur\.jar' } | Select-Object -First 1
  $l = if ($ai) { @([WZ]::Liste() | Where-Object { $_ -match " pid=$($ai.ProcessId) " }) } else { @() }
  if (-not $l.Count) { if ($vu -and -not $vu.fin) { $vu.fin = Get-Date; J "FENETRE atheria-maj fermee apres $([int]((Get-Date) - $vu.t).TotalSeconds) s"; if ($ff -and -not $ff.HasExited) { try { $ff.StandardInput.Write('q'); $ff.StandardInput.Flush() } catch {}; [void]$ff.WaitForExit(15000) }; Bureau 'bureau-apres-fermeture' }; continue }
  $hm = [long]([regex]::Match($l[0], 'hwnd=(\d+)').Groups[1].Value); $tt = ($l[0] -split 'titre=', 2)[1]
  if (-not $vu -or $vu.fin) {
    $vu = @{ t = Get-Date; fin = $null; pid = $ai.ProcessId; hwnd = $hm }; J "FENETRE atheria-maj visible : $($l[0].Trim())"
    Ordre 'ouverture' $ai.ProcessId; Bureau 'bureau-ouverture'; Image $hm 'maj-ouverture'
    New-Item -ItemType Directory -Force "$Sortie\films" | Out-Null
    $psi = New-Object Diagnostics.ProcessStartInfo; $psi.FileName = $FFexe; $psi.UseShellExecute = $false; $psi.RedirectStandardInput = $true; $psi.RedirectStandardError = $true; $psi.CreateNoWindow = $true
    $psi.Arguments = "-y -hide_banner -loglevel error -f lavfi -i `"gfxcapture=hwnd=$hm`:capture_cursor=0:max_framerate=30:width=-2:height=-2,hwdownload,format=bgra`" -c:v h264_nvenc -preset p5 -rc vbr -cq 23 -b:v 0 -pix_fmt yuv420p -r 30 -t 600 `"$Sortie\films\film-atheria-maj.mp4`""
    $ff = [Diagnostics.Process]::Start($psi); $null = $ff.StandardError.ReadToEndAsync(); J "FILM fenetre atheria-maj demarre PID $($ff.Id)"
    $dern = Get-Date; $titre = $tt
  }
  if ($tt -ne $titre) { J "titre : « $titre » -> « $tt »"; $titre = $tt }
  $age = ((Get-Date) - $vu.t).TotalSeconds
  if (-not $t30 -and $age -ge 30) { $t30 = $true; Ordre '30s' $ai.ProcessId; Bureau 'bureau-30s'; Image $hm 'maj-30s' }
  foreach ($b in 58, 63, 70, 80, 90, 100) { if (-not $bur[$b] -and $age -ge $b) { $bur[$b] = $true; Bureau ("bureau-{0:000}s" -f $b); Ordre ("{0:000}s" -f $b) $ai.ProcessId } }
  $pas = if ($age -ge 50 -and $age -le 120) { 3 } else { 10 }
  if (((Get-Date) - $dern).TotalSeconds -ge $pas) { $dern = Get-Date; Image $hm ("maj-{0:000}s" -f [int]$age) }
}
if ($ff -and -not $ff.HasExited) { try { $ff.StandardInput.Write('q'); $ff.StandardInput.Flush() } catch {}; if (-not $ff.WaitForExit(15000)) { Stop-Process -Id $ff.Id -Force } }
J 'guetteur fini'
