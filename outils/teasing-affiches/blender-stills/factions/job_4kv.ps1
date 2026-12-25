param([string]$suf='4k',[string[]]$q)
$q=@($q -split ',' | ? { $_ })
Set-Location 'C:\Users\El-Afdal\Desktop\Atheria Zombie Edition\outils\teasing-affiches\blender-stills\factions'
function Invoke-G2($n,$deg,$ret,$ex){ if(!$q -or $q -contains $n){ $env:G2_EX=$ex; $env:G2_GROUPE=$n; $env:FAC_CACHER='pickup,S_,A_'; $env:FAC_DEGAGER=$deg; $env:FAC_RETIRER=$ret; $env:ST_REFAIRE='1'; $env:ST_PRE="$PWD\portrait2.py"; python ..\outils\rendre_stills.py C37 "${n}$suf.json" "essais\${n}$suf"; Select-String -Path "essais\${n}$suf\_C37.log" -Pattern '^G2|^FAC|^GROUPE|Error|Traceback' | % { $_.Line } } }
Invoke-G2 'paf' '-4.5,7.5,-48,-4' '' '1'
Invoke-G2 'paf_v' '-4.5,7.5,-48,-4' '' '1'
Invoke-G2 'dock' '18,60,-4,9' 'lampe.002,poteau.002' '0.8'
$env:G2_POTEAUX='32,37,1,7'
Invoke-G2 'dock_v' '18,60,-4,9' 'lampe,lampe.001,lampe.002,lampe.003,lampe.004,lampe.005,lampe.006,lampe.007,lampe.008,lampe.009,lampe.010,lampe.011,lampe.012,lampe.013,lampe.014,lampe.015,lampe.016,lampe.017,poteau,poteau.001,poteau.002,poteau.003,poteau.004,poteau.005,poteau.006,poteau.007,poteau.008,poteau.009,poteau.010,poteau.011,poteau.012,poteau.013,poteau.014,poteau.015,poteau.016,poteau.017' '1'
$env:G2_POTEAUX=''
Invoke-G2 'marche' '-4,6,-10,22' '' '1'
Invoke-G2 'marche_v' '-4,6,-10,22' '' '1'
if(!$q -or $q -contains 'coup'){ $env:FAC_DONNEUR=''; $env:FAC_CACHER=''; $env:FAC_DEGAGER=''; $env:FAC_RETIRER=''; $env:FAC_ARMES='{}'; $env:ST_PRE="$PWD\portrait.py"; python ..\outils\rendre_stills.py C40 'coup4k.json' 'essais\coup4k'; Select-String -Path 'essais\coup4k\_C40.log' -Pattern '^FAC|Error|Traceback' | % { $_.Line } }

if($q -contains 'coup_v'){ $env:FAC_DONNEUR=''; $env:FAC_CACHER=''; $env:FAC_DEGAGER=''; $env:FAC_RETIRER=''; $env:FAC_ARMES='{}'; $env:ST_REFAIRE='1'; $env:ST_PRE="$PWD\portrait.py"; python ..\outils\rendre_stills.py C40 "coup_v$suf.json" "essais\coup_v$suf" }
