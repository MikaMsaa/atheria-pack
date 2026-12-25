Set-Location 'C:\Users\El-Afdal\Desktop\Atheria Zombie Edition\outils\teasing-affiches\blender-stills\factions'
# 21/12 PAF v3 4K : rendus, etalonnage, retouche -> essais\final4k_pax
& .\job_pax.ps1 -suf '4k'
Set-Location 'C:\Users\El-Afdal\Desktop\Atheria Zombie Edition\outils\teasing-affiches\blender-stills\factions'
foreach($g in 'paf_pax4k','paf_pax_v4k'){ python ..\outils\etalonner_dossier.py C37 "essais\$g" "essais\${g}_etal"; Get-ChildItem "essais\${g}_etal\*.png" | % { python ..\outils\retouche.py $_.FullName essais\final4k_pax coupeurs } }
Get-ChildItem essais\final4k_pax | % { $_.Name }
