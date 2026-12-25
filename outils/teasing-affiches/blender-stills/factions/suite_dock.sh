cd "C:/Users/El-Afdal/Desktop/Atheria Zombie Edition/outils/teasing-affiches/blender-stills/factions"
until ls ../../../file-pc/fini/*4k-dock3.resultat.json >/dev/null 2>&1; do sleep 3; done
grep -h "G2 poteaux\|Error" essais/dock_v4k/_C37.log
python ../outils/etalonner_dossier.py C37 essais/dock_v4k essais/dock_v4k_etal >/dev/null 2>&1
for f in essais/dock_v4k_etal/*.png; do python ../outils/retouche.py "$f" essais/final4k coupeurs >/dev/null 2>&1 || echo KO $f; done
ls -l --time-style=+%T essais/dock_v4k/*.png essais/final4k/dock*9x16*jpg; date +%T
