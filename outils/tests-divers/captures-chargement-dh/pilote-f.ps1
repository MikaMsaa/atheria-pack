$R='C:\Users\El-Afdal\Desktop\Atheria Zombie Edition'; $D="$R\instances\Atheria-test-accueil"; $M="$D\minecraft"; $O="$R\outils\captures-chargement-dh"; $L="$R\outils\pause-file.lock"; $S="$O\sortie-passe2"
New-Item -ItemType Directory -Force $S | Out-Null
function J($t){ $l="$(Get-Date -Format HH:mm:ss) $t"; Add-Content "$O\journal-pilote.txt" $l -Encoding UTF8; $l }
Add-Type -TypeDefinition 'using System;using System.Runtime.InteropServices;public class Wn{[StructLayout(LayoutKind.Sequential)]public struct RECT{public int L,T,R,B;}[DllImport("user32.dll")]public static extern bool GetClientRect(IntPtr h,out RECT r);[DllImport("user32.dll")]public static extern bool GetWindowRect(IntPtr h,out RECT r);[DllImport("user32.dll")]public static extern bool MoveWindow(IntPtr h,int x,int y,int w,int t,bool p);[DllImport("user32.dll")]public static extern bool SetProcessDPIAware();[DllImport("user32.dll")]public static extern bool ShowWindow(IntPtr h,int c);}'
[void][Wn]::SetProcessDPIAware()
function Jeu { $d=@($script:pp.Id); $all=Get-CimInstance Win32_Process; for($k=0;$k -lt 4;$k++){ $d+=@($all|?{$d -contains $_.ParentProcessId -and $d -notcontains $_.ProcessId}|%{$_.ProcessId}) }; $all | ? { $_.Name -match '^javaw?\.exe$' -and $d -contains $_.ProcessId -and $_.CreationDate -ge $script:t0 } | sort CreationDate -desc | select -First 1 }
function Taille($id){ $h=(Get-Process -Id $id -ea SilentlyContinue).MainWindowHandle; if(-not $h -or $h -eq 0){return}; $a=New-Object Wn+RECT;$b=New-Object Wn+RECT; [void][Wn]::GetClientRect($h,[ref]$a); if($a.R -ne 1920 -or $a.B -ne 1080){  [void][Wn]::GetClientRect($h,[ref]$a);[void][Wn]::GetWindowRect($h,[ref]$b); [void][Wn]::MoveWindow($h,-5000,-5000,1920+($b.R-$b.L)-$a.R,1080+($b.B-$b.T)-$a.B,$true); [void][Wn]::GetClientRect($h,[ref]$a); J "fenetre $($a.R)x$($a.B)" } }
function Log { try{$f=[IO.File]::Open("$M\logs\latest.log",'Open','Read','ReadWrite');$s=New-Object IO.StreamReader($f);$t=$s.ReadToEnd();$s.Close();$t}catch{''} }
$moi=$false
try{
 if(Get-Process javaw -ea SilentlyContinue | ? {$_.WorkingSet64 -gt 1GB}){ throw 'un javaw tourne deja' }
 $sc="$M\screenshots"; if(Test-Path "$sc\capt_pc_centre.png"){ Rename-Item $sc 'screenshots-passe2a'; New-Item -ItemType Directory $sc | Out-Null }
 $fs=[IO.File]::Open($L,'CreateNew','Write');$by=[Text.Encoding]::ASCII.GetBytes("captures-chargement-dh PID $PID $(Get-Date -Format s)");$fs.Write($by,0,$by.Length);$fs.Close();$moi=$true
 $script:t0=Get-Date; J "verrou pris PID $PID"
 $script:pp=Start-Process "$env:LOCALAPPDATA\Programs\PrismLauncher\prismlauncher.exe" -ArgumentList '--launch','Atheria-test-accueil','--world','captures-chargement-dh','--profile','MikaMsaa' -PassThru
 $bg=Start-Process conhost.exe -ArgumentList '--headless','powershell.exe','-NoProfile','-ExecutionPolicy','Bypass','-File',"`"$O\arriere-plan2.ps1`"",$PID -PassThru
 $go="$O\go.txt"; $fin=(Get-Date).AddMinutes(45); $vu=0; $dep=$null
 while((Get-Date) -lt $fin -and -not (Test-Path $go)){ Start-Sleep 5; $lg=Log; if($vu -and (Get-Item "$M\logs\latest.log" -ea SilentlyContinue).CreationTime -and $lg -match 'logged in with entity id' -and (Get-Item "$M\logs\latest.log").LastWriteTime -gt $script:t0 -and $neuf){ $jar=(Get-Item "$M\mods\atheria_accueil-1.0.0.jar").Length; $sp=Select-String -Path "$M\kubejs\server_scripts\atheria_spawn_sur.js" -SimpleMatch 'guardvillagers|atheria_accueil' -Quiet; J "jar $jar spawn_sur $sp"; if($jar -lt 22MB -or -not $sp){ throw 'nouvelle version pas installee' }; Start-Sleep 30; Set-Content $go 'auto' }; if($vu -and -not $neuf -and $lg -and $lg -notmatch 'logged in with entity id' -and (Get-Item "$M\logs\latest.log").LastWriteTime -gt $script:t0.AddSeconds(20)){ $neuf=$true }; $j=Jeu; if($j){ if($j.ProcessId -ne $vu){$vu=$j.ProcessId; J "jeu PID $vu"}; Taille $vu; $dep=$null } elseif($vu){ if(-not $dep){$dep=Get-Date}; if(((Get-Date)-$dep).TotalSeconds -gt 60){throw 'jeu ferme'} } }
 if(-not (Test-Path $go)){throw 'pas de go en 45 min'}
 J 'serie lancee'; Taille $vu
 & powershell -NoProfile -ExecutionPolicy Bypass -File "$O\serie-p2.ps1" -Jeu $M -Serie "$O\serie_passe2.json" | % { J $_; if(-not (Get-Process -Id $vu -ea SilentlyContinue)){ J 'JEU MORT'; throw 'jeu mort' }; Taille $vu }
 Start-Sleep 70
}catch{ J "ERREUR $_" } finally {
 $j=Jeu; if($j){ $p=Get-Process -Id $j.ProcessId; [void]$p.CloseMainWindow(); if(-not $p.WaitForExit(120000)){ Stop-Process -Id $p.Id -Force; J 'java tue' } else { J 'jeu quitte proprement' } }
 if($pp -and -not $pp.HasExited){ Stop-Process -Id $pp.Id }
 Copy-Item "$M\screenshots\capt_*.png" $S -Force -ea SilentlyContinue; Copy-Item "$M\logs\latest.log" "$S\latest.log" -Force; Copy-Item "$M\logs\kubejs\*.log" $S -Force -ea SilentlyContinue
 if($moi -and ((Get-Content $L -Raw) -match "PID $PID\b")){ Remove-Item $L; J 'verrou rendu' }
 foreach($x in 'client_scripts\zz_captures_accueil.js','startup_scripts\zz_fps_menu.js'){ if(Test-Path "$M\kubejs\$x"){ Rename-Item "$M\kubejs\$x" ((Split-Path $x -Leaf)+'.desactive-passe3') } }
 foreach($x in @("$O\go.txt","$M\kubejs\capt\cmd.json")){ if(Test-Path $x){ Rename-Item $x ((Split-Path $x -Leaf)+'.passe3') } }
 J 'FIN_PILOTE'
}