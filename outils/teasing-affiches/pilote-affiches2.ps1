# Passe de repérage des affiches de teasing (file PC, verrou tenu par la file). Instance Atheria-test-accueil, monde captures-chargement-dh.
$R='C:\Users\El-Afdal\Desktop\Atheria Zombie Edition'; $D="$R\instances\Atheria-test-accueil"; $M="$D\minecraft"; $O="$R\outils\teasing-affiches"; $S="$O\sortie-reperage2"; $C="$R\outils\captures-chargement-dh"
New-Item -ItemType Directory -Force $S | Out-Null
function J($t){ $l="$(Get-Date -Format HH:mm:ss) $t"; Add-Content "$O\journal.txt" $l -Encoding UTF8; $l }
Add-Type -TypeDefinition 'using System;using System.Runtime.InteropServices;public class Wn{[StructLayout(LayoutKind.Sequential)]public struct RECT{public int L,T,R,B;}[DllImport("user32.dll")]public static extern bool GetClientRect(IntPtr h,out RECT r);[DllImport("user32.dll")]public static extern bool GetWindowRect(IntPtr h,out RECT r);[DllImport("user32.dll")]public static extern bool MoveWindow(IntPtr h,int x,int y,int w,int t,bool p);[DllImport("user32.dll")]public static extern bool SetProcessDPIAware();}'
[void][Wn]::SetProcessDPIAware()
function Jeu { $d=@($script:pp.Id); $all=Get-CimInstance Win32_Process; for($k=0;$k -lt 4;$k++){ $d+=@($all|?{$d -contains $_.ParentProcessId -and $d -notcontains $_.ProcessId}|%{$_.ProcessId}) }; $all | ? { $_.Name -match '^javaw?\.exe$' -and $d -contains $_.ProcessId -and $_.CreationDate -ge $script:t0 } | sort CreationDate -desc | select -First 1 }
function Taille($id){ $h=(Get-Process -Id $id -ea SilentlyContinue).MainWindowHandle; if(-not $h -or $h -eq 0){return}; $a=New-Object Wn+RECT;$b=New-Object Wn+RECT; [void][Wn]::GetClientRect($h,[ref]$a); if($a.R -ne 1920 -or $a.B -ne 1080){ [void][Wn]::GetWindowRect($h,[ref]$b); [void][Wn]::MoveWindow($h,-5000,-5000,1920+($b.R-$b.L)-$a.R,1080+($b.B-$b.T)-$a.B,$true); J "fenetre ajustee" } }
$js="$M\kubejs\client_scripts\zz_captures_accueil.js"; $cmdd="$M\kubejs\capt"; $pose=@()
try{
 if(Get-Process javaw -ea SilentlyContinue | ? {$_.WorkingSet64 -gt 1GB}){ throw 'un javaw tourne deja' }
 if(Test-Path $js){ throw 'script de capture deja present dans l instance (passe precedente pas remise)' }
 Copy-Item "$C\zz_captures_accueil-passe3.js" $js; $pose+=$js
 New-Item -ItemType Directory -Force $cmdd | Out-Null
 Set-Content "$cmdd\cmd.json" '{"n":0,"id":"depart"}' -Encoding UTF8; $pose+="$cmdd\cmd.json"
 $sc="$M\screenshots"; $avant=@(Get-ChildItem $sc -Filter 'capt_aff2_*.png' -ea SilentlyContinue).Count; if($avant){ $arc="$sc\avant-affiches-$(Get-Date -Format yyyyMMdd-HHmm)"; New-Item -ItemType Directory $arc | Out-Null; Move-Item "$sc\capt_aff2_*.png" $arc }
 $script:t0=Get-Date; J "debut repérage (job $env:FILE_PC_JOB)"
 $script:pp=Start-Process "$env:LOCALAPPDATA\Programs\PrismLauncher\prismlauncher.exe" -ArgumentList '--launch','Atheria-test-accueil','--world','captures-chargement-dh','--profile','MikaMsaa' -PassThru
 $bg=Start-Process conhost.exe -ArgumentList '--headless','powershell.exe','-NoProfile','-ExecutionPolicy','Bypass','-File',"`"$C\arriere-plan2.ps1`"",$PID -PassThru
 $fin=(Get-Date).AddMinutes(30); $vu=0; $pret=$false
 while((Get-Date) -lt $fin -and -not $pret){ Start-Sleep 5; if($env:FILE_PC_ARRET -and (Test-Path $env:FILE_PC_ARRET)){ throw 'arret demande par la file' }; $j=Jeu; if($j){ if($j.ProcessId -ne $vu){$vu=$j.ProcessId; J "jeu PID $vu"}; Taille $vu }; try{$f=[IO.File]::Open("$M\logs\latest.log",'Open','Read','ReadWrite');$s=New-Object IO.StreamReader($f);$lg=$s.ReadToEnd();$s.Close()}catch{$lg=''}; if($lg -match '\[CAPT\] pret' -and (Get-Item "$M\logs\latest.log").LastWriteTime -gt $script:t0){ $pret=$true } }
 if(-not $pret){ throw 'client pas pret en 30 min' }
 J 'serie lancee'; Start-Sleep 20
 & powershell -NoProfile -ExecutionPolicy Bypass -File "$C\serie-p2.ps1" -Jeu $M -Serie "$O\serie_reperage2.json" | % { J $_; if(-not (Get-Process -Id $vu -ea SilentlyContinue)){ throw 'jeu mort' }; Taille $vu }
 Start-Sleep 30
}catch{ J "ERREUR $_" } finally {
 $j=Jeu; if($j){ $p=Get-Process -Id $j.ProcessId; [void]$p.CloseMainWindow(); if(-not $p.WaitForExit(120000)){ Stop-Process -Id $p.Id -Force; J 'java arrete' } else { J 'jeu quitte proprement' } }
 if($pp -and -not $pp.HasExited){ Stop-Process -Id $pp.Id }
 Copy-Item "$M\screenshots\capt_aff2_*.png" $S -Force -ea SilentlyContinue; Copy-Item "$M\logs\latest.log" "$S\latest.log" -Force -ea SilentlyContinue
 $arch="$O\retires-$(Get-Date -Format yyyyMMdd-HHmm)"; New-Item -ItemType Directory -Force $arch | Out-Null
 foreach($x in $pose){ if(Test-Path $x){ Move-Item $x $arch -Force } }
 J "FIN : $(@(Get-ChildItem $S -Filter 'capt_aff2_*.png').Count) images"
}
