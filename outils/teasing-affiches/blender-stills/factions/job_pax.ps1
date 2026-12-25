param([string]$suf='ap1',[string[]]$q)
$q=@($q -split ',' | ? { $_ })
Set-Location 'C:\Users\El-Afdal\Desktop\Atheria Zombie Edition\outils\teasing-affiches\blender-stills\factions'
function Invoke-G2($n,$deg,$ret,$ex){ if(!$q -or $q -contains $n){ $env:G2_EX=$ex; $env:G2_GROUPE=$n; $env:FAC_CACHER='pickup,S_,A_'; $env:FAC_DEGAGER=$deg; $env:FAC_RETIRER=$ret; $env:ST_REFAIRE='1'; $env:ST_PRE="$PWD\portrait2.py"; python ..\outils\rendre_stills.py C37 "${n}$suf.json" "essais\${n}$suf"; Select-String -Path "essais\${n}$suf\_C37.log" -Pattern '^G2|^FAC|^GROUPE|Error|Traceback' | % { $_.Line } } }
if($suf -ne 'ap2'){Invoke-G2 'paf_pax' '-4.5,7.5,-48,-4' '' '1'}
Invoke-G2 'paf_pax_v' '-4.5,7.5,-48,-4' '' '1'
