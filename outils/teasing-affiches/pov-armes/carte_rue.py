# carte_rue.py x0 x1 z0 z1 y sortie.png : plan vu de dessus au niveau du joueur (copie de monde lue seule)
import sys,os,numpy as np,collections
from PIL import Image,ImageDraw
A=sys.argv[1:]; D='../../atheria-ile-mod/scripts-test/'; src=open(D+'comparer_chunks.py').read()
src=src.split('import re as _re')[0].replace("os.path.dirname(os.path.abspath(__file__))","r'%s'%'"+D+"'"); sys.argv=['x','.','0/0']; exec(src)
x0,x1,z0,z1,y=map(int,A[:5]); M='../../../instances/Atheria-test-accueil/minecraft/saves/captures-chargement-dh'
G=np.full((z1-z0,x1-x0,12),'',object)
for cx in range(x0>>4,(x1-1>>4)+1):
    for cz in range(z0>>4,(z1-1>>4)+1):
        r=lire(M,cx,cz)
        if not r: continue
        for k in range(12):
            yy=y-2+k; b=r[1].get(yy>>4)
            if not b: continue
            for lz in range(16):
                for lx in range(16):
                    X,Z=cx*16+lx,cz*16+lz
                    if x0<=X<x1 and z0<=Z<z1: G[Z-z0,X-x0,k]=b[(yy&15)*256+lz*16+lx]
np.save(A[5]+'.npy',G)
V=lambda n:n=='' or any(q in n for q in(':air','light[','cave_air','carpet','grass[','fern','flower','vine')) 
C={}; S=4; im=Image.new('RGB',(S*(x1-x0),S*(z1-z0))); px=ImageDraw.Draw(im); cnt=collections.Counter()
for j in range(z1-z0):
    for i in range(x1-x0):
        c=G[j,i]; sol=c[1]; h=next((k-2 for k in range(11,1,-1) if not V(c[k])),-1); n=sol.split('[')[0].split(':')[-1]; cnt[n]+=1
        if V(c[2]) and V(c[3]) and not V(sol): col=(60,60,66) if any(q in n for q in('black','asphalt','gray','deepslate','basalt','coal','tuff')) else (200,200,200) if 'white' in n else (70,140,60) if 'grass' in n else (120,110,95)
        elif V(sol): col=(10,10,40)
        else: col=(150+10*h,90,40) if h<5 else (200,60,60)
        px.rectangle([i*S,j*S,i*S+S-1,j*S+S-1],fill=col)
for X in range((x0//20+1)*20,x1,20): px.line([(X-x0)*S,0,(X-x0)*S,6],fill='yellow'); px.text(((X-x0)*S+2,0),str(X),fill='yellow')
for Z in range((z0//20+1)*20,z1,20): px.line([0,(Z-z0)*S,6,(Z-z0)*S],fill='yellow'); px.text((8,(Z-z0)*S-5),str(Z),fill='yellow')
im.save(A[5]); print(cnt.most_common(14))
