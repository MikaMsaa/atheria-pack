# Fabrique jeu-sons-2512.ps1 a partir de jeu-arrivee-2512.ps1 (fil de l'arrivee), sans toucher a l'original.
import io, os
ICI = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ICI, '..', '..', '..', 'test-beta', 'essais-2312', 'jeu-arrivee-2512.ps1')
t = io.open(SRC, encoding='utf-8-sig').read()
def rempl(a, b, n=1):
    global t
    assert t.count(a) == n, (a, t.count(a))
    t = t.replace(a, b)
rempl("# Passage « arrivee-2512 »", "# Passage « sons-2512 » du 25/12 (fil des sons) : copie de jeu-arrivee-2512.ps1. Differences : 3 fichiers client d'essai\n# (atheria_sons.js, sounds.json, sonde zz_sonde_sons_2512.js) poses par -FichierTest, script serveur zz_essai_sons_2512_serveur.js\n# ajoute aux scripts du monde solo, kubejs\\essai_sons_2512.json + essai_sons_cmd.json poses dans le jeu, pilote Python\n# pilote_sons.py lance a cote, relais des ordres sur un fichier a part (ordres-direct-sons.json), pas l'ancienne sonde zz_son_2412.js.\n# Passage « arrivee-2512 »")
rempl("[string]$Scripts = 'arrivee-2512-serveur')", "[string]$Scripts = 'arrivee-2512-serveur', [string]$Connexion = 'siege_vagues', [int]$Ticks = 200, [string]$Phase = 'auto', [switch]$Nether)")
rempl("$cfgSauve = \"$R\\instance.cfg\"", "$cfgSauve = \"$R\\instance.cfg\"; $E = \"$Rac\\outils\\sons\\test-sons\\essai-2512\"; $pyP = $null")
rempl("L \"debut (arrivee-2512, scripts $Scripts)", "L \"debut (sons-2512 phase $Phase, connexion $Connexion a $Ticks ticks, nether $Nether, scripts $Scripts)")
rempl("  $cli = @('zz_son_2412.js|kubejs\\client_scripts\\zz_son_2412.js')\n  foreach ($p in $cli) { $s = ($p -split '\\|')[0]; if (-not (Test-Path \"$C\\$s\")) { throw \"fichier client d essai absent : $s\" } }",
      "  $cli = @(\"$E\\atheria_sons.js|kubejs\\client_scripts\\atheria_sons.js\", \"$E\\zz_sonde_sons_2512.js|kubejs\\client_scripts\\zz_sonde_sons_2512.js\", \"$E\\sounds.json|kubejs\\assets\\atheria\\sounds.json\")\n"
      "  $md5 = @{ 'atheria_sons.js' = '6ae5baae2d24725313bda580c0f7a89f'; 'zz_sonde_sons_2512.js' = '280dc1ea5ed331ee86ca45560c74c7b3'; 'sounds.json' = '49b83305aa2237cfe04378f5a8a20f9a'; 'zz_essai_sons_2512_serveur.js' = '49e8467e371bcc796fd625f744806248' }\n"
      "  foreach ($n in $md5.Keys) { $hm = (Get-FileHash \"$E\\$n\" -Algorithm MD5).Hash.ToLower(); if ($hm -ne $md5[$n]) { throw \"fichier d essai $n : md5 $hm au lieu de $($md5[$n])\" } }\n"
      "  foreach ($n in 'siege_debut', 'siege_repit', 'siege_action', 'siege_victoire', 'siege_defaite') { if (-not (Test-Path \"$Mc\\kubejs\\assets\\atheria\\sounds\\musique\\siege\\$n.ogg\")) { throw \"musique du siege absente de l instance : $n.ogg\" } }\n"
      "  if ($Nether -and -not (Test-Path \"$E\\atheria_dimensions.js\")) { throw 'copie d essai de atheria_dimensions.js absente' }")
rempl("  L \"scripts de $Scripts poses par-dessus : $nNuit ;", "  Copy-Item \"$E\\zz_essai_sons_2512_serveur.js\" \"$Mc\\kubejs\\server_scripts\\zz_essai_sons_2512_serveur.js\"\n"
      "  if ($Nether) { Copy-Item \"$E\\atheria_dimensions.js\" \"$Mc\\kubejs\\server_scripts\\atheria_dimensions.js\" -Force; L 'copie d essai de atheria_dimensions.js posee (le Nether est accepte pour cet essai)' }\n"
      "  foreach ($n in 'essai_sons_2512.json', 'essai_sons_cmd.json') { if (Test-Path \"$Mc\\kubejs\\$n\") { throw \"$n existe deja dans le jeu\" } }\n"
      "  [IO.File]::WriteAllText(\"$Mc\\kubejs\\essai_sons_2512.json\", \"{`\"connexion`\":`\"$Connexion`\",`\"ticks`\":$Ticks}\", $u8); $poses += \"$Mc\\kubejs\\essai_sons_2512.json\"\n"
      "  [IO.File]::WriteAllText(\"$Mc\\kubejs\\essai_sons_cmd.json\", '{\"id\":0}', $u8); $poses += \"$Mc\\kubejs\\essai_sons_cmd.json\"\n"
      "  L \"script serveur d essai et fichiers essai_sons poses (connexion $Connexion, $Ticks ticks)\"\n"
      "  L \"scripts de $Scripts poses par-dessus : $nNuit ;")
rempl("-ArgumentList \"$D\\ordres-direct.json\",", "-ArgumentList \"$E\\ordres-direct-sons.json\",")
rempl("  foreach ($p in $cli) { $ft += \"$C\\$p\" }; L \"sonde de son posee le temps de l essai\"",
      "  foreach ($p in $cli) { $ft += $p }; L \"3 fichiers client d essai du son poses le temps de l essai\"\n"
      "  $sortiePy = \"$E\\pilote-sons-$Phase-$(Get-Date -Format HHmmss).txt\"\n"
      "  $pyP = Start-Process python -ArgumentList '-u', \"`\"$E\\pilote_sons.py`\"\", $Phase -WindowStyle Hidden -PassThru -RedirectStandardOutput $sortiePy -RedirectStandardError \"$sortiePy.err\"; L \"pilote du son lance (PID $($pyP.Id), sortie $(Split-Path $sortiePy -Leaf))\"")
rempl("*> \"$D\\pilote-sortie-$([IO.Path]::GetFileNameWithoutExtension($Ordres)).txt\"", "*> \"$E\\pilote-sortie-$([IO.Path]::GetFileNameWithoutExtension($Ordres)).txt\"")
rempl("} catch { L \"ERREUR $_\" } finally {\n", "} catch { L \"ERREUR $_\" } finally {\n  if ($pyP -and -not $pyP.HasExited) { Stop-Process -Id $pyP.Id -Force -ErrorAction SilentlyContinue; L 'pilote du son arrete (il tournait encore)' }\n")
io.open(os.path.join(ICI, 'jeu-sons-2512.ps1'), 'w', encoding='utf-8-sig', newline='\r\n').write(t)
print('ecrit', len(t))
