#!/bin/bash
# rendreNuit.sh <serie> : Longoni de nuit et rallye, un seul chargement de C37
S=$1; O=essais/$S; mkdir -p $O; export FAC_CACHER='pickup,S_,A_' FAC_DEGAGER="${DEG--5,7,-10,24}" FAC_RETIRER='' ST_REFAIRE=1 ST_PRE="$(cygpath -m "$PWD")/nuit3.py" G2_EX=1 G2_GROUPE=rallye3_h
python ../outils/rendre_stills.py C37 $S.json $O | cut -c1-300; grep -aE '^G2|^NU|^GROUPE|Error|Traceback|line ' $O/_C37.log | cut -c1-900
