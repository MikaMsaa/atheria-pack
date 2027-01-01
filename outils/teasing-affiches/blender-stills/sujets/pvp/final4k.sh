#!/bin/bash
# final4k.sh : rendus et montages definitifs de l'affiche refonte du PvP (essais/F4_*.png, F4y = variante yeux du skin de kavelfg)
Q=".2055 .409 1.17 .912 .49 1.45"
b(){ bash lancer.sh pvp4k.py essais/$1.log $2 $3 $4 32 essais/$1 $5 0 || exit 1; grep -E "Traceback|Error|ECLATS|BOUCHE" essais/$1.log; [ -s essais/$1_info.json ] || exit 1; }
b f4w pvp4.py h5.json 4200 Wah; b f4wv pvp4.py h5v.json 2800 Wah; b f4k pvp3.py h4.json 4200 Kav; YEUX=1 b f4ky pvp3.py h4.json 4200 Kav
for v in "F4 f4k" "F4y f4ky"; do set -- $v
  python mont6.py essais/$1.json essais/k4y essais/f4w essais/$2 $Q
  tasklist | grep -qi "javaw.exe" && { echo "JEU LANCE : arret"; exit 4; }
  nice -n 15 python monter6.py h - essais/$1_h.png 3840 essais/$1.json | tail -1; nice -n 15 python monter6.py v - essais/$1_v.png 2160 essais/$1.json | tail -1
done
