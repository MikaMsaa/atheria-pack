import cv2,numpy as np,sys
p=sys.argv[1]; R=[]
def f(q,h=620):
    i=cv2.imread(q,-1).astype(np.float32)/257; a=i[...,3:]/255; i=i[...,:3]*a+75*(1-a); return cv2.resize(i,(int(i.shape[1]*h/i.shape[0]),h))
for n in sys.argv[2].split(','): R.append(np.hstack([f(p+'_%s_%s.png'%(n,g)) for g in ('bas','ctl0','ctl1','ctl2')]))
w=max(r.shape[1] for r in R); cv2.imwrite(p+'_voir.jpg',np.vstack([np.pad(r,((0,0),(0,w-r.shape[1]),(0,0))) for r in R]))
