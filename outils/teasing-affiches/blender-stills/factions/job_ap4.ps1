Set-Location 'C:\Users\El-Afdal\Desktop\Atheria Zombie Edition\outils\teasing-affiches\blender-stills\factions'
$C='C:/Users/El-Afdal/Desktop/Atheria Zombie Edition/trailer/style/brouillon/cache/C40_fac_'
function Invoke-Groupe($n,$plan,$don,$cach,$deg,$arm){ $env:FAC_DONNEUR=$don; $env:FAC_CACHER=$cach; $env:FAC_DEGAGER=$deg; $env:FAC_ARMES=$arm; $env:ST_PRE="$PWD\portrait.py"; python ..\outils\rendre_stills.py $plan "${n}4.json" "essais\${n}4"; Select-String -Path "essais\${n}4\_$plan.log" -Pattern '^FAC|Error|Traceback' | % { $_.Line } }
Invoke-Groupe 'paf' 'C37' "${C}paf.blend" 'pickup,S_,A_' '-4.5,7.5,-48,-4' '{"coupeur0":"m4a1"}'
Invoke-Groupe 'dock' 'C37' "${C}dockers.blend" 'pickup,S_,A_' '18,60,-1,9' '{"coupeur0":null,"coupeur2":null,"coupeur3":null,"coupeur_chef":null}'
