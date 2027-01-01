# copie les montages de essais/ vers « Apercus etape 3 »
import cv2,numpy as np,os
D='../../../../../trailer/3 - Teasers et images/Refonte PvP/Apercus etape 3/'; os.makedirs(D+'Gros plans',exist_ok=True)
def w(i,f): cv2.imencode('.png',i)[1].tofile(D+f)
r=lambda f:(cv2.imread(f,-1)/257).round().astype(np.uint8)
h=r('essais/G_h.png'); v=r('essais/G_v.png'); w(h,'Apercu 16-9.png'); w(v,'Apercu vertical.png'); print(h.shape,v.shape)
for n,a,b in(('Yadiradjen MP5',0,640),('Wahiid667 AK-47',620,1325),('kavelfg M249',1290,1920)): i=h[20:930,a:b]; w(cv2.resize(i,None,fx=1.6,fy=1.6,interpolation=cv2.INTER_CUBIC),'Gros plans/%s.png'%n)
