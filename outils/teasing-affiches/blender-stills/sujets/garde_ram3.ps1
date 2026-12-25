# arrete seulement le Blender de cette serie (ligne de commande contenant C37) si la RAM libre passe sous 500 Mo 3 fois de suite
$n=0; $min=99999
while($true){ $l=[int]((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory/1KB); if($l -lt $min){$min=$l; "$(Get-Date -Format T) min $l Mo"}
 if($l -lt 500){$n++}else{$n=0}
 if($n -ge 3){ Get-CimInstance Win32_Process -Filter "name='blender.exe'" | ?{$_.CommandLine -match 'C37'} | %{ "ARRET $($_.ProcessId)"; Stop-Process -Id $_.ProcessId -Force }; break }
 if(Test-Path "$PSScriptRoot\essais\am4k\fini.txt"){break}; Start-Sleep 5 }
