python -c "
import cv2,numpy as np
a=cv2.imread('essais/G_h.jpg')[480:1080,620:1300];v=cv2.imread('essais/G_v.jpg')[560:1200,380:940]
def f(k):
    i=cv2.imread('essais/$1_Wah_ctl%d.png'%k,-1).astype(float)/257; m=i[...,3:]/255; return cv2.resize((i[...,:3]*m+110*(1-m)).astype('uint8')[200:500,200:500],(600,600))
cv2.imwrite('essais/z.jpg',np.hstack([a,cv2.resize(v,(525,600)),f(0),f(1)]))"
