# Dépose le test des sons quand Mika est inactif depuis 15 min et que la RAM et la file sont libres. S'arrête quand le
# test a tourné une fois, après 48 h, ou si le fichier arreter-guetteur-1912.txt existe. N'ouvre aucune fenêtre.
. "$PSScriptRoot\inactivite.ps1"
$F = "$PSScriptRoot\..\..\file-pc"; $Jr = "$PSScriptRoot\guetteur-1912.txt"; $Fin = "$PSScriptRoot\guetteur-fini-1912.txt"
function L($t) { "$(Get-Date -Format s) $t" | Out-File $Jr -Append -Encoding utf8 }
L "guetteur PID $PID session $((Get-Process -Id $PID).SessionId) inactivite $(Get-Inactivite) s"
$d = Get-Date
while (((Get-Date) - $d).TotalHours -lt 48 -and -not (Test-Path "$PSScriptRoot\arreter-guetteur-1912.txt")) {
  Start-Sleep -Seconds 20
  if ((Get-Inactivite) -lt 900) { continue }
  if ((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory / 1024 -lt 5000) { continue }
  if (@(Get-ChildItem "$F\attente", "$F\en-cours" -Filter *.json).Count -or (Test-Path "$F\..\pause-file.lock") -or (Get-Process javaw, prismlauncher -ErrorAction SilentlyContinue)) { continue }
  $o = powershell -NoProfile -ExecutionPolicy Bypass -File "$F\deposer.ps1" -Job "$PSScriptRoot\job-test-musique-1912.json"
  if (("$o") -notmatch 'DEPOSE (\S+)') { L "depot refuse : $o"; Start-Sleep -Seconds 600; continue }
  $id = $matches[1]; L "depose $id"
  while (-not (Test-Path "$F\fini\$id.resultat.json")) {
    Start-Sleep -Seconds 10
    # Mika revient avant le départ : on retire notre job de la file
    if ((Get-Inactivite) -lt 900 -and (Test-Path "$F\attente\$id.json")) { powershell -NoProfile -ExecutionPolicy Bypass -File "$F\annuler.ps1" -Id $id | Out-Null; L "retire, Mika actif"; break }
  }
  if (-not (Test-Path "$F\fini\$id.resultat.json")) { continue }
  $r = Get-Content "$F\fini\$id.resultat.json" -Raw | ConvertFrom-Json
  L "fini $id statut $($r.statut) code $($r.code)"
  if ($r.code -eq 3 -or $r.statut -eq 'abandon') { continue }
  "$id" | Out-File $Fin -Encoding utf8; exit 0
}
L "guetteur arrete sans avoir tourne"; "SANS_TEST" | Out-File $Fin -Encoding utf8
