$R='C:\Users\El-Afdal\Desktop\Atheria Zombie Edition'; $D="$R\instances\Atheria-test-accueil"; $M="$D\minecraft"; $O="$R\outils\captures-chargement-dh"; $L="$R\outils\pause-file.lock"; $S="$O\sortie"
New-Item -ItemType Directory -Force $S | Out-Null
function J($t){ $l="$(Get-Date -Format HH:mm:ss) $t"; Add-Content "$O\journal-pilote.txt" $l -Encoding UTF8; $l }
Add-Type -TypeDefinition 'using System;using System.Runtime.InteropServices;public class Wn{[StructLayout(LayoutKind.Sequential)]public struct RECT{public int L,T,R,B;}[DllImport("user32.dll")]public static extern bool GetClientRect(IntPtr h,out RECT r);[DllImport("user32.dll")]public static extern bool GetWindowRect(IntPtr h,out RECT r);[DllImport("user32.dll")]public static extern bool MoveWindow(IntPtr h,int x,int y,int w,int t,bool p);[DllImport("user32.dll")]public static extern bool SetProcessDPIAware();[DllImport("user32.dll")]public static extern bool ShowWindow(IntPtr h,int c);}'
[void][Wn]::SetProcessDPIAware()
function Jeu { Get-CimInstance Win32_Process -Filter "Name='javaw.exe' OR Name='java.exe'" | ? { $_.CreationDate -ge $script:t0 -and $_.CommandLine -match 'net\.minecraft\.client\.main\.Main|NewLaunch|prism' } | sort CreationDate -desc | select -First 1 }
function Taille($id){ $h=(Get-Process -Id $id -ea SilentlyContinue).MainWindowHandle; if(-not $h -or $h -eq 0){return}; $a=New-Object Wn+RECT;$b=New-Object Wn+RECT; [void][Wn]::GetClientRect($h,[ref]$a); if($a.R -ne 1920 -or $a.B -ne 1080){  [void][Wn]::GetClientRect($h,[ref]$a);[void][Wn]::GetWindowRect($h,[ref]$b); [void][Wn]::MoveWindow($h,-5000,-5000,1920+($b.R-$b.L)-$a.R,1080+($b.B-$b.T)-$a.B,$true); [void][Wn]::GetClientRect($h,[ref]$a); J "fenetre $($a.R)x$($a.B)" } }
function Log { try{$f=[IO.File]::Open("$M\logs\latest.log",'Open','Read','ReadWrite');$s=New-Object IO.StreamReader($f);$t=$s.ReadToEnd();$s.Close();$t}catch{''} }
$moi=$false
try{
 if(Get-Process javaw -ea SilentlyContinue){ throw 'un javaw tourne deja' }
 $fs=[IO.File]::Open($L,'CreateNew','Write');$by=[Text.Encoding]::ASCII.GetBytes("captures-chargement-dh PID $PID $(Get-Date -Format s)");$fs.Write($by,0,$by.Length);$fs.Close();$moi=$true
 $script:t0=Get-Date; J "verrou pris PID $PID"
 $pp=Start-Process "$env:LOCALAPPDATA\Programs\PrismLauncher\prismlauncher.exe" -ArgumentList '--launch','Atheria-test-accueil','--profile','MikaMsaa' -PassThru
 $go="$O\go.txt"; $fin=(Get-Date).AddMinutes(45); $vu=0; $dep=$null
 while((Get-Date) -lt $fin -and -not (Test-Path $go)){ Start-Sleep 5; if((Log) -match 'fps menu[\s\S]*fps menu[\s\S]*fps menu[\s\S]*fps menu[\s\S]*fps menu[\s\S]*fps menu[\s\S]*fps menu[\s\S]*fps menu' -and (Get-Item "$M\logs\latest.log").LastWriteTime -gt $script:t0.AddMinutes(1)){throw 'fps mesures'}; $j=Jeu; if($j){ if($j.ProcessId -ne $vu){$vu=$j.ProcessId; J "jeu PID $vu"}; Taille $vu; $dep=$null } elseif($vu){ if(-not $dep){$dep=Get-Date}; if(((Get-Date)-$dep).TotalSeconds -gt 60){throw 'jeu ferme'} } }
 if(-not (Test-Path $go)){throw 'pas de go en 45 min'}
 J 'serie lancee'; Taille $vu
 & powershell -NoProfile -ExecutionPolicy Bypass -File "$O\serie-p2.ps1" -Jeu $M -Serie "$O\serie_passe2.json" | % { J $_; if(-not (Get-Process -Id $vu -ea SilentlyContinue)){ J 'JEU MORT'; throw 'jeu mort' }; Taille $vu }
 Start-Sleep 70
}catch{ J "ERREUR $_" } finally {
 $j=Jeu; if($j){ $p=Get-Process -Id $j.ProcessId; [void]$p.CloseMainWindow(); if(-not $p.WaitForExit(120000)){ Stop-Process -Id $p.Id -Force; J 'java tue' } else { J 'jeu quitte proprement' } }
 if($pp -and -not $pp.HasExited){ Stop-Process -Id $pp.Id }
 Copy-Item "$M\screenshots\capt_*.png" $S -Force -ea SilentlyContinue; Copy-Item "$M\logs\latest.log" "$S\latest.log" -Force; Copy-Item "$M\logs\kubejs\*.log" $S -Force -ea SilentlyContinue
 if($moi -and ((Get-Content $L -Raw) -match "PID $PID\b")){ Remove-Item $L; J 'verrou rendu' }
 J 'FIN_PILOTE'
}