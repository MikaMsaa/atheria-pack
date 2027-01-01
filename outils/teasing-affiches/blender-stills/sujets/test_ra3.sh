#!/bin/bash
# corps PAF v4 sans decor, puis scene legere du rallye v3
tasklist //FI "IMAGENAME eq javaw.exe" | grep -qi javaw && { echo JEU LANCE; exit 3; }
B="/c/Program Files/Blender Foundation/Blender 5.2/blender.exe"
[ "$1" = corps ] && (cd ../factions; FAC_DON_MAP='paf3=paf3b' "$B" -b --factory-startup --python test_corps_paf4.py 2>&1 | grep -aE "^TEST|corps|Error|Traceback|^paf|TRAV" | cut -c1-600)
export BALAI; "$B" -b --factory-startup --python autos_test3.py -- "$(cygpath -m "$PWD")/essais/ra3/test.png" > essais/ra3/test.log 2>&1
grep -aE "^NU|Error|Traceback|line " essais/ra3/test.log | cut -c1-1600
