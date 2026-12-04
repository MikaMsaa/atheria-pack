$ErrorActionPreference="Continue"
Add-Type -AssemblyName System.Windows.Forms,System.Drawing
Add-Type @"
using System; using System.Runtime.InteropServices;
public class W3 { [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
[DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
public struct RECT { public int L,T,R,B; } }
"@
$o="C:\Users\El-Afdal\Desktop\Atheria Zombie Edition\outils"; $d="$o\test-installateur"; $cap="$d\captures"; $jeu="$d\jeu"
"retest PID $PID $(Get-Date -Format s)" | Set-Content "$o\pause-file.lock"
Rename-Item "$d\atheria-maj.jar" "atheria-maj.jar.essai1"
Copy-Item "$env:TEMP\claude\d75113947d74750a\6b23ccf1-40ac-44b5-8436-9f803eca21e0\scratchpad\dl2\atheria-maj.jar" "$d\atheria-maj.jar"
"jar $((Get-FileHash "$d\atheria-maj.jar" -Algorithm SHA256).Hash.ToLower())"
Rename-Item "$jeu\atheria-maj.etat" "atheria-maj.etat.essai2"
Rename-Item "$jeu\config\atheria-confiance.properties" "atheria-confiance.properties.essai2"
function Full($n){ $b=[System.Windows.Forms.Screen]::PrimaryScreen.Bounds; $bmp=New-Object System.Drawing.Bitmap $b.Width,$b.Height; $g=[System.Drawing.Graphics]::FromImage($bmp); $g.CopyFromScreen($b.Left,$b.Top,0,0,$bmp.Size); $bmp.Save("$cap\$n",[System.Drawing.Imaging.ImageFormat]::Png); $g.Dispose(); $bmp.Dispose(); "shot $n $(Get-Date -Format HH:mm:ss.fff)" }
function Rect($h,$n){ $r=New-Object W3+RECT; [W3]::GetWindowRect($h,[ref]$r)|Out-Null; $bmp=New-Object System.Drawing.Bitmap ($r.R-$r.L),($r.B-$r.T); $g=[System.Drawing.Graphics]::FromImage($bmp); $g.CopyFromScreen($r.L,$r.T,0,0,$bmp.Size); $bmp.Save("$cap\$n",[System.Drawing.Imaging.ImageFormat]::Png); $g.Dispose(); $bmp.Dispose(); "shot $n $(Get-Date -Format HH:mm:ss.fff)" }
$ex=Start-Process explorer.exe $d -PassThru; Start-Sleep 2
$np=Start-Process notepad.exe -PassThru; Start-Sleep 3
"fg avant: $((Get-Process | ? {$_.MainWindowHandle -eq [W3]::GetForegroundWindow()}).ProcessName)"
$t0=Get-Date
$p=Start-Process "C:\Program Files\Eclipse Adoptium\jdk-21.0.13.9-hotspot\bin\java.exe" -ArgumentList "-cp","atheria-maj.jar","Lancer.java","`"$jeu`"" -WorkingDirectory $d -RedirectStandardOutput "$d\stdout3.txt" -RedirectStandardError "$d\stderr3.txt" -PassThru
$w=$null; for($i=0;$i -lt 60;$i++){ Start-Sleep 1; $w=Get-Process javaw,java -EA SilentlyContinue | ? {$_.MainWindowTitle -like "Atheria*"} | select -First 1; if($w){break} }
if(-not $w){ "PAS DE FENETRE"; Full "07-accueil.png"; Remove-Item "$o\pause-file.lock"; exit 1 }
"fenetre '$($w.MainWindowTitle)' apres $([int]((Get-Date)-$t0).TotalSeconds)s"; Start-Sleep 2
$fg=[W3]::GetForegroundWindow(); "fenetre au premier plan: $($fg -eq $w.MainWindowHandle) (fg=$((Get-Process | ? {$_.MainWindowHandle -eq $fg}).ProcessName))"
Full "07-accueil-ecran.png"; Rect $w.MainWindowHandle "07-accueil.png"
[System.Windows.Forms.SendKeys]::SendWait("{ENTER}"); "entree envoyee $(Get-Date -Format T)"
$log="$jeu\atheria-maj-installation.log"; $n0=(Get-Content $log).Count
Start-Sleep 4; $n1=(Get-Content $log).Count; if($n1 -lt $n0){ "log recree"; $n0=0 }; "lignes log avant/apres entree $n0/$n1"; Get-Content $log | select -Skip $n0 -First 3
Rect $w.MainWindowHandle "08-verification.png"; $k=0; $fin=$false; $last=Get-Date
while(-not $p.HasExited){ Start-Sleep -m 400; if((Get-Content $log).Count -lt $n0){ $n0=0 }
  if(-not $fin -and ((Get-Content $log | select -Skip $n0) -match "packwiz termine")){ $fin=$true; "fin packwiz vue $(Get-Date -Format HH:mm:ss.fff)"; Start-Sleep -m 600; Rect $w.MainWindowHandle "09-fin.png"; Start-Sleep 1; Rect $w.MainWindowHandle "09b-fin.png" }
  elseif(-not $fin -and ((Get-Date)-$last).TotalSeconds -ge 15 -and $k -lt 3){ $k++; Rect $w.MainWindowHandle ("08{0}-verification.png" -f [char](97+$k)); $last=Get-Date } }
"fin process apres $([math]::Round(((Get-Date)-$t0).TotalSeconds,1))s"; Get-Content "$d\stdout3.txt"; Get-Content "$d\stderr3.txt" | select -Last 10
Get-Content $log | select -Skip $n0 | select -Last 8
Stop-Process -Id $np.Id -EA SilentlyContinue
Remove-Item "$o\pause-file.lock"; "FIN"


