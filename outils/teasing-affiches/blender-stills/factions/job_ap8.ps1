Set-Location 'C:\Users\El-Afdal\Desktop\Atheria Zombie Edition\outils\teasing-affiches\blender-stills\factions'
function Invoke-G2($n,$deg,$ret){ $env:G2_GROUPE=$n; $env:FAC_CACHER='pickup,S_,A_'; $env:FAC_DEGAGER=$deg; $env:FAC_RETIRER=$ret; $env:ST_PRE="$PWD\portrait2.py"; python ..\outils\rendre_stills.py C37 "${n}8.json" "essais\${n}8"; Select-String -Path "essais\${n}8\_C37.log" -Pattern '^G2|^FAC|^GROUPE|Error|Traceback' | % { $_.Line } }
$q=if($args.Count){$args}else{'paf','dock','marche'}
if($q -contains 'paf'){Invoke-G2 'paf' '-4.5,7.5,-48,-4' ''}
if($q -contains 'dock'){$env:G2_EX='0.8'; Invoke-G2 'dock' '18,60,-4,9' 'lampe.002,poteau.002'}
if($q -contains 'marche'){$env:G2_EX='1'; Invoke-G2 'marche' '-4,6,-10,22' ''}
