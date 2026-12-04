Add-Type -TypeDefinition 'using System;using System.Runtime.InteropServices;public class Bg{[DllImport("user32.dll")]public static extern bool SetWindowPos(IntPtr h,IntPtr a,int x,int y,int w,int t,uint f);[DllImport("user32.dll")]public static extern bool SetProcessDPIAware();[DllImport("user32.dll")]public static extern IntPtr GetForegroundWindow();[DllImport("user32.dll")]public static extern IntPtr GetWindow(IntPtr h,uint c);[DllImport("user32.dll")]public static extern bool SetForegroundWindow(IntPtr h);}'
[void][Bg]::SetProcessDPIAware()
$avant=[IntPtr]::Zero; $fin=(Get-Date).AddMinutes(60); $vus=@{}
while((Get-Date) -lt $fin){
 $g=Get-Process javaw -ea SilentlyContinue | ? { $_.MainWindowHandle -ne 0 }
 $fg=[Bg]::GetForegroundWindow()
 foreach($p in $g){ $h=$p.MainWindowHandle; if(-not $vus[$h]){ $vus[$h]=1; try{$p.PriorityClass='BelowNormal'}catch{} }
  # 0x1=garde la taille, 0x10=sans activer ; fond de la pile, hors ecran
  [void][Bg]::SetWindowPos($h,[IntPtr]1,-5000,-5000,0,0,0x11)
  if($fg -eq $h -and $avant -ne [IntPtr]::Zero){ [void][Bg]::SetForegroundWindow($avant) } }
 if($g.MainWindowHandle -notcontains $fg){ $avant=$fg }
 if(Test-Path "C:\Users\El-Afdal\Desktop\Atheria Zombie Edition\outils\pause-file.lock"){$vuL=1} elseif($vuL -and -not (Test-Path 'C:\Users\El-Afdal\Desktop\Atheria Zombie Edition\outils\pause-file.lock')){break}
 Start-Sleep -Milliseconds 300 }