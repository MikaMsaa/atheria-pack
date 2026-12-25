# 23/12 : redepose le test Pusher quand le PC est libre (15 min sans clavier/souris, ni Blender ni Minecraft),
# attend son resultat, recommence s'il a ete refuse (Mika revenu). 4 h au plus. Ecrit le resultat final dans guetteur-pusher-2312.txt
. "$PSScriptRoot\inactivite.ps1"
$Sortie = "$PSScriptRoot\guetteur-pusher-2312.txt"
$fin = (Get-Date).AddHours(4)
while ((Get-Date) -lt $fin) {
  if ((Get-Inactivite) -ge 900 -and -not (Get-Process blender, javaw -ErrorAction SilentlyContinue)) {
    $r = & powershell -NoProfile -ExecutionPolicy Bypass -File "$PSScriptRoot\..\..\file-pc\deposer.ps1" -Job "$PSScriptRoot\job-test-pusher-2312.json"
    $id = ([regex]'DEPOSE (\S+)').Match(($r -join ' ')).Groups[1].Value
    "$(Get-Date -Format HH:mm:ss) depose $id" | Add-Content $Sortie
    $f = "$PSScriptRoot\..\..\file-pc\fini\$id.resultat.json"
    while (-not (Test-Path $f) -and (Get-Date) -lt $fin.AddMinutes(40)) { Start-Sleep 30 }
    if (-not (Test-Path $f)) { "pas de resultat" | Add-Content $Sortie; exit 1 }
    $res = Get-Content $f -Raw | ConvertFrom-Json
    "$(Get-Date -Format HH:mm:ss) resultat $($res.statut) code $($res.code)" | Add-Content $Sortie
    if ($res.code -ne 3) { "FINI $id" | Add-Content $Sortie; exit 0 }
  }
  Start-Sleep 60
}
"pas de creneau en 4 h" | Add-Content $Sortie
