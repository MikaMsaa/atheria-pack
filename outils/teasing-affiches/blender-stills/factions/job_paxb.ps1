# 23/12 PAF v3b : nouveau skin de Pax (donneur C40_fac_paf3b), meme chaine que job_pax4k.ps1 -> essais\final4k_paxb
Set-Location 'C:\Users\El-Afdal\Desktop\Atheria Zombie Edition\outils\teasing-affiches\blender-stills\factions'
$env:FAC_DON_MAP='paf3=paf3b'
& .\job_pax.ps1 -suf '4kb'
foreach($g in 'paf_pax4kb','paf_pax_v4kb'){ python ..\outils\etalonner_dossier.py C37 "essais\$g" "essais\${g}_etal"; Get-ChildItem "essais\${g}_etal\*.png" | % { python ..\outils\retouche.py $_.FullName essais\final4k_paxb coupeurs } }
Get-ChildItem essais\final4k_paxb | % { $_.Name }
