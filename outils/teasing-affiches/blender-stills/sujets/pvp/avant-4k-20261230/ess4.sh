#!/bin/bash
# ess4.sh <nom> <noms> [h] [ech] [json] : essai rapide etape 3
python mise4.py; bash lancer.sh pvp3.py essais/$1.log ${5:-h4.json} ${3:-600} ${4:-6} essais/$1 $2 1; grep -E "Traceback|Error|MAIN|ARME|POINT|CROISE|CADRE|CLAIR|LANCE" essais/$1.log | cut -c1-230; python voir.py essais/$1 $2
