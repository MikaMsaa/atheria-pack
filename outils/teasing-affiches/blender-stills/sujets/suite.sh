#!/bin/bash
# suite.sh <serie_dossier> <px> <ech> : envoie une serie au Blender deja charge, attend, planche
O=essais/$1; k=$O/av_$(date +%H%M%S); mkdir -p $k; mv $O/nuit*.png $O/rallye*.png $O/super*.png $O/fin $O/et $k/ 2>/dev/null; n=$(grep -ac "NU ATTEND" $O/_C37.log); a=$(wc -l <$O/_C37.log); python genNuit.py $O/s.tmp $2 $3 $4 && mv $O/s.tmp $O/suite.json
for i in $(seq 280); do [ $(grep -ac "NU ATTEND" $O/_C37.log) -gt $n ] && break; sleep 2; grep -aq "Blender quit" $O/_C37.log && break; done
tail -n +$a $O/_C37.log | grep -aE "^NU|^G2 (decor|devant|sol)|^GROUPE|^FAC|Error|Traceback|line |PLEIN" | grep -v "NU auto" | cut -c1-420; python pl.py $O/g.jpg "$O/nuit*.png" "$O/rallye*.png" "$O/super*.png"
python ../outils/etalonner_dossier.py C37 $O $O/et >$O/et.log; python finir.py $O eniy; python pl.py $O/gf.jpg "$O/fin/nuit*.png" "$O/fin/rallye*.png" "$O/fin/super*.png"
