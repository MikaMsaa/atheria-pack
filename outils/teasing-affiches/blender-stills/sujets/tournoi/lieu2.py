import numpy as np, math
Z=np.load('arene.npz'); V=Z['V']; N=np.array([n.split('|')[0].split(':')[1] for n in Z['names']])
sol=np.isin(N,['grass_block','dirt','coarse_dirt','sand','stone','rooted_dirt','light_gray_concrete','smooth_stone','gravel']); g=sol[V]; H=V.shape[0]-1-g[::-1].argmax(0)
dur=~np.isin(N,['air','barrier','short_grass','light']); A=V.shape[0]-1-dur[V][::-1].argmax(0); gr=np.isin(N,['grass_block'])
top=np.take_along_axis(V,H[None],0)[0]; GR=gr[top]; R=[]
def lire(T,x,z): i,j=int(round(z)),int(round(x)); return T[i,j] if 46<=i<274 and 46<=j<274 else None
for x in range(52,270,3):
    for z in range(52,270,3):
        if 92<=x<=228 and 92<=z<=228: continue
        for cap in range(0,360,20):
            a=math.radians(cap); fx,fz=math.cos(a),math.sin(a); rx,rz=-fz,fx     # avant, droite
            P=lambda u,v:(x+fx*v+rx*u,z+fz*v+rz*u)
            f=[lire(H,*P(u,v)) for u in range(-5,7) for v in range(-1,11)]; o=[lire(A,*P(u,v)) for u in range(-5,7) for v in range(-1,11)]
            if None in f or None in o: continue
            f=np.array(f); m=np.median(f); plat=abs(f-m).mean(); ar=(np.array(o)-f>1).mean(); vert=np.mean([lire(GR,*P(u,v)) for u in range(-5,7,2) for v in range(0,11,2)])
            if plat>.6 or ar>.04 or vert<.75: continue
            # a droite : pentes d'angle 8..32 deg, batiments visibles : angle de hauteur au-dessus de la camera
            vil=[]; masq=0
            for t in range(6,33,4):
                b=math.radians(t); best=-9
                for d in range(12,75,2):
                    q=P(math.sin(b)*d,math.cos(b)*d); h=lire(A,*q)
                    if h is None: break
                    e=math.degrees(math.atan2(h-m-1.6,d)); 
                    if e>best+.5: best=e; vill=92<q[0]<228 and 92<q[1]<228; dist=d
                vil.append((best if vill else -6,dist))
            g_=[]
            for t in range(-32,-5,5):
                b=math.radians(t); g_.append(max(math.degrees(math.atan2((lire(A,*P(math.sin(b)*d,math.cos(b)*d)) or m-9)-m-1.6,d)) for d in range(10,60,3)))
            v=np.array([q[0] for q in vil]); R.append((float(np.clip(v,-6,14).mean()-plat*4-max(0,np.mean(g_)-9)*1.0-ar*30),x,z,cap,int(m),round(float(plat),2),[int(q) for q in v],[q[1] for q in vil],[int(q) for q in g_]))
R.sort(reverse=True); vu=[]
for r in R:
    if all(abs(r[1]-q[1])+abs(r[2]-q[2])>12 for q in vu): vu.append(r); print(r)
    if len(vu)>11: break
import json
L=[]
for r in vu[:8]:
    _,x,z,cap,m=r[:5]; a=math.radians(cap); L.append((x-160+.5,-(z-160+.5),1.3,x-160+math.cos(a)*30,-(z-160+math.sin(a)*30),m-63+1+5,24))
json.dump(L,open('essais/vues.json','w'))
