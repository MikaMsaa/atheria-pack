# 27/12, passe f4 : comme arriere-plan-fps.ps1 (fenetre du jeu hors ecran, sans focus), plus des essais de quelques secondes demandes par le jeu
# dans variante.txt : cachee (defaut) | normale (priorite normale) | sous (a l'ecran, sous les autres fenetres) | devant (au premier plan, sans prendre le clavier).
# « sous » et « devant » seulement si personne n'a touche souris ou clavier depuis 60 s ; au moindre geste, la fenetre repart hors ecran.
param([int]$Pilote, [string]$Jeu)
Add-Type -TypeDefinition 'using System;using System.Runtime.InteropServices;public class Bg{[StructLayout(LayoutKind.Sequential)]public struct L{public uint t;public uint d;}[DllImport("user32.dll")]public static extern bool GetLastInputInfo(ref L l);public static double Repos(){L l=new L();l.t=8;GetLastInputInfo(ref l);return unchecked((uint)Environment.TickCount-l.d)/1000.0;}[DllImport("user32.dll")]public static extern bool SetWindowPos(IntPtr h,IntPtr a,int x,int y,int w,int t,uint f);[DllImport("user32.dll")]public static extern bool SetProcessDPIAware();[DllImport("user32.dll")]public static extern IntPtr GetForegroundWindow();[DllImport("user32.dll")]public static extern bool SetForegroundWindow(IntPtr h);[DllImport("user32.dll",EntryPoint="GetWindowLongPtrW")]public static extern IntPtr Get(IntPtr h,int i);[DllImport("user32.dll",EntryPoint="SetWindowLongPtrW")]public static extern IntPtr Set(IntPtr h,int i,IntPtr v);public static void SansFocus(IntPtr h){long e=Get(h,-20).ToInt64();long v=e|0x08000000L;if(v!=e)Set(h,-20,new IntPtr(v));}}'
[void][Bg]::SetProcessDPIAware()
$avant=[IntPtr]::Zero; $fin=(Get-Date).AddMinutes(60); $etat=@{}; $dit=''
$n=0;$ids=@(); $J="$Jeu\variante.log"
while((Get-Date) -lt $fin -and (Get-Process -Id $Pilote -ea SilentlyContinue)){
 if($n++ % 15 -eq 0){ $all=Get-CimInstance Win32_Process -Property ProcessId,ParentProcessId; $ids=@($Pilote); for($k=0;$k -lt 5;$k++){ $ids+=@($all|?{$ids -contains $_.ParentProcessId -and $ids -notcontains $_.ProcessId}|%{$_.ProcessId}) } }
 $v='cachee'; try{ if(Test-Path "$Jeu\variante.txt"){ $v=([IO.File]::ReadAllText("$Jeu\variante.txt")).Trim() } }catch{}
 $g=Get-Process javaw,java -ea SilentlyContinue | ? { $_.MainWindowHandle -ne 0 -and $ids -contains $_.Id }
 $fg=[Bg]::GetForegroundWindow(); $repos=[Bg]::Repos()
 $vu=$v; if($v -in 'sous','devant' -and $repos -lt 60){ $vu='cachee' }
 foreach($p in $g){ $h=$p.MainWindowHandle
  $pr=if($vu -eq 'cachee' -and $v -eq 'cachee'){'BelowNormal'}else{'Normal'}
  if($etat["p$h"] -ne $pr){ $etat["p$h"]=$pr; try{$p.PriorityClass=$pr}catch{} }
  try{[Bg]::SansFocus($h)}catch{}
  # 0x1=garde la taille, 0x2=garde la place, 0x10=sans activer ; [IntPtr]1=fond de la pile, -1=toujours devant, -2=plus toujours devant
  if($vu -eq 'devant'){ [void][Bg]::SetWindowPos($h,[IntPtr](-1),0,0,0,0,0x11); $etat["d$h"]=1 }
  else{ if($etat["d$h"]){ [void][Bg]::SetWindowPos($h,[IntPtr](-2),0,0,0,0,0x13); $etat["d$h"]=0 }
   if($vu -eq 'sous'){ [void][Bg]::SetWindowPos($h,[IntPtr]1,0,0,0,0,0x11) } else { [void][Bg]::SetWindowPos($h,[IntPtr]1,-5000,-5000,0,0,0x11) } }
  if($fg -eq $h -and $avant -ne [IntPtr]::Zero){ [void][Bg]::SetForegroundWindow($avant) } }
 if($g.MainWindowHandle -notcontains $fg){ $avant=$fg }
 if($g -and "$v>$vu" -ne $dit){ $dit="$v>$vu"; try{ Add-Content "$J" ("{0:HH:mm:ss.f} demande {1}, applique {2}, repos {3:n0} s" -f (Get-Date),$v,$vu,$repos) }catch{} }
 Start-Sleep -Milliseconds 200 }
