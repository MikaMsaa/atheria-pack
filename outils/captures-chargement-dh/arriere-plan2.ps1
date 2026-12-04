param([int]$Pilote)
Add-Type -TypeDefinition 'using System;using System.Runtime.InteropServices;public class Bg{[DllImport("user32.dll")]public static extern bool SetWindowPos(IntPtr h,IntPtr a,int x,int y,int w,int t,uint f);[DllImport("user32.dll")]public static extern bool SetProcessDPIAware();[DllImport("user32.dll")]public static extern IntPtr GetForegroundWindow();[DllImport("user32.dll")]public static extern IntPtr GetWindow(IntPtr h,uint c);[DllImport("user32.dll")]public static extern bool SetForegroundWindow(IntPtr h);}'
[void][Bg]::SetProcessDPIAware()
$avant=[IntPtr]::Zero; $fin=(Get-Date).AddMinutes(60); $vus=@{}
$n=0;$ids=@()
while((Get-Date) -lt $fin -and (Get-Process -Id $Pilote -ea SilentlyContinue)){
 if($n++ % 10 -eq 0){ $all=Get-CimInstance Win32_Process -Property ProcessId,ParentProcessId; $ids=@($Pilote); for($k=0;$k -lt 5;$k++){ $ids+=@($all|?{$ids -contains $_.ParentProcessId -and $ids -notcontains $_.ProcessId}|%{$_.ProcessId}) } }
 $g=Get-Process javaw,java -ea SilentlyContinue | ? { $_.MainWindowHandle -ne 0 -and $ids -contains $_.Id }
 $fg=[Bg]::GetForegroundWindow()
 foreach($p in $g){ $h=$p.MainWindowHandle; if(-not $vus[$h]){ $vus[$h]=1; try{$p.PriorityClass='BelowNormal'}catch{} }
  # 0x1=garde la taille, 0x10=sans activer ; fond de la pile, hors ecran
  [void][Bg]::SetWindowPos($h,[IntPtr]1,-5000,-5000,0,0,0x11)
  if($fg -eq $h -and $avant -ne [IntPtr]::Zero){ [void][Bg]::SetForegroundWindow($avant) } }
 if($g.MainWindowHandle -notcontains $fg){ $avant=$fg }
 Start-Sleep -Milliseconds 300 }