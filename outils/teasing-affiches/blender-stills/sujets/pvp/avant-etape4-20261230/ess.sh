#!/bin/bash
# ess.sh <nom> <noms> : essai rapide des poses + planche
python mise3.py; bash lancer.sh pvp2.py essais/$1.log h3.json ${3:-700} ${4:-8} essais/$1 $2 1; grep -E "Traceback|Error|MAIN|ARME|POINT|CROISE|CADRE" essais/$1.log | cut -c1-260; python voir.py essais/$1 $2 2>/dev/null
