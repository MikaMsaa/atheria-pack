#!/bin/bash
# rendre.sh <trex|gele> <json> <sortie> : rendu + etalonnage du plan + planche
cd "/c/Users/El-Afdal/Desktop/Atheria Zombie Edition/outils/teasing-affiches/blender-stills/sujets"
export SU_SUJET=$1 ST_REFAIRE=1 ST_PRE="$(cygpath -m "$PWD")/sujet.py"; P=C04; [ $1 = gele ] && P=C23; [ $1 = trex ] && export SU_RETIRER=${SU_RETIRER-sauropode}
python ../outils/rendre_stills.py $P $2 $3 | cut -c1-900; grep -aE "^SU |Error|Traceback" $3/_$P.log | cut -c1-600
python ../outils/etalonner_dossier.py $P $3 $3/et | tail -1 | cut -c1-200
for f in $3/et/*.png; do python ../outils/retouche.py $f $3/rt ${PROF:-toits} | tail -1 | cut -c1-90; done
