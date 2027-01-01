# lit la dimension atheria_arene (copie de test du 24/12, lecture seule) -> arene.npz (blocs, noms) + vue de dessus. Sans Blender.
import sys,os,struct,zlib,math,json
import numpy as np
from PIL import Image
R='C:/Users/El-Afdal/Desktop/Atheria Zombie Edition/'; sys.path.insert(0,R+'trailer/scripts')
from nbt_min import nbt
A=R+'outils/test-beta/essais-2312/retires/20261224-225533/monde-apres/dimension-atheria_arene/arene/region/'
names=['minecraft:air']; ix={names[0]:0}; CH={}
def gid(e):
    p=e.get('Properties') or {}; k=e['Name']+('|'+','.join(f'{a}={b}' for a,b in sorted(p.items())) if p else '')
    if k not in ix: ix[k]=len(names); names.append(k)
    return ix[k]
for f in os.listdir(A):
    d=open(A+f,'rb').read()
    if len(d)<8192: continue
    rx,rz=map(int,f.split('.')[1:3])
    for c in range(1024):
        o=int.from_bytes(d[c*4:c*4+3],'big')
        if not o: continue
        n,t=struct.unpack_from('>iB',d,o*4096); raw=d[o*4096+5:o*4096+4+n]
        try: raw=zlib.decompress(raw) if t==2 else raw
        except Exception as e: print('KO',f,c,t,e); continue
        r,_=nbt(raw,3+struct.unpack_from('>H',raw,1)[0],10)
        for s in r.get('sections',[]):
            b=s.get('block_states')
            if not b: continue
            pal=np.array([gid(e) for e in b['palette']])
            if not pal.any(): continue
            if 'data' in b and len(pal)>1:
                bits=max(4,math.ceil(math.log2(len(pal)))); per=64//bits; u=b['data'].view(np.uint64)
                q=((u[:,None]>>(np.arange(per,dtype=np.uint64)*np.uint64(bits)))&np.uint64((1<<bits)-1)).reshape(-1)[:4096].astype(int); arr=pal[q]
            else: arr=np.full(4096,pal[0])
            y=s['Y']; y=y-256 if y>127 else y
            CH[(rx*32+c%32,y,rz*32+c//32)]=arr.reshape(16,16,16).astype(np.int32)   # y z x
K=np.array(list(CH)); lo,hi=K.min(0),K.max(0); print('sections',len(K),lo*16,hi*16+15,len(names))
V=np.zeros(((hi-lo+1)*16)[[1,2,0]],np.int32)
for (x,y,z),a in CH.items(): i,j,k=(y-lo[1])*16,(z-lo[2])*16,(x-lo[0])*16; V[i:i+16,j:j+16,k:k+16]=a
np.savez_compressed('arene.npz',V=V,lo=lo*16,names=np.array(names))
c=np.bincount(V.ravel(),minlength=len(names)); base={}
for n,k in zip(names,c): b=n.split('|')[0]; base[b]=base.get(b,0)+int(k)
print(sorted(base.items(),key=lambda t:-t[1])[:90])
