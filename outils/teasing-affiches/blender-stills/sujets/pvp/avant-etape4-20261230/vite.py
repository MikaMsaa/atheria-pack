import sys,cv2,numpy as np
p=sys.argv[1]; L=[]
for n in sys.argv[2].split(','):
    q=None
    for g,k in(('cle',1.),('rim',.8),('bas',.5),('amb',.25)):
        im=cv2.imread(f'{p}_{n}_{g}.png',-1).astype(np.float32)/65535; a=im[...,3:]; l=(im[...,:3]**2.2)*k; q=l if q is None else q+l
    q=np.clip(q,0,1)**(1/2.2); L.append((q+.25*(1-a))*255)
h=min(x.shape[0] for x in L); cv2.imwrite(p+'_vite.jpg',np.hstack([x[:h] for x in L]),[1,92])
