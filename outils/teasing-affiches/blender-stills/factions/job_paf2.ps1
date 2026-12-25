Set-Location 'C:\Users\El-Afdal\Desktop\Atheria Zombie Edition\outils\teasing-affiches\blender-stills\factions'
$C='C:/Users/El-Afdal/Desktop/Atheria Zombie Edition/trailer/style/brouillon/cache/C40_fac_'
function Invoke-Groupe($n,$plan,$don,$cach,$deg,$arm){ $env:FAC_DONNEUR=$don; $env:FAC_CACHER=$cach; $env:FAC_DEGAGER=$deg; $env:FAC_ARMES=$arm; $env:ST_PRE="$PWD\portrait.py"; python ..\outils\rendre_stills.py $plan "$n.json" "essais\$n"; Select-String -Path "essais\$n\_$plan.log" -Pattern '^FAC|Error|Traceback' | % { $_.Line } }
Invoke-Groupe 'paf' 'C37' "${C}paf.blend" 'pickup,S_,A_' '-3.5,7.5,-46,-4' '{"coupeur0":"m4a1"}'
