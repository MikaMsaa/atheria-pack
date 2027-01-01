# comparer6.py <h.png> <v.png> : ecart avec les apercus valides de l'etape 4 (reduits a la taille de l'apercu si besoin)
import cv2,sys,numpy as np
D='../../../../../trailer/3 - Teasers et images/Refonte PvP/Apercus etape 4/'
for f,p in zip(sys.argv[1:],('Apercu 16-9.png','Apercu vertical.png')):
    if f=='-': continue
    a=cv2.imread(f,-1)/257.; b=cv2.imdecode(np.fromfile(D+p,np.uint8),-1).astype(float)
    if a.shape!=b.shape: a=cv2.resize(a,(b.shape[1],b.shape[0]),interpolation=cv2.INTER_AREA)
    d=np.abs(a-b); print(f,'ecart moyen %.3f max %.1f part>8 %.4f part>24 %.4f'%(d.mean(),d.max(),(d.max(-1)>8).mean(),(d.max(-1)>24).mean()),'biais BGR',(a-b).mean((0,1)).round(2)); cv2.imwrite(f[:-4]+'_diff.jpg',np.clip(d*4,0,255).astype(np.uint8))
