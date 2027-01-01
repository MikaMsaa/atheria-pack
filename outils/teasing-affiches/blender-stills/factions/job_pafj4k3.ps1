# 27/12 PAF v4 : Pax + 16 joueurs, meme chaine que job_paxb.ps1 -> essais\final4k_pafj3
(Get-Process -Id $PID).PriorityClass='BelowNormal'; if(Get-Process javaw -ErrorAction SilentlyContinue){'JEU LANCE';exit 3}
Set-Location 'C:\Users\El-Afdal\Desktop\Atheria Zombie Edition\outils\teasing-affiches\blender-stills\factions'
$env:FAC_DON_MAP='paf3=paf3b'
& 'C:\Program Files\Blender Foundation\Blender 5.2\blender.exe' -b --factory-startup --python test_corps_paf4.py | Select-String '^TEST|Error|Traceback' | % { $_.Line }
& .\job_pafj.ps1 -suf '4k3'
foreach($g in 'paf_j4k3','paf_j_v4k3'){ python ..\outils\etalonner_dossier.py C37 "essais\$g" "essais\${g}_etal"; Get-ChildItem "essais\${g}_etal\*.png" | % { python ..\outils\retouche.py $_.FullName essais\final4k_pafj3 coupeurs } }
Get-ChildItem essais\final4k_pafj3 | % { $_.Name }
