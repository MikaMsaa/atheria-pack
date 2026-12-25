# 23/12 soir : vrai passage C « apres » (mesure seule, un lancement) sur Atheria-fps-2312-apres (1.1.45 figee), dans les memes conditions que A2 :
# meme script serveur FPS (fps-2312.ps1 -Passage A), aucun script du robot, memes scripts kubejs que la copie A2. Tout fichier client ou dossier
# kubejs que la copie A2 n'a pas (ex. ceux d'un autre fil) est range le temps du passage puis remis a sa place. Rien n'est supprime.
$ErrorActionPreference = 'Stop'
$Rac = 'C:\Users\El-Afdal\Desktop\Atheria Zombie Edition'; $Dir = "$Rac\outils\essai-fps-2212"
$A = "$Rac\instances\Atheria-fps-2312\minecraft"; $Mc = "$Rac\instances\Atheria-fps-2312-apres\minecraft"
$Ret = "$Dir\passes\retires\c-apres-$(Get-Date -Format 'yyyyMMdd-HHmmss')"; New-Item -ItemType Directory -Force $Ret | Out-Null
$Jrn = "$Dir\passes\c-apres-2312.txt"
function J($t) { $l = "$(Get-Date -Format HH:mm:ss) $t"; Add-Content -Path $Jrn -Value $l -Encoding UTF8; $l }
$mis = @(); $code = 1
try {
  $okA = @(Get-ChildItem "$A\kubejs\client_scripts" -File | ForEach-Object Name) + 'zz_son_coupe.js'
  foreach ($f in @(Get-ChildItem "$Mc\kubejs\client_scripts" -File | Where-Object { $okA -notcontains $_.Name })) { Move-Item $f.FullName "$Ret\client-$($f.Name)"; $mis += , @($f.FullName, "$Ret\client-$($f.Name)"); J "range le temps du passage : $($f.FullName)" | Out-Null }
  $dirsA = @(Get-ChildItem "$A\kubejs" -Directory | ForEach-Object Name)
  foreach ($d in @(Get-ChildItem "$Mc\kubejs" -Directory | Where-Object { $dirsA -notcontains $_.Name })) { Move-Item $d.FullName "$Ret\kubejs-$($d.Name)"; $mis += , @($d.FullName, "$Ret\kubejs-$($d.Name)"); J "range le temps du passage : $($d.FullName)" | Out-Null }
  if (Test-Path "$Mc\kubejs\server_scripts") { foreach ($f in @(Get-ChildItem "$Mc\kubejs\server_scripts" -File)) { Move-Item $f.FullName "$Ret\server-$($f.Name)"; $mis += , @($f.FullName, "$Ret\server-$($f.Name)"); J "range : $($f.FullName)" | Out-Null } }
  $creeSS = -not (Test-Path "$Mc\kubejs\server_scripts")
  J "client_scripts : $((Get-ChildItem "$Mc\kubejs\client_scripts" -File).Count) (A2 : $((Get-ChildItem "$A\kubejs\client_scripts" -File).Count)) ; dossiers kubejs : $((Get-ChildItem "$Mc\kubejs" -Directory | ForEach-Object Name) -join ',')" | Out-Null
  & "$Dir\fps-2312.ps1" -Passage A -Instance Atheria-fps-2312-apres -Etiquette apres-C
  $code = $LASTEXITCODE; J "fps-2312 code $code" | Out-Null
  if ($creeSS -and (Test-Path "$Mc\kubejs\server_scripts") -and -not @(Get-ChildItem "$Mc\kubejs\server_scripts" -Force).Count) { Move-Item "$Mc\kubejs\server_scripts" "$Ret\server_scripts-vide-cree-par-le-passage"; J 'dossier server_scripts vide (cree par le passage) range' | Out-Null }
} catch { $code = 1; J "ERREUR $_" | Out-Null } finally {
  foreach ($m in $mis) { if (-not (Test-Path $m[0]) -and (Test-Path $m[1])) { Move-Item $m[1] $m[0]; J "remis : $($m[0])" | Out-Null } }
}
exit $code
