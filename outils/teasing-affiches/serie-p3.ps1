# Envoie les prises une par une au client (kubejs/capt/cmd.json) et attend « [CAPT] fini n » dans le journal.
# serie.ps1 -Jeu <dossier .minecraft de l'instance> -Serie pc_cartes.json
param([string]$Jeu, [string]$Serie)
$prises = Get-Content $Serie -Raw -Encoding UTF8 | ConvertFrom-Json
$cmd = Join-Path $Jeu 'kubejs\capt\cmd.json'; $log = Join-Path $Jeu 'logs\latest.log'
$n = 0
foreach ($p in $prises) {
  $n++; $p | Add-Member -NotePropertyName n -NotePropertyValue $n -Force
  [IO.File]::WriteAllText($cmd, ($p | ConvertTo-Json -Compress), (New-Object Text.UTF8Encoding $false))
  $t0 = Get-Date; $ok = $false
  while (((Get-Date) - $t0).TotalSeconds -lt $(if($p.titre){90}else{1500})) {
    $txt = Get-Content $log -Raw -ErrorAction SilentlyContinue
    if ($txt -and $txt.Contains("[CAPT] fini $n ")) { $ok = $true; break }
    Start-Sleep -Seconds 4
  }
  "{0} {1} {2:n0} s" -f ($(if ($ok) {'ok'} else {'delai'})), $p.id, ((Get-Date) - $t0).TotalSeconds
}
