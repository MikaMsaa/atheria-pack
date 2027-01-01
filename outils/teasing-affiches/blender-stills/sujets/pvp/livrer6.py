# livrer6.py : essais/F4*_{h,v}.png (16 bits) -> « Refonte PvP/Final 4K » (PNG 16 bits, PNG 8 bits, JPG) + Apercus ; relit chaque fichier ecrit
import cv2,numpy as np,os
D='../../../../../trailer/3 - Teasers et images/Refonte PvP/Final 4K/'
def ec(i,f,o=[]):
    os.makedirs(os.path.dirname(D+f),exist_ok=True); assert not os.path.exists(D+f),f; cv2.imencode(os.path.splitext(f)[1],i,o)[1].tofile(D+f); r=cv2.imdecode(np.fromfile(D+f,np.uint8),-1); assert r.shape==i.shape and r.dtype==i.dtype; print('%-75s %dx%d %s %.1f Mo'%(f,i.shape[1],i.shape[0],i.dtype,os.path.getsize(D+f)/1e6))
Q=[1,97,int(cv2.IMWRITE_JPEG_SAMPLING_FACTOR),int(cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444)]; rg=np.random.default_rng(3)
for p,sd in(('F4',''),('F4y','Variante yeux du vrai skin/')):
    for k,n,t in(('h','horizontal',(1920,1080)),('v','vertical',(1080,1920))):
        a=cv2.imread(f'essais/{p}_{k}.png',-1); assert a.dtype==np.uint16 and a.shape[:2]==((2160,3840) if k=='h' else (3840,2160)); b=(a/257.+.5).clip(0,255).astype(np.uint8)
        if not sd: ec(a,f'PNG 16 bits/Refonte PvP {n}.png')
        ec(b,f'{sd}PNG 8 bits/Refonte PvP {n}.png'); ec(b,f'{sd}JPG/Refonte PvP {n}.jpg',Q); ec(cv2.resize(b,t,interpolation=cv2.INTER_AREA),f'{sd}Apercus/Refonte PvP {n} apercu.jpg',Q)
