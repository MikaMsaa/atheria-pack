#!/bin/bash
# rendreAmis.sh <serie> : Eniy, Foundi Flat, Mika, Angellow, Kamel ; tous les cadrages de <serie>.json en un chargement
export OMBRES=.5; S=$1; O=essais/$S; mkdir -p $O; export FAC_CACHER='pickup,S_,A_' FAC_DEGAGER='-5,7,-10,24' FAC_RETIRER='' ST_REFAIRE=1 ST_PRE="$(cygpath -m "$PWD")/eniy_amis2.py" G2_EX=1 G2_GROUPE=eniyA2
python ../outils/rendre_stills.py C37 $S.json $O | cut -c1-300; grep -aE '^G2 (decor|devant|objets)|^GROUPE|Error|Traceback|line ' $O/_C37.log | cut -c1-260
