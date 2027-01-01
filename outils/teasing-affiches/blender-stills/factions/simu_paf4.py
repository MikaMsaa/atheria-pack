# Simulation rapide (sans Blender) : visibilite des visages d'un groupe. Boites tete/corps/bras, lancer de rayons numpy.
import numpy as np, math, sys
C0=np.array([1.5,-10.5,.03])
def tele(d,az,h): k=math.radians(az); return C0+np.array([math.sin(k)*d,-math.cos(k)*d,h])
def simu(figs,cam,cible,lens,rx,ry,out,w=560):
    cam=np.array(cam,float); f=np.array(cible,float)-cam; f/=np.linalg.norm(f); r=np.cross(f,[0,0,1]); r/=np.linalg.norm(r); u=np.cross(r,f)
    W,H=(w,w*ry//rx) if rx>ry else (w*rx//ry,w); s=36/max(rx,ry)/lens*max(rx,ry)/max(W,H)
    X,Y=np.meshgrid((np.arange(W)+.5-W/2)*s,(H/2-np.arange(H)-.5)*s); D=f+X[...,None]*r+Y[...,None]*u; O=np.broadcast_to(cam,D.shape)
    def boites(q):
        x,y,h=q[1],q[2],q[3]; b=C0+np.array([x,y,h]); B=lambda a,z0,z1,p,dx=0:(b+[dx-a,-p,z0],b+[dx+a,p,z1])
        return [(B(.25,1.35,1.85,.25),1),(B(.23,.68,1.35,.13),0),(B(.42,.7,1.33,.2),0),(B(.25,0,.68,.13),0)]
    def lancer(bx,t0,idm,k):
        with np.errstate(divide='ignore',invalid='ignore'):
            a=(bx[0]-O)/D; c=(bx[1]-O)/D
        lo=np.minimum(a,c); ax=lo.argmax(-1); tn=lo.max(-1); tf=np.maximum(a,c).min(-1); ok=(tn<tf)&(tn>0); m=ok&(tn<t0); t0[m]=tn[m]; idm[m]=k; return ok&(ax==1)
    T=np.full((H,W),1e9); I=np.full((H,W),-1); nets=[]
    for i,q in enumerate(figs):
        for bx,te in boites(q):
            fr=lancer(bx,T,I,2*i+te)
            if te: nets.append(fr)
    res=[]; g=[]
    for i,q in enumerate(figs):
        n=nets[i].sum(); v=(nets[i]&(I==2*i+1)).sum(); b=C0+np.array([q[1],q[2],q[3]+1.6])-cam; z=b@f
        px,py=(b@r/z)/(s*W/2),(b@u/z)/(s*H/2); g.append((q[0],round(100*v/max(n,1)),round(n**.5*max(rx,ry)/max(W,H)),round(px,2),round(py,2)))
    from PIL import Image,ImageDraw
    rng=np.random.default_rng(4); pal=rng.integers(40,130,(len(figs),3)); im=np.full((H,W,3),205,np.uint8)
    for i in range(len(figs)): im[I==2*i]=pal[i]; im[I==2*i+1]=np.minimum(pal[i]+110,255)
    P=Image.fromarray(im); d=ImageDraw.Draw(P); hc=int(W/2.39)
    if rx>ry: d.rectangle([0,(H-hc)//2,W-1,(H+hc)//2],outline=(255,0,0))
    P.save(out); return g
