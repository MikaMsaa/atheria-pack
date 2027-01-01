#!/bin/bash
# essayer5.sh <nom> <hauteur> <ech> : etape 4, Wah seul (les autres viennent de essais/f1) + montage
bash ess5.sh $1 Wah $2 $3; bash ess5.sh $1v Wah $2 $3 h5v.json
python mont5.py essais/$1; python monter5.py h essais/$1 essais/G_h.png 1920|tail -4; python monter5.py v essais/$1 essais/G_v.png 1080|tail -4
python -c "
import cv2,numpy as np
h=cv2.imread('essais/G_h.jpg');v=cv2.imread('essais/G_v.jpg');cv2.imwrite('essais/g_$1.jpg',np.hstack([h,cv2.resize(v,(607,1080))]))"
