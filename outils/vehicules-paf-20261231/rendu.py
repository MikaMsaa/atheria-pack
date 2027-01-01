import zipfile,glob,io,numpy as np
from PIL import Image
M='C:/Users/El-Afdal/Desktop/Atheria Zombie Edition/instances/Atheria-test-beta/minecraft/mods/'
def jar(p): return zipfile.ZipFile(glob.glob(M+p)[0])
def obj(t):
    V,T,F=[],[],[]; g=''
    for l in t.splitlines():
        s=l.split()
        if not s: continue
        if s[0]=='v': V.append([float(x) for x in s[1:4]])
        elif s[0]=='vt': T.append([float(x) for x in s[1:3]])
        elif s[0] in 'og': g=' '.join(s[1:])
        elif s[0]=='f':
            q=[[int(x or 1) for x in c.split('/')[:2]] for c in s[1:]]
            for k in range(1,len(q)-1): F.append((g,[q[0],q[k],q[k+1]]))
    return np.array(V),np.array(T),F
def rendu(meshes,yaw,pitch,w=1100,h=620,ss=2,dist=9.,fov=30,centre=(0,.4,1.35),fond=(150,170,190)):
    W,H=w*ss,h*ss; Z=np.full((H,W),1e9); C=np.zeros((H,W,3))+np.array(fond)
    a,b=np.radians(yaw),np.radians(pitch)
    # camera placee autour du centre ; yaw 0 = face avant (+z)
    d=np.array([np.sin(a)*np.cos(b),np.sin(b),np.cos(a)*np.cos(b)]); eye=np.array(centre)+d*dist
    f=-d; r=np.cross(f,[0,1,0]); r/=np.linalg.norm(r); u=np.cross(r,f); foc=H/2/np.tan(np.radians(fov/2)); L=np.array([.45,.8,.4]); L=L/np.linalg.norm(L)
    trans=[]
    def tri(P,uv,tex,alpha,tr):
        p=P-eye; zc=p@f
        if (zc<.1).any(): return
        x=W/2+p@r*foc/zc; y=H/2-p@u*foc/zc
        x0,x1=int(max(0,np.floor(x.min()))),int(min(W-1,np.ceil(x.max()))); y0,y1=int(max(0,np.floor(y.min()))),int(min(H-1,np.ceil(y.max())))
        if x0>x1 or y0>y1: return
        D=(y[1]-y[2])*(x[0]-x[2])+(x[2]-x[1])*(y[0]-y[2])
        if abs(D)<1e-9: return
        X,Y=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5)
        l0=((y[1]-y[2])*(X-x[2])+(x[2]-x[1])*(Y-y[2]))/D; l1=((y[2]-y[0])*(X-x[2])+(x[0]-x[2])*(Y-y[2]))/D; l2=1-l0-l1
        m=(l0>=-1e-6)&(l1>=-1e-6)&(l2>=-1e-6)
        if not m.any(): return
        iz=l0/zc[0]+l1/zc[1]+l2/zc[2]; z=1/np.where(iz>0,iz,1e-9); sub=Z[y0:y1+1,x0:x1+1]; m&=z<sub
        if not m.any(): return
        U=(l0*uv[0,0]/zc[0]+l1*uv[1,0]/zc[1]+l2*uv[2,0]/zc[2])*z; Vv=(l0*uv[0,1]/zc[0]+l1*uv[1,1]/zc[1]+l2*uv[2,1]/zc[2])*z
        th,tw=tex.shape[:2]; c=tex[np.clip(((1-Vv)%1*th).astype(int),0,th-1),np.clip((U%1*tw).astype(int),0,tw-1)]
        m&=c[...,3]>20
        n=np.cross(P[1]-P[0],P[2]-P[0]); n=n/(np.linalg.norm(n)+1e-12); n=n if n@f<0 else -n
        s=.5+.5*max(0,n@L)+.08*n[1]; col=np.clip(c[...,:3]*s,0,255); cc=C[y0:y1+1,x0:x1+1]
        if tr: cc[m]=cc[m]*.45+col[m]*.55
        else: cc[m]=col[m]; sub[m]=z[m]
    sol=np.array([[[90,92,95,255]]],float)
    q=np.array([[-30,-.36,-30],[30,-.36,-30],[30,-.36,30],[-30,-.36,30]],float)
    for t in ((0,1,2),(0,2,3)):
        P=q[list(t)]; 
        if ((P-eye)@f>.1).all(): tri(P,np.zeros((3,2)),sol,1,False)
    for (V,T,F),tex,off,flip in meshes:
        for g,t in F:
            P=V[[i[0]-1 for i in t]].copy()
            if flip: P[:,0]*=-1
            P=P+np.array(off); uv=T[[i[1]-1 for i in t]]
            (trans.append((P,uv,tex)) if 'translucent' in g else tri(P,uv,tex,1,False))
    for P,uv,tex in trans: tri(P,uv,tex,.5,True)
    return Image.fromarray(C.astype('uint8')).resize((w,h),1)
def tex(b): return np.array(Image.open(io.BytesIO(b) if isinstance(b,bytes) else b).convert('RGBA'),float)
