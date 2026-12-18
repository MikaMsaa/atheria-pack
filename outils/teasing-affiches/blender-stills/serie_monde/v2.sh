#!/bin/bash
# usage: v2.sh SCENE SUFFIXE   (M_* env already exported)
cd "/c/Users/El-Afdal/Desktop/Atheria Zombie Edition/outils/teasing-affiches/blender-stills"
S=$1; X=$2; O=serie_monde/v2_$S$X
export ST_PRE="C:/Users/El-Afdal/Desktop/Atheria Zombie Edition/outils/teasing-affiches/blender-stills/serie_monde/monde_scene.py"
ST_ENV="RJ_MODE=soir;RJ_SOIR=5:0" ST_SEULS=none ST_REFAIRE=1 python outils/rendre_stills.py $S serie_monde/v2_$S.json ${O}_p1 > /dev/null 2>&1
SOIR=$(grep -a "MONDE RJ_SOIR" ${O}_p1/_$S.log | head -1 | sed 's/.*RJ_SOIR=//')
echo "$S soir $SOIR"
ST_ENV="RJ_MODE=soir;RJ_SOIR=$SOIR;ECL_AUBE=${AUBE:-1.6};RJ_BROUILLARD_AUSSI=0.03" ST_REFAIRE=1 python outils/rendre_stills.py $S serie_monde/v2_$S.json $O > /dev/null 2>&1
grep -a "MONDE \(point\|camera (\|camera dep\)\|rror" $O/_$S.log | head -4
FF="/c/Users/El-Afdal/Desktop/Atheria Zombie Edition/outils/ffmpeg/bin/ffmpeg.exe"
"$FF" -y -loglevel error -i $O/v2_${S}_239.png -i $O/v2_${S}_16x9.png -i $O/v2_${S}_9x16.png -filter_complex "[1]scale=-2:536[a];[2]scale=-2:536[b];[0][a][b]hstack=3,scale=1600:-2" serie_monde/planche_v2_$S$X.jpg
