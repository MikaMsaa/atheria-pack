# cherche les pieces meublees et couvertes de la carte de test (lecture seule)
import sys,os,re,math,struct,zlib,collections
import numpy as np
sys.path.insert(0,'trailer/scripts')
src=open('trailer/rendu_final/portes_jeu.py',encoding='utf-8').read()
src=src[src.index('_reg, _chunks'):src.index('def img_de')]
from nbt_min import nbt
WORLD='instances/Atheria-test-accueil/minecraft/saves/captures-chargement-dh'
exec(src)
M=re.compile(r'bed$|_bed|bookshel|barrel|lantern|chair|table|carpet|candle|lamp|shelf|couch|sofa|desk|cabinet|drawer|counter|crate|rug|stool|campfire|torch|cupboard|wardrobe|painting|kitchen|fridge|sink')
X=re.compile(r'street|road|vegetable|bedrock|concrete_lantern|jack')
for nom,x0,x1,z0,z1 in [('Mamoudzou',2690,2960,-1340,-1140),('Longoni',2440,2860,-3060,-2850)]:
    res=[]
    for cx in range(x0>>4,(x1>>4)+1):
        for cz in range(z0>>4,(z1>>4)+1):
            for sy,(pal,ix) in chunk_sections(cx,cz).items():
                if sy<3 or sy>9: continue
                fur=[i for i,(n,p) in enumerate(pal) if M.search(n.split(':')[1]) and not X.search(n)]
                if not fur: continue
                q=np.argwhere(np.isin(ix,fur)); c=collections.Counter()
                for y,z,x in q:
                    wx,wy,wz=cx*16+x,sy*16+y,cz*16+z
                    h=next((k for k in range(1,7) if bloc(wx,wy+k,wz)[0] not in('minecraft:air','minecraft:cave_air') and not M.search(bloc(wx,wy+k,wz)[0])),0)
                    if h>=2: c[pal[ix[y,z,x]][0].split(':')[1]]+=1
                if len(c)>=4: 
                    m=q.mean(0); res.append((len(c)*3+min(sum(c.values()),20),int(cx*16+m[2]),int(sy*16+m[0]),int(cz*16+m[1]),dict(c.most_common(8))))
            _chunks_n=len(_chunks)
    print('##',nom)
    for r in sorted(res,key=lambda r:-r[0])[:16]: print(*r)
