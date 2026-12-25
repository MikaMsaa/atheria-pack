param([string]$act="shot",[string]$nom="x.png",[int]$x=0,[int]$y=0)
Add-Type -AssemblyName System.Windows.Forms,System.Drawing
Add-Type @"
using System; using System.Runtime.InteropServices;
public class W2 { [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
[DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h,int c);
[DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h,IntPtr a,int x,int y,int cx,int cy,uint f);
[DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
[DllImport("user32.dll")] public static extern bool SetCursorPos(int x,int y);
[DllImport("user32.dll")] public static extern void mouse_event(uint f,uint x,uint y,uint d,IntPtr e);
[DllImport("user32.dll")] public static extern void keybd_event(byte k,byte s,uint f,IntPtr e);
public struct RECT { public int L,T,R,B; } }
"@
$cap="C:\Users\El-Afdal\Desktop\Atheria Zombie Edition\outils\test-installateur\captures"; New-Item -ItemType Directory -Force $cap|Out-Null
$p=Get-Process javaw,java -EA SilentlyContinue | ? { $_.MainWindowHandle -ne 0 -and $_.MainWindowTitle -like "Atheria*" } | Select -First 1
if(-not $p){ "PAS DE FENETRE"; exit 2 }
$h=$p.MainWindowHandle
[W2]::ShowWindow($h,9)|Out-Null
[W2]::SetWindowPos($h,[IntPtr](-1),0,0,0,0,0x43)|Out-Null
[W2]::keybd_event(0x12,0,0,[IntPtr]::Zero); [W2]::keybd_event(0x12,0,2,[IntPtr]::Zero)
[W2]::SetForegroundWindow($h)|Out-Null; Start-Sleep -m 600
$r=New-Object W2+RECT; [W2]::GetWindowRect($h,[ref]$r)|Out-Null
"titre '$($p.MainWindowTitle)' pid $($p.Id) rect $($r.L),$($r.T),$($r.R),$($r.B) taille $($r.R-$r.L)x$($r.B-$r.T)"
if($act -eq "click"){ [W2]::SetCursorPos($r.L+$x,$r.T+$y)|Out-Null; Start-Sleep -m 200; [W2]::mouse_event(2,0,0,0,[IntPtr]::Zero); [W2]::mouse_event(4,0,0,0,[IntPtr]::Zero); "clic $x,$y"; Start-Sleep 2 }
if($act -eq "enter"){ [System.Windows.Forms.SendKeys]::SendWait("{ENTER}"); "entree"; Start-Sleep 2 }
$wd=$r.R-$r.L; $ht=$r.B-$r.T; $bmp=New-Object System.Drawing.Bitmap $wd,$ht; $g=[System.Drawing.Graphics]::FromImage($bmp); $g.CopyFromScreen($r.L,$r.T,0,0,$bmp.Size); $bmp.Save("$cap\$nom",[System.Drawing.Imaging.ImageFormat]::Png); $g.Dispose(); $bmp.Dispose(); "shot $nom $(Get-Date -Format T)"
