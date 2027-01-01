import numpy as np
Z=np.load('arene.npz'); V=Z['V']; N=np.array([n.split('|')[0].split(':')[1] for n in Z['names']])
sol=np.isin(N,['grass_block','dirt','coarse_dirt','sand','stone','rooted_dirt']); g=sol[V]; H=V.shape[0]-1-g[::-1].argmax(0)   # z,x
veg=np.isin(N,['jungle_leaves','jungle_log','azalea_leaves']); T=(veg[V]|np.isin(N,['white_terracotta','stone_bricks','oak_planks'])[V]).any(0)
R=[]
for dn,(dx,dz) in dict(S=(0,1),N=(0,-1),E=(1,0),O=(-1,0)).items():
    px,pz=-dz,dx   # droite de la camera (x,z) quand on regarde (dx,dz) : N->E
    for x in range(50,270,2):
        for z in range(50,270,2):
            if 93<=x<=226 and 93<=z<=226: continue
            F=[(x+dx*a+px*b,z+dz*a+pz*b) for a in range(-1,12) for b in range(-6,7)]; q=np.array(F)
            if q.min()<48 or q.max()>272: continue
            h=H[q[:,1],q[:,0]]; m=np.median(h); 
            loin=np.array([(x+dx*a+px*b,z+dz*a+pz*b) for a in range(14,40,3) for b in range(-20,21,4)]); loin=loin[(loin.min(1)>=48)&(loin.max(1)<=272)]
            if len(loin)<40: continue
            hl=H[loin[:,1],loin[:,0]]; ct=(160-x)*dx+(160-z)*dz
            if ct<75: continue
            R.append((abs(h-m).mean()*3+T[q[:,1],q[:,0]].mean()*6+np.clip(hl-m+1,0,9).mean()*1.5-.12*min(m-64,16),dn,x,z,int(m),round(abs(h-m).mean(),2),round(T[q[:,1],q[:,0]].mean(),2),round((hl-m).mean(),1)))
R.sort(); [print(r) for r in R[:25]]
