#!/bin/bash
# rendreE.sh <serie> [groupes] : stand d'Eniy dans C37 -> essais/<serie>
S=$1; shift; O=essais/$S; mkdir -p $O; export FAC_CACHER='pickup,S_,A_' FAC_DEGAGER='-5,7,-10,24' FAC_RETIRER='' ST_REFAIRE=1 ST_PRE="$(cygpath -m "$PWD")/eniy.py" G2_EX=1
for g in ${@:-eniyA eniyA_v eniyB eniyB_v}; do G2_GROUPE=$g python ../outils/rendre_stills.py C37 ${S}_$g.json $O | cut -c1-200; cp $O/_C37.log $O/_$g.log; grep -aE '^G2 (decor|devant|objets)|^GROUPE|Error|Traceback' $O/_$g.log | cut -c1-260; done
python ../outils/etalonner_dossier.py C37 $O $O/et >$O/et.log; python finir.py $O eniy
