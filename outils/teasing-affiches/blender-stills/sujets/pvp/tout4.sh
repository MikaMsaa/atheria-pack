#!/bin/bash
# tout4.sh <nom> <hauteur> <ech> [noms] : etape 3, rendu + montage des deux formats
bash ess4.sh $1 ${4:-Yad,Wah,Kav} $2 $3; bash ess4.sh $1v Wah $2 $3 h4v.json
python mont4.py essais/$1; python monter4.py h essais/$1 essais/G_h.png 1920 | tail -4; python monter4.py v essais/$1 essais/G_v.png 1080 | tail -4
python -c "
import cv2,numpy as np
h=cv2.imread('essais/G_h.jpg');v=cv2.imread('essais/G_v.jpg');cv2.imwrite('essais/g_$1.jpg',np.hstack([h,cv2.resize(v,(607,1080))]))"
