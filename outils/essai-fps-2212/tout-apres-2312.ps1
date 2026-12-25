# 23/12 soir, demande de Mika (le jeu se relancait pour chaque essai) : UN SEUL lancement sur la copie Atheria-fps-2312-apres (1.1.45 figee).
# Dans la meme partie : robot arrivee (intro), hameau (Rayek filme), quetes, puis cycle FPS A/B/C sans film, le meme cycle filme,
# puis le losange de loin et de pres en survie (HUD). Fenetre 2560x1440 (pilote-2560.ps1), reglages graphiques de Mika comme le passage A2.
# Rien n'est supprime : ce qui est pose est range dans passes\retires\ a la fin.
param([int]$MaxMin = 80)
$ErrorActionPreference = 'Stop'
$Rac = 'C:\Users\El-Afdal\Desktop\Atheria Zombie Edition'; $Dir = "$Rac\outils\essai-fps-2212"; $Inst = 'Atheria-fps-2312-apres'; $Mc = "$Rac\instances\$Inst\minecraft"
$Ret = "$Dir\passes\retires\tout-apres-$(Get-Date -Format 'yyyyMMdd-HHmmss')"; New-Item -ItemType Directory -Force $Ret | Out-Null
$Jrn = "$Dir\passes\tout-apres-2312.txt"
function J($t) { $l = "$(Get-Date -Format HH:mm:ss) $t"; Add-Content -Path $Jrn -Value $l -Encoding UTF8; $l }
$poses = @(); $code = 1; $u8 = New-Object Text.UTF8Encoding $false
try {
  if (-not (Test-Path "$Mc\saves\beta-test\level.dat")) { throw 'monde beta-test absent de la copie' }
  $Mr = "$env:APPDATA\ModrinthApp\profiles\Atheria-Zombie-Edition (1)"
  $o = [IO.File]::ReadAllText("$Mr\options.txt"); foreach ($kv in 'fullscreen:false', 'pauseOnLostFocus:false', 'soundCategory_master:0.0') { $k = $kv.Split(':')[0]; $o = [regex]::Replace($o, "(?m)^${k}:[^\r\n]*", $kv) }
  [IO.File]::WriteAllText("$Mc\options.txt", $o, $u8)
  Copy-Item "$Mr\config\iris.properties" "$Mc\config\iris.properties" -Force; Copy-Item "$Mr\shaderpacks\ComplementaryUnbound_r5.9.3.zip.txt" "$Mc\shaderpacks\" -Force
  $rg = [IO.File]::ReadAllText("$Mr\config\atheria_reglages.json") -replace '"auto":\s*true', '"auto": false'; [IO.File]::WriteAllText("$Mc\config\atheria_reglages.json", $rg, $u8)
  New-Item -ItemType Directory -Force "$Mc\kubejs\client_scripts" | Out-Null; Copy-Item "$Dir\scripts-2312\zz_son_coupe.js" "$Mc\kubejs\client_scripts\zz_son_coupe.js" -Force
  if (-not (Test-Path "$Mc\atheria-maj.desactive")) { Set-Content "$Mc\atheria-maj.desactive" 'essai FPS 23/12 : copie figee en 1.1.45' -Encoding ASCII }
  J "reglages de Mika remis (options, shader actif, atheria_reglages auto=false, son coupe), copie figee (atheria-maj.desactive)" | Out-Null
  Copy-Item "$Dir\scripts-2312\client-zz_test_fps_pc.js" "$Mc\kubejs\client_scripts\zz_test_fps_pc.js" -Force; $poses += "$Mc\kubejs\client_scripts\zz_test_fps_pc.js"
  Copy-Item "$Dir\scripts-2312\zz_beta_zfps.js" "$Mc\kubejs\client_scripts\zz_beta_zfps.js" -Force; $poses += "$Mc\kubejs\client_scripts\zz_beta_zfps.js"
  if (Test-Path "$Mc\kubejs\server_scripts\zz_test_fps_pc.js") { Move-Item "$Mc\kubejs\server_scripts\zz_test_fps_pc.js" "$Ret\server-zz_test_fps_pc.js"; J 'ancien script serveur FPS range (le cycle est joue par le robot)' | Out-Null }
  J "pose : $($poses -join ' ; ') ; mods : $((Get-ChildItem "$Mc\mods" | Where-Object Name -match 'atheria_correctifs|atheria_hud|particlerain' | ForEach-Object Name) -join ', ')" | Out-Null
  & "$Rac\outils\test-beta\pilote-2560.ps1" -Mode partie -MaxMin $MaxMin -Instance $Inst -Phases 'arrivee,hameau,quetes' -MainDir "$Dir\main-1.1.45" -JvmArgs 'XX:+UnlockExperimentalVMOptions -XX:G1NewSizePercent=5 -XX:G1MaxNewSizePercent=20 -XX:MinHeapFreeRatio=10 -XX:MaxHeapFreeRatio=20 -XX:+UseStringDeduplication -Datheria.intro.solo=true'
  $code = $LASTEXITCODE; J "pilote code $code" | Out-Null
} catch { $code = 1; J "ERREUR $_" | Out-Null } finally {
  foreach ($p in $poses) { if (Test-Path $p) { Move-Item $p "$Ret\$(Split-Path $p -Leaf)" -Force; J "range : $p" | Out-Null } }
}
exit $code
