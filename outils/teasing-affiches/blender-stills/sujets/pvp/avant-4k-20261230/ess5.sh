#!/bin/bash
# ess4.sh <nom> <noms> [h] [ech] [json] : essai rapide etape 3
python mise5.py; bash lancer.sh pvp4.py essais/$1.log ${5:-h5.json} ${3:-600} ${4:-6} essais/$1 $2 1; grep -E "Traceback|Error|MAIN|ARME|POINT|CROISE|CADRE|POUCE|GRENADE|CLAIR|ECUSSON|MAIN4|LANCE" essais/$1.log | cut -c1-230; python voir.py essais/$1 $2
