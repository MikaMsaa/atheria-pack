#!/bin/bash
# rendre.sh <PLAN> <plans.json> <sortie> ; l'environnement FAC_* vient de l'appelant
D="/c/Users/El-Afdal/Desktop/Atheria Zombie Edition/outils/teasing-affiches/blender-stills"; cd "$D/factions"
python ../outils/rendre_stills.py "$1" "$2" "$3"
