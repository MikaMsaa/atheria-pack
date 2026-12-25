#!/bin/bash
# rendre2.sh <trex|gele> <json> <sortie> : rendu, etalonnage du plan, finition adoucie dans sortie/fin + grille
export SU_SUJET=$1 ST_REFAIRE=1 ST_PRE="$(cygpath -m "$PWD")/sujet.py"; P=C04; [ $1 = gele ] && P=C23; [ $1 = trex ] && export SU_RETIRER=${SU_RETIRER-sauropode}
python ../outils/rendre_stills.py $P $2 $3 | cut -c1-300; grep -aE "^SU |Error|Traceback" $3/_$P.log | cut -c1-600
python ../outils/etalonner_dossier.py $P $3 $3/et >$3/et.log; python finir.py $3 $1; python grille.py $3/g.jpg 900 2 $3/fin/*.png
