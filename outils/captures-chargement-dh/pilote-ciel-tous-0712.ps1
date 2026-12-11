# 07/12 soir (planches Lumiere du jeu, tous les plans exterieurs) : copie de pilote-ciel-c07c25.ps1, sortie sortie-ciel-tous-0712, un lot par lancement (-Serie serie_ciel_tous_0712_lot<N>.json), pas de generation de serie ici.
# 07/12 13:30 (Mika « est-ce que c'est comme dans le jeu ? » sur C07 orage4 et C25 teinter) : copie de pilote-ciel.ps1, sortie propre sortie-ciel-c07c25.
# 07/12 (Mika 04:45Z « C30 : c'est vraiment le ciel du jeu et l'eclairage du jeu a ces heures-la ? ») : captures en jeu de C29/C30/C33,
# meme lieu, meme heure de jeu, meme axe ; instance Atheria-test-accueil (Complementary Unbound aux reglages de Mika, DH), monde
# trailer-ciel-0712 (25 regions de carte-gel-definitif autour des toits du lieu B). Fenetre hors ecran, rien a la souris de Mika.
param([string]$Serie = 'serie_ciel_tous_0712_lot1.json')
$R='C:\Users\El-Afdal\Desktop\Atheria Zombie Edition'; $D="$R\instances\Atheria-test-accueil"; $M="$D\minecraft"; $O="$R\outils\captures-chargement-dh"; $L="$R\outils\pause-file.lock"; $S="$O\sortie-ciel-tous-0712"
New-Item -ItemType Directory -Force $S | Out-Null
function J($t){ $l="$(Get-Date -Format HH:mm:ss) $t"; Add-Content "$O\journal-pilote.txt" $l -Encoding UTF8; $l }
Add-Type -TypeDefinition 'using System;using System.Runtime.InteropServices;public class Wn{[StructLayout(LayoutKind.Sequential)]public struct RECT{public int L,T,R,B;}[DllImport("user32.dll")]public static extern bool GetClientRect(IntPtr h,out RECT r);[DllImport("user32.dll")]public static extern bool GetWindowRect(IntPtr h,out RECT r);[DllImport("user32.dll")]public static extern bool MoveWindow(IntPtr h,int x,int y,int w,int t,bool p);[DllImport("user32.dll")]public static extern bool SetProcessDPIAware();}'
[void][Wn]::SetProcessDPIAware()
function Jeu { $d=@($script:pp.Id); $all=Get-CimInstance Win32_Process; for($k=0;$k -lt 4;$k++){ $d+=@($all|?{$d -contains $_.ParentProcessId -and $d -notcontains $_.ProcessId}|%{$_.ProcessId}) }; $all | ? { $_.Name -match '^javaw?\.exe$' -and $d -contains $_.ProcessId -and $_.CreationDate -ge $script:t0 } | sort CreationDate -desc | select -First 1 }
function Taille($id){ $h=(Get-Process -Id $id -ea SilentlyContinue).MainWindowHandle; if(-not $h -or $h -eq 0){return}; $a=New-Object Wn+RECT;$b=New-Object Wn+RECT; [void][Wn]::GetClientRect($h,[ref]$a); if($a.R -ne 1920 -or $a.B -ne 1080){ [void][Wn]::GetWindowRect($h,[ref]$b); [void][Wn]::MoveWindow($h,-5000,-5000,1920+($b.R-$b.L)-$a.R,1080+($b.B-$b.T)-$a.B,$true); [void][Wn]::GetClientRect($h,[ref]$a); J "fenetre $($a.R)x$($a.B)" } }
function Log { try{$f=[IO.File]::Open("$M\logs\latest.log",'Open','Read','ReadWrite');$s=New-Object IO.StreamReader($f);$t=$s.ReadToEnd();$s.Close();$t}catch{''} }
$moi=$false; $js="$M\kubejs\client_scripts\zz_captures_accueil.js"
try{
 if(Get-Process javaw -ea SilentlyContinue | ? {$_.WorkingSet64 -gt 1GB}){ throw 'un javaw tourne deja' }
 if(-not (Test-Path "$O\$Serie")){ throw "serie absente $Serie" }
 $sc="$M\screenshots"; if(Test-Path $sc){ Get-ChildItem $sc -Filter 'capt_*.png' | % { Move-Item $_.FullName "$S\ancien_$($_.Name)" -Force } }
 Copy-Item "$O\zz_captures_accueil-ciel.js" $js -Force; New-Item -ItemType Directory -Force "$M\kubejs\capt" | Out-Null
 if(Test-Path "$M\kubejs\capt\cmd.json"){ Move-Item "$M\kubejs\capt\cmd.json" "$M\kubejs\capt\cmd.json.avant-ciel" -Force }
 if(-not $env:FILE_PC_VERROU){ $fs=[IO.File]::Open($L,'CreateNew','Write');$by=[Text.Encoding]::ASCII.GetBytes("captures-ciel PID $PID $(Get-Date -Format s)");$fs.Write($by,0,$by.Length);$fs.Close();$moi=$true }
 $script:t0=Get-Date; J "ciel tous ($Serie) : debut PID $PID"
 $script:pp=Start-Process "$env:LOCALAPPDATA\Programs\PrismLauncher\prismlauncher.exe" -ArgumentList '--launch','Atheria-test-accueil','--world','trailer-ciel-0712','--profile','MikaMsaa' -PassThru
 $bg=Start-Process conhost.exe -ArgumentList '--headless','powershell.exe','-NoProfile','-ExecutionPolicy','Bypass','-File',"`"$O\arriere-plan2.ps1`"",$PID -PassThru
 $fin=(Get-Date).AddMinutes(30); $vu=0; $dep=$null; $go=$false
 while((Get-Date) -lt $fin -and -not $go){ Start-Sleep 5; $lg=Log
  if($vu -and $lg -match 'logged in with entity id' -and (Get-Item "$M\logs\latest.log").LastWriteTime -gt $script:t0){ J 'monde charge'; Start-Sleep 45; $go=$true }
  $j=Jeu; if($j){ if($j.ProcessId -ne $vu){$vu=$j.ProcessId; J "jeu PID $vu"}; Taille $vu; $dep=$null } elseif($vu){ if(-not $dep){$dep=Get-Date}; if(((Get-Date)-$dep).TotalSeconds -gt 60){throw 'jeu ferme'} } }
 if(-not $go){throw 'monde pas charge en 30 min'}
 Taille $vu
 & powershell -NoProfile -ExecutionPolicy Bypass -File "$O\serie-p2.ps1" -Jeu $M -Serie "$O\$Serie" | % { J $_; if(-not (Get-Process -Id $vu -ea SilentlyContinue)){ throw 'jeu mort' }; Taille $vu }
 Start-Sleep 20
}catch{ J "ERREUR $_" } finally {
 $j=Jeu; if($j){ $p=Get-Process -Id $j.ProcessId; [void]$p.CloseMainWindow(); if(-not $p.WaitForExit(120000)){ Stop-Process -Id $p.Id -Force; J 'java tue' } else { J 'jeu quitte proprement' } }
 if($pp -and -not $pp.HasExited){ Stop-Process -Id $pp.Id }
 Copy-Item "$M\screenshots\capt_*.png" $S -Force -ea SilentlyContinue; Copy-Item "$M\logs\latest.log" "$S\latest.log" -Force -ea SilentlyContinue
 if($moi -and ((Get-Content $L -Raw) -match "PID $PID\b")){ Remove-Item $L; J 'verrou rendu' }
 if(Test-Path $js){ Move-Item $js "$js.desactive-ciel" -Force }
 if(Test-Path "$M\kubejs\capt\cmd.json"){ Move-Item "$M\kubejs\capt\cmd.json" "$M\kubejs\capt\cmd.json.ciel" -Force }
 J 'FIN_PILOTE_CIEL'
}
