$R='C:\Users\El-Afdal\Desktop\Atheria Zombie Edition'; $D="$R\instances\Atheria-test-PR49"; $M="$D\minecraft"; $O="$R\outils\test-pr49"; $S="$R\captures\pr49"; $FFEXE="$R\outils\ffmpeg\bin\ffmpeg.exe"
function J($t){ $l="$(Get-Date -Format HH:mm:ss) $t"; Add-Content "$O\journal.txt" $l -Encoding UTF8; $l }
Add-Type -TypeDefinition 'using System;using System.Runtime.InteropServices;public class Wq{[StructLayout(LayoutKind.Sequential)]public struct RECT{public int L,T,R,B;}[DllImport("user32.dll")]public static extern bool GetClientRect(IntPtr h,out RECT r);[DllImport("user32.dll")]public static extern bool GetWindowRect(IntPtr h,out RECT r);[DllImport("user32.dll")]public static extern bool SetWindowPos(IntPtr h,IntPtr a,int x,int y,int w,int t,uint f);[DllImport("user32.dll")]public static extern bool SetProcessDPIAware();[DllImport("user32.dll")]public static extern IntPtr GetForegroundWindow();[DllImport("user32.dll")]public static extern bool SetForegroundWindow(IntPtr h);[DllImport("user32.dll")]public static extern bool PostMessage(IntPtr h,uint m,IntPtr w,IntPtr l);}'
[void][Wq]::SetProcessDPIAware()
$script:avant=[IntPtr]::Zero
# fenetre 1920x1080 tout au fond, sans jamais prendre la main ; seulement notre javaw
function Jeu { $d=@($script:pp.Id); $all=Get-CimInstance Win32_Process -Property ProcessId,ParentProcessId,Name,CreationDate; for($k=0;$k -lt 5;$k++){ $d+=@($all|?{$d -contains $_.ParentProcessId -and $d -notcontains $_.ProcessId}|%{$_.ProcessId}) }; $all | ? { $_.Name -match '^javaw?\.exe$' -and $d -contains $_.ProcessId -and $_.CreationDate -ge $script:t0 } | sort CreationDate -desc | select -First 1 }
function Fond($h){ if(-not $h -or $h -eq 0){return}; $fg=[Wq]::GetForegroundWindow(); $a=New-Object Wq+RECT;$b=New-Object Wq+RECT; [void][Wq]::GetClientRect($h,[ref]$a);[void][Wq]::GetWindowRect($h,[ref]$b); $w=$b.R-$b.L; $t=$b.B-$b.T; if($a.R -gt 0 -and ($a.R -ne 1920 -or $a.B -ne 1080)){ $w=1920+$w-$a.R; $t=1080+$t-$a.B }; [void][Wq]::SetWindowPos($h,[IntPtr]1,0,0,$w,$t,0x10); if($fg -eq $h){ if($script:avant -ne [IntPtr]::Zero){ [void][Wq]::SetForegroundWindow($script:avant) } } else { $script:avant=$fg } }
function Txt($f){ try{ $s=[IO.File]::Open($f,'Open','Read','ReadWrite,Delete'); $r=New-Object IO.StreamReader($s); $t=$r.ReadToEnd(); $s.Close(); $t }catch{''} }
$vu=0; $lu=0; $film=$null; $etat='rien'
try{
 if(Get-Process java,javaw -ea SilentlyContinue | ? {$_.WorkingSet64 -gt 1GB}){ throw 'un java lourd tourne deja' }
 $script:t0=Get-Date; J "lancement"
 $script:pp=Start-Process "$env:LOCALAPPDATA\Programs\PrismLauncher\prismlauncher.exe" -ArgumentList '--launch','Atheria-test-PR49','--world','pr49-test3','--profile','MikaMsaa' -PassThru
 $fin=$script:t0.AddMinutes(38); $mort=$null; $titre=$false; $dern=Get-Date
 while((Get-Date) -lt $fin){
  Start-Sleep -Milliseconds 400
  if($env:FILE_PC_ARRET -and (Test-Path $env:FILE_PC_ARRET)){ throw 'arret demande par la file' }
  if(((Get-Date)-$dern).TotalSeconds -gt 4 -or -not $vu){ $dern=Get-Date; $j=Jeu; if($j){ if($j.ProcessId -ne $vu){ $vu=$j.ProcessId; J "jeu PID $vu a $([int]((Get-Date)-$script:t0).TotalSeconds) s" }; $mort=$null } elseif($vu){ if(-not $mort){$mort=Get-Date}; if(((Get-Date)-$mort).TotalSeconds -gt 90){ throw 'jeu ferme tout seul' } }; $g=Get-Process -Id $vu -ea SilentlyContinue; if($g){ Fond $g.MainWindowHandle; $h=$g.MainWindowHandle } }
  if((Get-Item "$M\logs\latest.log" -ea SilentlyContinue).LastWriteTime -lt $script:t0){ continue }
  $t=Txt "$M\logs\latest.log"; if($t.Length -lt $lu){ $lu=0 }; $n=$t.Substring($lu); $c=$n.LastIndexOf("`n"); if($c -lt 0){continue}; $n=$n.Substring(0,$c+1); $lu+=$c+1
  foreach($l in ($n -split "`n")){
   if($l -notmatch '\[PR49\] (.*)$'){ continue }
   $x=$Matches[1].Trim(); J "T+$([int]((Get-Date)-$script:t0).TotalSeconds)s $x"
   if($x -match '^TOUCHE end'){ [void][Wq]::PostMessage($h,0x100,[IntPtr]0x23,[IntPtr](1 -bor (79 -shl 16) -bor (1 -shl 24))); Start-Sleep -Milliseconds 80; [void][Wq]::PostMessage($h,0x101,[IntPtr]0x23,[IntPtr]([long]0xC0000001 -bor (79 -shl 16) -bor (1 -shl 24))) }
   elseif($x -match '^TOUCHE n'){ [void][Wq]::PostMessage($h,0x100,[IntPtr]0x4E,[IntPtr](1 -bor (49 -shl 16))); Start-Sleep -Milliseconds 80; [void][Wq]::PostMessage($h,0x101,[IntPtr]0x4E,[IntPtr]([long]0xC0000001 -bor (49 -shl 16))) }
   elseif($x -match '^TOUCHE f5'){ [void][Wq]::PostMessage($h,0x100,[IntPtr]0x74,[IntPtr](1 -bor (63 -shl 16))); Start-Sleep -Milliseconds 80; [void][Wq]::PostMessage($h,0x101,[IntPtr]0x74,[IntPtr]([long]0xC0000001 -bor (63 -shl 16))); Start-Sleep -Milliseconds 300 }
   elseif($x -match '^TOUCHE home'){ [void][Wq]::PostMessage($h,0x100,[IntPtr]0x24,[IntPtr](1 -bor (71 -shl 16) -bor (1 -shl 24))); Start-Sleep -Milliseconds 80; [void][Wq]::PostMessage($h,0x101,[IntPtr]0x24,[IntPtr]([long]0xC0000001 -bor (71 -shl 16) -bor (1 -shl 24))) }
   elseif($x -match '^SOURIS5 bas'){ [void][Wq]::PostMessage($h,0x20B,[IntPtr]((2 -shl 16) -bor 0x40),[IntPtr]((540 -shl 16) -bor 960)) }
   elseif($x -match '^SOURIS5 haut'){ [void][Wq]::PostMessage($h,0x20C,[IntPtr](2 -shl 16),[IntPtr]((540 -shl 16) -bor 960)) }
   elseif($x -match '^FILM (\w+)'){ $psi=New-Object Diagnostics.ProcessStartInfo; $psi.FileName=$FFEXE; $psi.Arguments="-y -hide_banner -loglevel error -f lavfi -i `"gfxcapture=hwnd=$($h):capture_cursor=0:max_framerate=60:width=-2:height=-2,hwdownload,format=bgra`" -c:v h264_nvenc -preset p5 -rc vbr -cq 19 -b:v 0 -pix_fmt yuv420p -t 40 `"$S\$($Matches[1]).mp4`""; $psi.UseShellExecute=$false; $psi.RedirectStandardInput=$true; $psi.CreateNoWindow=$true; $film=[Diagnostics.Process]::Start($psi) }
   elseif($x -match '^FILMFIN' -and $film){ if(-not $film.HasExited){ $film.StandardInput.Write('q'); $film.StandardInput.Flush(); [void]$film.WaitForExit(20000) } }
   elseif($x -eq 'FIN'){ $etat='fini' }
  }
  if($etat -eq 'fini'){ J 'sequence finie'; break }
 }
 if($etat -ne 'fini'){ J 'TEMPS DEPASSE' }
}catch{ J "ERREUR $_" } finally {
 $g=Get-Process -Id $vu -ea SilentlyContinue
 if($g){ [void]$g.CloseMainWindow(); if(-not $g.WaitForExit(120000)){ Stop-Process -Id $g.Id -Force; J 'java tue' } else { J 'jeu quitte proprement' } }
 if($pp -and -not $pp.HasExited){ Stop-Process -Id $pp.Id }
 Copy-Item "$M\screenshots\pr49_*.png" $S -Force -ea SilentlyContinue
 Copy-Item "$M\logs\latest.log" "$O\latest-$(Get-Date -Format HHmmss).log" -ea SilentlyContinue
 Copy-Item "$M\logs\kubejs\*.log" $O -Force -ea SilentlyContinue
 J 'FIN_PILOTE'
}
