# 27/12 mesures de FPS, sans WS_EX_LAYERED ; copie de arriere-plan-remise.ps1 ; 23/12 remise a neuf : copie de captures-chargement-dh\arriere-plan2.ps1 + SansFocus du 06/12 (test-beta\pilote.ps1), 200 min.
param([int]$Pilote)
Add-Type -TypeDefinition 'using System;using System.Runtime.InteropServices;public class Bg{[DllImport("user32.dll")]public static extern bool SetWindowPos(IntPtr h,IntPtr a,int x,int y,int w,int t,uint f);[DllImport("user32.dll")]public static extern bool SetProcessDPIAware();[DllImport("user32.dll")]public static extern IntPtr GetForegroundWindow();[DllImport("user32.dll")]public static extern IntPtr GetWindow(IntPtr h,uint c);[DllImport("user32.dll")]public static extern bool SetForegroundWindow(IntPtr h);[DllImport("user32.dll",EntryPoint="GetWindowLongPtrW")]public static extern IntPtr Get(IntPtr h,int i);[DllImport("user32.dll",EntryPoint="SetWindowLongPtrW")]public static extern IntPtr Set(IntPtr h,int i,IntPtr v);[DllImport("user32.dll")]public static extern bool SetLayeredWindowAttributes(IntPtr h,uint k,byte a,uint f);public static void SansFocus(IntPtr h){long e=Get(h,-20).ToInt64();long v=e|0x08000000L;if(v!=e)Set(h,-20,new IntPtr(v));}}'
[void][Bg]::SetProcessDPIAware()
$avant=[IntPtr]::Zero; $fin=(Get-Date).AddMinutes(200); $vus=@{}
$n=0;$ids=@()
while((Get-Date) -lt $fin -and (Get-Process -Id $Pilote -ea SilentlyContinue)){
 if($n++ % 10 -eq 0){ $all=Get-CimInstance Win32_Process -Property ProcessId,ParentProcessId; $ids=@($Pilote); for($k=0;$k -lt 5;$k++){ $ids+=@($all|?{$ids -contains $_.ParentProcessId -and $ids -notcontains $_.ProcessId}|%{$_.ProcessId}) } }
 $g=Get-Process javaw,java -ea SilentlyContinue | ? { $_.MainWindowHandle -ne 0 -and $ids -contains $_.Id }
 $fg=[Bg]::GetForegroundWindow()
 foreach($p in $g){ $h=$p.MainWindowHandle; if(-not $vus[$h]){ $vus[$h]=1; try{$p.PriorityClass='BelowNormal'}catch{} }
  # 0x1=garde la taille, 0x10=sans activer ; fond de la pile, hors ecran
  try{[Bg]::SansFocus($h)}catch{}; [void][Bg]::SetWindowPos($h,[IntPtr]1,-5000,-5000,0,0,0x11)
  if($fg -eq $h -and $avant -ne [IntPtr]::Zero){ [void][Bg]::SetForegroundWindow($avant) } }
 if($g.MainWindowHandle -notcontains $fg){ $avant=$fg }
 Start-Sleep -Milliseconds 300 }
