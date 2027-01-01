#!/bin/bash
# rendre4k.sh <hauteur> <ech> : les 4 jeux retenus (scripts et reglages d'origine), sans gros plans -> essais/k4*
bash lancer.sh pvp.py  essais/k4y.log h.json   $1 $2 essais/k4y Yad 0 || exit 1
bash lancer.sh pvp4.py essais/k4w.log h5.json  $1 $2 essais/k4w Wah 0 || exit 1
bash lancer.sh pvp4.py essais/k4wv.log h5v.json $1 $2 essais/k4wv Wah 0 || exit 1
bash lancer.sh pvp3.py essais/k4k.log h4.json  $1 $2 essais/k4k Kav 0 || exit 1
grep -hE "Traceback|Error|MAIN|GRENADE|CADRE|FINI" essais/k4y.log essais/k4w.log essais/k4wv.log essais/k4k.log | cut -c1-230
