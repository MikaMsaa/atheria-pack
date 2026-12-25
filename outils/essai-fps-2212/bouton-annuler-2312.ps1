# 23/12 : essai du correctif atheria_accueil 1.0.15 (bouton « Annuler » de l'ecran de connexion anime comme les autres),
# lance par la file PC sur la COPIE Atheria-fps-2312-apres (gelee). 1 seul lancement, direct sur l'ecran de connexion
# vers 127.0.0.1:1 (aucun serveur). Rien n'est supprime : le 1.0.14 est range puis REMIS a la fin, le 1.0.15 pose est range.
$ErrorActionPreference = 'Stop'
$Rac = 'C:\Users\El-Afdal\Desktop\Atheria Zombie Edition'; $Dir = "$Rac\outils\essai-fps-2212"; $Pv = "$Dir\preuves\bouton-annuler-2312"
$Mc = "$Rac\instances\Atheria-fps-2312-apres\minecraft"; $Neuf = "$Pv\atheria_accueil-1.0.15.jar"
$Ret = "$Dir\passes\retires\bouton-annuler-$(Get-Date -Format 'yyyyMMdd-HHmmss')"; New-Item -ItemType Directory -Force $Ret | Out-Null
$Jrn = "$Pv\journal-essai.txt"
function J($t) { $l = "$(Get-Date -Format HH:mm:ss) $t"; Add-Content -Path $Jrn -Value $l -Encoding UTF8; $l }
$code = 1; $ancienRange = $false; $neufPose = $false
try {
  if (-not (Test-Path $Neuf)) { throw 'jar 1.0.15 absent des preuves' }
  if (-not (Test-Path "$Mc\mods\atheria_accueil-1.0.14.jar")) { throw 'atheria_accueil-1.0.14.jar absent de la copie' }
  if (-not (Test-Path "$Mc\atheria-maj.desactive")) { throw 'la copie n est pas gelee (atheria-maj.desactive absent)' }
  $u8 = New-Object Text.UTF8Encoding $false; $o = [IO.File]::ReadAllText("$Mc\options.txt")
  foreach ($kv in 'fullscreen:false', 'pauseOnLostFocus:false', 'soundCategory_master:0.0') { $k = $kv.Split(':')[0]; $o = [regex]::Replace($o, "(?m)^${k}:[^\r\n]*", $kv) }
  [IO.File]::WriteAllText("$Mc\options.txt", $o, $u8)
  Move-Item "$Mc\mods\atheria_accueil-1.0.14.jar" "$Ret\atheria_accueil-1.0.14.jar"; $ancienRange = $true
  Copy-Item $Neuf "$Mc\mods\atheria_accueil-1.0.15.jar"; $neufPose = $true
  J "1.0.14 range dans $Ret ; 1.0.15 pose ; mods accueil : $((Get-ChildItem "$Mc\mods" -Filter 'atheria_accueil*' | ForEach-Object Name) -join ', ')" | Out-Null
  & "$Dir\lancer-annuler-2312.ps1" -Instance 'Atheria-fps-2312-apres' -Nom 'bouton-annuler' -Lancements 'serveur:127.0.0.1:1' -MaxMin 12
  $code = $LASTEXITCODE; J "lanceur code $code" | Out-Null
} catch { $code = 1; J "ERREUR $_" | Out-Null } finally {
  if ($neufPose -and (Test-Path "$Mc\mods\atheria_accueil-1.0.15.jar")) { Move-Item "$Mc\mods\atheria_accueil-1.0.15.jar" "$Ret\atheria_accueil-1.0.15-pose.jar" -Force }
  if ($ancienRange -and -not (Test-Path "$Mc\mods\atheria_accueil-1.0.14.jar")) { Move-Item "$Ret\atheria_accueil-1.0.14.jar" "$Mc\mods\atheria_accueil-1.0.14.jar" }
  J "remise : mods accueil = $((Get-ChildItem "$Mc\mods" -Filter 'atheria_accueil*' | ForEach-Object Name) -join ', ')" | Out-Null
}
exit $code
