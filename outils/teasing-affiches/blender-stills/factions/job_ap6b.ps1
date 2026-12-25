Set-Location 'C:\Users\El-Afdal\Desktop\Atheria Zombie Edition\outils\teasing-affiches\blender-stills\factions'
$C='C:/Users/El-Afdal/Desktop/Atheria Zombie Edition/trailer/style/brouillon/cache/C40_fac_'
function Invoke-Groupe($n,$plan,$don,$cach,$deg,$arm){ $env:FAC_DONNEUR=$don; $env:FAC_CACHER=$cach; $env:FAC_DEGAGER=$deg; $env:FAC_ARMES=$arm; $env:ST_PRE="$PWD\portrait.py"; python ..\outils\rendre_stills.py $plan "${n}6.json" "essais\${n}6"; Select-String -Path "essais\${n}6\_$plan.log" -Pattern '^FAC|Error|Traceback' | % { $_.Line } }
$env:FAC_RETIRER='lampe.002,poteau.002'
Invoke-Groupe 'dock' 'C37' "${C}dockers.blend" 'pickup,S_,A_' '18,60,-1,9' '{"coupeur0":null,"coupeur2":null,"coupeur3":null,"coupeur_chef":null}'
$env:FAC_RETIRER=''
Invoke-Groupe 'marche' 'C37' "${C}marche.blend" 'pickup,S_,A_' '-2.8,4.6,-10,22' '{"coupeur0":null,"coupeur2":null,"coupeur3":null,"coupeur_chef":null}'
