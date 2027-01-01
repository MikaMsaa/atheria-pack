# copie les montages de essais/ vers « Apercus etape 4 »
import cv2,numpy as np,os
D='../../../../../trailer/3 - Teasers et images/Refonte PvP/Apercus etape 4/'; os.makedirs(D+'Gros plans',exist_ok=True)
def w(i,f): cv2.imencode('.png',i)[1].tofile(D+f)
r=lambda f:(cv2.imread(f,-1)/257).round().astype(np.uint8)
h=r('essais/G_h.png'); v=r('essais/G_v.png'); w(h,'Apercu 16-9.png'); w(v,'Apercu vertical.png'); print(h.shape,v.shape)
for n,x0,x1,y0,y1,z in(('Yadiradjen MP5',0,640,150,1080,1.6),('Wahiid667',620,1325,100,1080,1.6),('Wahiid667 main et grenade',860,1300,590,990,2.6),('kavelfg M249',1290,1920,230,1080,1.6)): w(cv2.resize(h[y0:y1,x0:x1],None,fx=z,fy=z,interpolation=cv2.INTER_CUBIC),'Gros plans/%s.png'%n)
