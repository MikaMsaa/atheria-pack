# Gabarits Blender (.npz) -> ressources légères du mod : python cuire.py <dossier> [scènes…]. Relu par Scene.java.
import sys,os,json,numpy as np
from PIL import Image
from pose import ton,ICI
D=sys.argv[1];os.makedirs(D,exist_ok=True);N=sys.argv[2:] or [f[:-4] for f in sorted(os.listdir(ICI+'/gabarits')) if f.endswith('.npz')]
for n in N:
    G=np.load(f'{ICI}/gabarits/{n}.npz');E=.8 if n.startswith('affiche') else 1.1 if n.startswith('portrait') else 1.15;f=G['fond'].astype('f4')
    Image.fromarray((ton(f*E)*255+.5).astype('uint8')).save(f'{D}/{n}.jpg',quality=93,subsampling=0);g=list(map(str,G['genres'])) if 'genres' in G else [];M={}
    for c in('base','dessus'):
        if 'uv_'+c not in G:continue
        u=G['uv_'+c].astype('f4');s=np.rint(u[...,2]).astype(int);ok=(np.abs(u[...,2]-s)<.01)&(s>0)&(u[...,3]>.99)
        x,y=np.clip(u[...,0],0,.99999),np.clip(1-u[...,1],0,.99999)
        for i,k in enumerate(g):
            if k=='skin':m=ok&(s==i+1);x[m]=(np.floor(x[m]*64)+.5)/64;y[m]=(np.floor(y[m]*64)+.5)/64
        B=10 if len(g)>3 else 11;v=np.where(ok,(s<<2*B)|((x*2**B).astype(int)<<B)|(y*2**B).astype(int),0)   # 24 bits : emplacement, x, y ; plus de 3 emplacements = 10 bits par coordonnée
        Image.fromarray(np.dstack([v>>16,v>>8&255,v&255]).astype('uint8')).save(f'{D}/{n}-{c}.png')
        l=G['lum_'+c].astype('f4');a=l[...,3:];L=np.where(a>.02,l[...,:3]/np.maximum(a,.05)/.8*E,0);vu=ok.reshape(ok.shape[0]//2,2,-1,2).any((1,3));L[~vu]=0
        m=float(np.percentile(L[vu],99.9)) if vu.any() else 1;M[c]=m;Image.fromarray((np.sqrt(np.clip(L/m,0,1))*255+.5).astype('uint8')).save(f'{D}/{n}-{c}-lum.png')
    json.dump(dict(lum=M,genres=g,bits=10 if len(g)>3 else 11),open(f'{D}/{n}.json','w'))
