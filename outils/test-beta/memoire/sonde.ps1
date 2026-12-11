# Sonde memoire : toutes les 60 s, ce que prend le jeu (tas, hors tas) et ce qu'il reste au PC. Ne lance rien, lit seulement.
param([int]$Minutes = 60, [string]$Sortie = "$PSScriptRoot\sonde.csv")
$jstat = "$env:APPDATA\PrismLauncher\java\java-runtime-delta\bin\jstat.exe"
"heure;pid;prive;ws;tas_engage;tas_utilise;meta;codecache_ccs;threads;handles;dispo;libre;veille;modifie;compression;commit" | Out-File $Sortie -Encoding utf8
$fin = (Get-Date).AddMinutes($Minutes)
while ((Get-Date) -lt $fin) {
  $j = Get-Process javaw -ErrorAction SilentlyContinue | sort WorkingSet64 -desc | select -first 1
  if (-not $j) { Start-Sleep 20; continue }
  $g = (& $jstat -gc $j.Id 2>$null | select -last 1) -split '\s+' | ? { $_ }
  # jstat -gc (G1) : S0C S1C S0U S1U EC EU OC OU MC MU CCSC CCSU ...
  $n = $g | % { [double]($_ -replace ',', '.') }
  $tasE = [int](($n[0] + $n[1] + $n[4] + $n[6]) / 1024); $tasU = [int](($n[2] + $n[3] + $n[5] + $n[7]) / 1024)
  $m = Get-CimInstance Win32_PerfFormattedData_PerfOS_Memory
  $c = Get-Process 'Memory Compression' -ErrorAction SilentlyContinue
  "{0};{1};{2};{3};{4};{5};{6};{7};{8};{9};{10};{11};{12};{13};{14};{15}" -f (Get-Date -f HH:mm:ss), $j.Id, [int]($j.PrivateMemorySize64/1MB), [int]($j.WorkingSet64/1MB), $tasE, $tasU, [int]($n[8]/1024), [int]($n[10]/1024), $j.Threads.Count, $j.HandleCount, $m.AvailableMBytes, [int]($m.FreeAndZeroPageListBytes/1MB), [int](($m.StandbyCacheCoreBytes+$m.StandbyCacheNormalPriorityBytes+$m.StandbyCacheReserveBytes)/1MB), [int]($m.ModifiedPageListBytes/1MB), [int]($c.WorkingSet64/1MB), [int]($m.CommittedBytes/1MB) | Out-File $Sortie -Append -Encoding utf8
  Start-Sleep 60
}
