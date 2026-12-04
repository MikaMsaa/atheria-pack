# Suit la derniere passe : attend un motif (ou la fin), puis affiche les lignes utiles. Lecture partagee du journal.
param([string]$Attendre = 'FIN_PILOTE', [string]$Filtre = '.', [int]$MaxS = 560, [int]$Dernieres = 45, [string]$Sauf = 'coeur ')
$B = 'C:\Users\El-Afdal\Desktop\Atheria Zombie Edition\outils\test-beta'
function Lire($f) { for ($k = 0; $k -lt 6; $k++) { try { $c = [IO.File]::Open($f, 'Open', 'Read', 'ReadWrite,Delete'); $r = New-Object IO.StreamReader($c); $x = $r.ReadToEnd(); $c.Close(); return $x } catch { Start-Sleep -Milliseconds 300 } }; '' }
$t = Get-Date; $x = ''
while (((Get-Date) - $t).TotalSeconds -lt $MaxS) {
  $D = (Get-ChildItem $B -Directory -Filter 'passe-partie*' | Sort-Object Name | Select-Object -Last 1).FullName
  $x = Lire "$D\journal.txt"
  if ($x -match "FIN_PILOTE|$Attendre") { break }
  Start-Sleep 10
}
$D
($x -split "`n") | Where-Object { $_ -cmatch $Filtre -and $_ -cnotmatch $Sauf } | Select-Object -Last $Dernieres | ForEach-Object { $l = $_.TrimEnd(); if ($l.Length -gt 9) { $l.Substring(9, [Math]::Min(215, $l.Length - 9)) } }
