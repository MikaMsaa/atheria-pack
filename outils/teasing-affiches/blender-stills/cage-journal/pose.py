# Pose des images (skins, affiches) dans un gabarit : sans Blender, moins d'une seconde. À porter tel quel en Java.
import numpy as np,os
from PIL import Image
ICI=os.path.dirname(os.path.abspath(__file__))
lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def ton(x):x=np.maximum(x,0);y=x*(2.51*x+.03)/(x*(2.43*x+.59)+.14);return np.clip(y,0,1)**(1/2.2)
def pose(nom,images,expo=1.):
    G=np.load(f'{ICI}/gabarits/{nom}.npz');f=G['fond'].astype('f4');h,w=f.shape[:2];out=np.repeat(np.repeat(f,2,0),2,1)
    T=[]
    for im in images:
        im=(Image.open(im) if isinstance(im,str) else im).convert('RGBA');a=np.asarray(im).astype('f4')/255;T.append(np.dstack([lin(a[...,:3]),a[...,3]]))
    for cle in('base','dessus'):
        if 'uv_'+cle not in G:continue
        uv=G['uv_'+cle].astype('f4');L=G['lum_'+cle].astype('f4');L=L[...,:3]/np.maximum(L[...,3:],.05)/.8;L=np.repeat(np.repeat(L,2,0),2,1)
        for i,t in enumerate(T):
            m=(np.abs(uv[...,2]-i-1)<.01)&(uv[...,3]>.99);y,x=np.nonzero(m);th,tw=t.shape[:2]
            c=t[np.clip(((1-uv[y,x,1])*th).astype(int),0,th-1),np.clip((uv[y,x,0]*tw).astype(int),0,tw-1)];k=c[:,3]>.4 if cle=='dessus' else np.ones(len(y),bool);out[y[k],x[k]]=c[k,:3]*L[y[k],x[k]]
    p=ton(out*expo);p=(p.reshape(h,2,w,2,3).mean((1,3))*255+.5).astype('uint8');return Image.fromarray(p)
