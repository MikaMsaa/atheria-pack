# passes/ -> gabarits/cage.npz (format du kit). Étalonnage de finir2.py, puis inversion de ton().
import numpy as np,os
from PIL import Image,ImageFilter
from pose import ton,ICI
P=ICI+'/passes/';E=1.15
im=lambda n:np.asarray(__import__('cv2').imread(P+n+'.png',-1)[...,::-1]).astype('f4')/65535
def halo(a):
    H,W=a.shape[:2];hl=np.clip((a-.55)/.45,0,1)**1.5;hi=Image.fromarray((hl*255).astype('uint8'));gl=np.zeros_like(a)
    for r,k in((W/160,.5),(W/55,.35),(W/20,.25)):gl+=k*np.asarray(hi.filter(ImageFilter.GaussianBlur(r))).astype('f4')/255
    return gl*np.array([1,.72,.45])*.55
def vignette(H,W):
    yy,xx=np.mgrid[0:H,0:W];r=np.sqrt(((xx-W*.55)/(W*.62))**2+((yy-H*.42)/(H*.7))**2);t=np.clip((yy/H-.8)/.2,0,1)
    return ((np.clip(1-.4*np.clip(r-.55,0,1)**1.4,0,1))*(1-.6*t**1.2))[...,None].astype('f4')
def etal(a,hal,vg,grain=False):
    a=a+hal;l=(a@np.array([.2126,.7152,.0722]))[...,None];a=(l+(a-l)*.9)*np.array([1.02,.99,.95])+np.array([.012,.008,.004])
    a=np.clip((a-.035)/.965,0,None)**1.12;a=np.clip(a,0,1.4);a=np.clip(a/(1+.15*a),0,1);a=a*a*(3-2*a)*.25+a*.75
    a=a*vg
    if grain:
        H,W=a.shape[:2]
        a=np.asarray(Image.fromarray((np.clip(a,0,1)*255).astype('uint8')).filter(ImageFilter.UnsharpMask(radius=1,percent=45,threshold=2))).astype('f4')/255
        g=np.random.default_rng(3).normal(0,1,(H,W)).astype('f4');g=np.asarray(Image.fromarray(((g*.25+.5).clip(0,1)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(.6*W/1920))).astype('f4')/255-.5;a=a+g[...,None]*.07*(.35+.65*(1-a))
    return np.clip(a,0,1)
X=np.concatenate([[0],np.geomspace(1e-5,60,20000)]);Y=ton(X);inv=lambda y:np.interp(np.minimum(y,.995),Y,X).astype('f4')
uvb,uvd=np.load(P+'uv_base.npy'),np.load(P+'uv_dessus.npy');h,w=uvb.shape[0]//2,uvb.shape[1]//2
for u in(uvb,uvd):u[...,:2]=(np.clip(np.floor(u[...,:2]*64),0,63)+.5)/64   # centre du pixel de skin : l'arrondi en demi-précision débordait d'une case (lignes blanches)
part=lambda u:((u[...,3]>.99)&(np.abs(u[...,2]-1)<.01)).reshape(h,2,w,2).mean((1,3))
# fond ; au bord des gouttes posées sur le joueur : couleur pure de la goutte (pas de liseré du décor)
vf=im('v_fond');VG=vignette(h,w);fo=etal(vf,halo(vf),VG,True)
g=np.load(P+'gouttes.npy');a=g[...,3];joueur=part(uvb)>0
d=np.asarray(Image.fromarray((joueur*255).astype('uint8')).filter(ImageFilter.MaxFilter(3)))>0
bord=d&(a>.004)&(a<.999);plein=a>=.999;yy,xx=np.nonzero(bord);c=fo.copy()
for y,x in zip(yy,xx):
    for R in(1,2,3,4):
        y0,x0=max(y-R,0),max(x-R,0);m=plein[y0:y+R+1,x0:x+R+1]
        if m.any():
            v,u=np.nonzero(m);k=np.argmin((v+y0-y)**2+(u+x0-x)**2);c[y,x]=fo[y0+v[k],x0+u[k]];break
S=dict(fond=inv(c)/E,genres=['skin']);print('bords de gouttes',len(yy))
# lumière : celle qui rend au mieux la vue film sur des gris et des tons de peau
from scipy.ndimage import distance_transform_edt as dt,map_coordinates
from pose import lin
T=im('table').reshape(65,65,65,3)
def film(x):
    c=(np.log2(np.maximum(x,2.**-14))+14)/21*64;c=np.moveaxis(np.minimum(c,64),-1,0);return np.stack([map_coordinates(T[...,k],c,order=1) for k in range(3)],-1).astype('f4')
# couleurs discrètes seulement : les teintes vives feraient virer les gris au violet
PAL=np.concatenate([np.array([.01,.04,.12,.3,.7])[:,None].repeat(3,1),lin(np.array([[77,69,61],[136,118,81],[190,140,105],[225,170,125]])/255.)]).astype('f4');PO=np.array([1,1.5,1.2,1.2,1,1.5,1,1.3,1.3])
def choisir(L,ok):
    """2x -> 1x : moyenne, mais la face la plus sombre l'emporte quand deux faces se touchent (sinon points blancs)"""
    v=lambda t:t.reshape(h,2,w,2,-1).swapaxes(1,2).reshape(h,w,4,-1)
    L4,o4=v(L),v(ok[...,None])[...,0];l=L4.mean(-1);inf=np.where(o4,l,9e9);k=inf.argmin(2);mi=inf.min(2);ma=np.where(o4,l,0).max(2);moy=(L4*o4[...,None]).sum(2)/np.maximum(o4.sum(2),1)[...,None]
    return np.where((ma>1.6*mi)[...,None],np.take_along_axis(L4,k[...,None,None],2)[:,:,0],moy),o4.any(2)
for n,uv in(('base',uvb),('dessus',uvd)):
    R=np.load(P+f'lum_{n}.npy');ok=(uv[...,3]>.99)&(np.abs(uv[...,2]-1)<.01)&(R[...,3]>.3);L,vu=choisir(R[...,:3]/np.maximum(R[...,3:],.05)/.35*1.17,ok)
    ha=halo(np.where(vu[...,None],film(L*.08),0))[vu].astype('f4');Lv=L[vu].astype('f4');vg=VG[vu];cib=[etal(film(Lv*c),ha,vg).astype('f4') for c in PAL]
    lo=np.full(Lv.shape,np.log(1e-4),'f4');hi=np.full(Lv.shape,np.log(40.),'f4');q=(5**.5-1)/2
    err=lambda l:sum(p*(ton(np.exp(l)*c)-t)**2 for p,c,t in zip(PO,PAL,cib))
    for _ in range(24):
        A,B=hi-q*(hi-lo),lo+q*(hi-lo);m=err(A)<err(B);hi=np.where(m,B,hi);lo=np.where(m,lo,A)
    l=(lo+hi)/2;r=np.sqrt(err(l)/PO.sum());print(n,'écart moyen à la vue film',r.mean().round(4),'99 %',np.percentile(r,99).round(4),flush=True)
    l_=np.zeros((h,w,3),'f4');l_[vu]=l;i=dt(~vu,return_distances=False,return_indices=True);l=l_[i[0],i[1]]
    S['lum_'+n]=np.dstack([np.exp(l)*.8/E,np.ones((h,w))]);S['uv_'+n]=uv
os.makedirs(ICI+'/gabarits',exist_ok=True);np.savez_compressed(ICI+'/gabarits/cage.npz',**{k:v if k=='genres' else v.astype('f2') for k,v in S.items()})
