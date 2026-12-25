param($Script,$Log,$Max=170)
$d='C:\Users\El-Afdal\Desktop\Atheria Zombie Edition\outils\teasing-affiches\pov-armes\vegas_detaille'
if (Get-Process vegas150 -ErrorAction SilentlyContinue) { 'VEGAS DEJA OUVERT, je ne touche a rien'; exit 0 }
Remove-Item "$d\$Log" -ErrorAction SilentlyContinue
$p=Start-Process 'C:\Program Files\VEGAS\VEGAS Pro 15.0\vegas150.exe' -ArgumentList "-SCRIPT:`"$d\$Script`"" -WindowStyle Minimized -PassThru
"PID $($p.Id)"; $p.Id | Out-File "$d\vegas_pid.txt" -Encoding ascii
for($i=0;$i -lt $Max;$i+=2){ Start-Sleep 2; if((Test-Path "$d\$Log") -and (Select-String -Path "$d\$Log" -Pattern '^FIN' -Quiet)){ break }; if($p.HasExited){'VEGAS SORTI';break} }
Get-Content "$d\$Log" -ErrorAction SilentlyContinue

if(-not $p.HasExited){ Stop-Process -Id $p.Id -Force; 'mon Vegas ferme (PID ' + $p.Id + ')' }

