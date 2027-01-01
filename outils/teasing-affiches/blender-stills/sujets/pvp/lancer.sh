#!/bin/bash
# lancer.sh <script.py> <journal> [args] : Blender sans fenetre, priorite basse ; refuse si un jeu tourne et s arrete si un jeu demarre
S=$1; J=$2; shift 2
tasklist | grep -qiE "javaw?\.exe" && { echo "JEU OU SERVEUR LANCE : rien fait"; exit 3; }
nice -n 15 "/c/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b --factory-startup --python "$S" -- "$@" > "$J" 2>&1 & P=$!
sleep 2; W=$(cat /proc/$P/winpid); powershell -NoProfile -Command "(Get-Process -Id $W).PriorityClass='BelowNormal'" 
while kill -0 $P 2>/dev/null; do sleep 3; tasklist | grep -qi "javaw.exe" && { kill $P; echo "JEU LANCE : Blender arrete"; exit 4; }; done
wait $P; echo "fin code $?"
