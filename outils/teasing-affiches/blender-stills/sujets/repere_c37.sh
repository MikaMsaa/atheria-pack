#!/bin/bash
# releve de hauteur de la RN1 (C37), lecture seule
"/c/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b "C:/Users/El-Afdal/Desktop/Atheria Zombie Edition/trailer/rendu_final/scenes/C37_final.blend" --python reperer.py -- "$(cygpath -m "$PWD")/essais/ra3/haut_C37" 90 -14,18,-30,46 .25 > essais/ra3/haut.log 2>&1; tail -3 essais/ra3/haut.log
