Set-Location 'C:\Users\El-Afdal\Desktop\Atheria Zombie Edition\outils\teasing-affiches\blender-stills\factions'
$s=(Get-Content '..\..\..\..\trailer\rendu_final\plans_final.json' -Raw -Encoding UTF8 | ConvertFrom-Json).plans | ? { $_.plan -eq 'C37' }
& 'C:\Program Files\Blender Foundation\Blender 5.2\blender.exe' -b "..\..\..\..\trailer\rendu_final\scenes\$($s.lumiere_validee.scene).blend" --python sonde_lant.py | Out-File -Encoding utf8 sonde_lant.txt
