import cv2,numpy as np,sys
a=(cv2.imread('essais/K4_h.png',-1)/257).astype(np.uint8); v=(cv2.imread('essais/K4_v.png',-1)/257).astype(np.uint8)
C=dict(h_mp5=(a,0,1000,1000,1000),h_yadbas=(a,0,1400,1300,760),h_gren=(a,1700,1150,900,900),h_visW=(a,1600,650,950,650),h_kavvis=(a,2750,650,1090,900),h_kavbas=(a,2550,1350,1290,810),v_yad=(v,300,500,1100,750),v_wah=(v,900,1650,1100,750),v_kav=(v,300,2800,1100,1040),v_ak=(v,300,1750,900,650))
for k,(i,x,y,w,h) in C.items(): cv2.imwrite('essais/P_%s.jpg'%k,i[y:y+h,x:x+w],[1,95])
