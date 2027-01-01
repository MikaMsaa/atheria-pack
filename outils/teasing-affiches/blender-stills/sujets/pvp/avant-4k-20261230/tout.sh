#!/bin/bash
# tout.sh <nom> <hauteur> <ech> [16:9 seul noms] : rendu des poses et montage des deux formats
python mise3.py; bash lancer.sh pvp2.py essais/$1.log h3.json $2 $3 essais/$1 Yad,Wah,Kav 1; bash lancer.sh pvp2.py essais/$1v.log h3v.json $2 $3 essais/$1v Wah 1
grep -hE "Traceback|Error|MAIN|APPUI|CROISE|ARME|CADRE" essais/$1.log essais/$1v.log | cut -c1-230
python mont.py essais/$1; python monter.py h essais/$1 essais/F_h.png 1920 | tail -1; python monter.py v essais/$1 essais/F_v.png 1080 | tail -1
python voir.py essais/$1 Yad,Wah,Kav 2>/dev/null
python -c "
import cv2,numpy as np
h=cv2.imread('essais/F_h.jpg');v=cv2.imread('essais/F_v.jpg');cv2.imwrite('essais/v7.jpg',np.hstack([h,cv2.resize(v,(607,1080))]))"
