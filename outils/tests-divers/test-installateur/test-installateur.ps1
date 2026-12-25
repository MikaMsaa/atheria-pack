# Test de l'installateur atheria-maj (1re installation + 2e lancement). Lance par la file PC (verrou "file").
$ErrorActionPreference="Continue"
Add-Type -AssemblyName System.Windows.Forms,System.Drawing
Add-Type @"
using System; using System.Runtime.InteropServices;
public class W { [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
[DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h,int c);
[DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
public struct RECT { public int L,T,R,B; } }
"@
$root="C:\Users\El-Afdal\Desktop\Atheria Zombie Edition\outils"
$dir="$root\test-installateur"; $cap="$dir\captures"; New-Item -ItemType Directory -Force $cap | Out-Null
$java="C:\Program Files\Eclipse Adoptium\jdk-21.0.13.9-hotspot\bin\java.exe"
$jeu="$dir\jeu"; New-Item -ItemType Directory -Force $jeu | Out-Null
$prendVerrou = -not $env:FILE_PC_VERROU
if($prendVerrou){ if(Test-Path "$root\pause-file.lock"){ "VERROU PRIS"; exit 1 }; "lanceur PID $PID test-installateur $(Get-Date -Format s)" | Set-Content "$root\pause-file.lock" }
function Shot($n){ $b=[System.Windows.Forms.SystemInformation]::VirtualScreen; $bmp=New-Object System.Drawing.Bitmap $b.Width,$b.Height; $g=[System.Drawing.Graphics]::FromImage($bmp); $g.CopyFromScreen($b.Left,$b.Top,0,0,$bmp.Size); $bmp.Save("$cap\$n",[System.Drawing.Imaging.ImageFormat]::Png); $g.Dispose(); $bmp.Dispose(); "shot $n $(Get-Date -Format T)" }
function Win($p){ Get-Process | ? { $_.MainWindowHandle -ne 0 -and ($_.Id -eq $p.Id -or $_.ProcessName -like "java*") -and $_.MainWindowTitle -ne "" } | Select -First 1 }
"ecran $([System.Windows.Forms.SystemInformation]::VirtualScreen)"
"dpi $((Get-ItemProperty 'HKCU:\Control Panel\Desktop\WindowMetrics' -EA SilentlyContinue).AppliedDPI) logpixels $((Get-ItemProperty 'HKCU:\Control Panel\Desktop' -EA SilentlyContinue).LogPixels)"
foreach($Run in 1,2){
  "=== lancement $Run $(Get-Date -Format T)"
  $t0=Get-Date
  $p=Start-Process $java -ArgumentList "-cp","atheria-maj.jar","Lancer.java","`"$jeu`"" -WorkingDirectory $dir -RedirectStandardOutput "$dir\stdout$Run.txt" -RedirectStandardError "$dir\stderr$Run.txt" -PassThru -NoNewWindow
  "pid $($p.Id)"
  $w=$null; for($i=0;$i -lt 90 -and -not $p.HasExited;$i++){ Start-Sleep 1; $w=Win $p; if($w){break} }
  if($w){
    "fenetre '$($w.MainWindowTitle)' ($($w.ProcessName)) apres $([int]((Get-Date)-$t0).TotalSeconds)s"
    $r=New-Object W+RECT; [W]::GetWindowRect($w.MainWindowHandle,[ref]$r)|Out-Null; "rect $($r.L),$($r.T),$($r.R),$($r.B)"
    [W]::ShowWindow($w.MainWindowHandle,9)|Out-Null; [W]::SetForegroundWindow($w.MainWindowHandle)|Out-Null; Start-Sleep 3
    if($Run -eq 1){ Shot "01-accueil.png"
      [W]::SetForegroundWindow($w.MainWindowHandle)|Out-Null; Start-Sleep -m 500
      [System.Windows.Forms.SendKeys]::SendWait("{ENTER}"); "entree envoyee"; Start-Sleep 4; Shot "02-progres.png"
      $k=3; $last=Get-Date; $titre=$w.MainWindowTitle
      while(-not $p.HasExited){ Start-Sleep 2
        $w2=Win $p; if($w2 -and $w2.MainWindowTitle -ne $titre){ $titre=$w2.MainWindowTitle; "titre: $titre"; Shot ("{0:D2}-titre.png" -f $k); $k++ }
        if(-not $w2){ "plus de fenetre $(Get-Date -Format T)"; Shot ("{0:D2}-sans-fenetre.png" -f $k); $k++; $p.WaitForExit(); break }
        $iv = if($k -le 6){20}else{60}
        if(((Get-Date)-$last).TotalSeconds -ge $iv -and $k -le 14){ Shot ("{0:D2}-progres.png" -f $k); $k++; $last=Get-Date } }
    } else { Shot "R2-fenetre.png"; while(-not $p.HasExited){Start-Sleep 2} }
  } else { "aucune fenetre"; $p.WaitForExit() }
  "fin lancement $Run apres $([int]((Get-Date)-$t0).TotalSeconds)s code $($p.ExitCode)"
  "--- stdout"; Get-Content "$dir\stdout$Run.txt"; "--- stderr"; Get-Content "$dir\stderr$Run.txt" | Select -Last 20
  if($Run -eq 1){ Start-Sleep 3 }
}
"taille jeu Mo $([math]::Round(((Get-ChildItem $jeu -Recurse -File -Force | Measure Length -Sum).Sum/1MB),1)) fichiers $((Get-ChildItem $jeu -Recurse -File -Force | Measure).Count)"
if($prendVerrou){ Remove-Item "$root\pause-file.lock" }
"FIN TEST"
