# rues droites a ciel ouvert : sol plat, 5 de large, 34 de long (lecture seule de la carte de test)
import sys
src=open('outils/teasing-affiches/pov-armes/pieces.py',encoding='utf-8').read(); exec(src[:src.index("for nom,x0")])
air={'minecraft:air','minecraft:cave_air','minecraft:light','minecraft:void_air'}
X0,X1,Z0,Z1=2690,2990,-1360,-1110; H=np.full((X1-X0,Z1-Z0),-999); Nn={}
for x in range(X0,X1):
    for z in range(Z0,Z1):
        for y in range(110,60,-1):
            n=bloc(x,y,z)[0]
            if n not in air: H[x-X0,z-Z0]=y; Nn[x,z]=n.split(':')[1]; break
import collections; R=[]
for ax in (0,1):
    A=H if ax==0 else H.T; L=36; W=5
    for i in range(0,A.shape[0]-L,4):
        for j in range(0,A.shape[1]-W,2):
            b=A[i:i+L,j:j+W]; m=np.bincount(np.clip(b.ravel(),0,200)).argmax()
            f=(b==m).mean()
            if f>=.97 and m>62:
                v=A[i:i+L,max(0,j-9):j].mean(1)*0; c1=(A[i:i+L,max(0,j-8):j]>=m+3).any(1).mean(); c2=(A[i:i+L,j+W:j+W+8]>=m+3).any(1).mean()
                x,z=(X0+i,Z0+j) if ax==0 else (X0+j,Z0+i)
                R.append((round(c1+c2,2),round(f,2),'X' if ax==0 else 'Z',x,int(m),z,collections.Counter(Nn.get((x+ (a if ax==0 else 2),z+(2 if ax==0 else a))) for a in range(0,L,3)).most_common(2)))
R.sort(key=lambda r:-r[0]); vu=[]
for r in R:
    if all(abs(r[3]-v[3])+abs(r[5]-v[5])>14 or r[2]!=v[2] for v in vu): vu.append(r); print(r)
    if len(vu)>14: break
