#!/bin/bash
# faire_cage.sh [spp] : scène validée -> gabarits/cage.npz -> sortie/ (6 fichiers) ; DOSE=… change la lumière du joueur
cd "$(dirname "$0")"; ICI="$(cygpath -m "$PWD")"; mkdir -p passes gabarits sortie
cd ../sujets/cage && bash lancer.sh "$ICI/cuire_cage.py" "$ICI/passes/blender.log" C_eniydeal.json "$ICI/passes" 1600 ${1:-256} || exit 1
cd "$ICI"; grep -E "PASSE|Error|line " passes/blender.log; grep -q "PASSES FINIES" passes/blender.log || exit 1
python assembler_cage.py && python cuire.py sortie cage && ls -l sortie
