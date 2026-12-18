# Garde le verrou de la file et le serveur d'essai (copie locale srv-copie-0612) pendant les essais du 13/12.
# Fin normale : creer tests-pc-1213\outils\FIN-GARDIEN. Garde-fou : MaxH heures. Dans tous les cas le serveur est arrete par RCON et le verrou rendu.
param([double]$MaxH = 5)
. 'C:\Users\El-Afdal\Desktop\Atheria Zombie Edition\outils\file-pc\commun.ps1'
$D = 'C:\Users\El-Afdal\Desktop\Atheria Zombie Edition\outils\test-beta'; $S = "$D\srv-copie-0612"; $F = "$PSScriptRoot\FIN-GARDIEN"; $J = "$PSScriptRoot\gardien.txt"
function L($t) { "$(Get-Date -Format 'dd/MM HH:mm:ss') $t" | Add-Content $J -Encoding UTF8 }
if (Test-Path $F) { Move-Item $F "$F-$(Get-Date -Format HHmmss)" }
$lim = (Get-Date).AddHours(2); $pris = $false
while ((Get-Date) -lt $lim) { if (@(FP-Jeux).Count -eq 0 -and (FP-PrendreVerrou "controle qualite multijoueur tests-1213 PID $PID $(Get-Date -Format 'dd/MM HH:mm')")) { $pris = $true; break }; L "attente : $(FP-Verrou)"; Start-Sleep 30 }
if (-not $pris) { L 'verrou jamais libre'; exit 2 }
L "verrou pris PID $PID"
$p = $null
try {
  if (Test-Path "$S\console.txt") { Move-Item "$S\console.txt" "$S\_ancien\console-$(Get-Date -Format yyyyMMdd-HHmmss).txt" }
  $p = Start-Process -FilePath java -ArgumentList '@user_jvm_args.txt', '@libraries/net/neoforged/neoforge/21.1.265/win_args.txt', 'nogui' -WorkingDirectory $S -WindowStyle Hidden -RedirectStandardOutput "$S\console.txt" -RedirectStandardError "$S\console-err.txt" -PassThru
  $p.Id | Set-Content "$S\pid.txt"; L "serveur PID $($p.Id)"
  $fin = (Get-Date).AddHours($MaxH)
  while ((Get-Date) -lt $fin -and -not (Test-Path $F)) { Start-Sleep 3; if ($p.HasExited) { L "serveur arrete (code $($p.ExitCode))"; break } }
} finally {
  if ($p -and -not $p.HasExited) { & python "$D\qc-0612\rcon.py" stop 2>&1 | Out-Null; if (-not $p.WaitForExit(120000)) { Stop-Process -Id $p.Id -Force; L 'serveur tue apres 120 s' } else { L 'serveur arrete proprement' } }
  L "verrou rendu : $(FP-RendreVerrou @($PID))"
}
