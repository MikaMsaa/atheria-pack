Set-Location 'C:\Users\El-Afdal\Desktop\Atheria Zombie Edition\outils\teasing-affiches\blender-stills\factions'
$C='C:/Users/El-Afdal/Desktop/Atheria Zombie Edition/trailer/style/brouillon/cache/C40_fac_'
function Invoke-Groupe($n,$plan,$don,$cach,$deg,$arm){ $env:FAC_DONNEUR=$don; $env:FAC_CACHER=$cach; $env:FAC_DEGAGER=$deg; $env:FAC_ARMES=$arm; $env:ST_PRE="$PWD\portrait.py"; python ..\outils\rendre_stills.py $plan "${n}5.json" "essais\${n}5"; Select-String -Path "essais\${n}5\_$plan.log" -Pattern '^FAC|Error|Traceback' | % { $_.Line } }
$env:ST_SEULS='paf_A_16x9,paf_B_16x9,coup_A_16x9,coup_B_16x9,dock_A_16x9,dock_B_16x9,marche_A_16x9,marche_B_16x9'
Invoke-Groupe 'paf' 'C37' "${C}paf.blend" 'pickup,S_,A_' '-4.5,7.5,-48,-4' '{"coupeur0":"m4a1"}'
Invoke-Groupe 'coup' 'C40' '' '' '' '{}'
