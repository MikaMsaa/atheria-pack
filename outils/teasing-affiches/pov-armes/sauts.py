# sauts.py : images isolees qui sautent (differentes des deux voisines alors que celles-ci se ressemblent)
import numpy as np
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
def L(a): return np.asarray(Image.open(f'sortie/vid_t2b_{a[0]}_%05d.png'%a[1]).convert('L').resize((320,180),Image.BOX),np.float32)
P={'fuite':(8,134),'rafale3':(10,118),'recharge':(22,150),'fin_a':(20,150),'fin_g':(14,132),'fin_m':(14,132)}
with ThreadPoolExecutor(6) as ex:
    for p,(a,b) in P.items():
        I=dict(zip(range(a*2,b*2),ex.map(L,[(p,i) for i in range(a*2,b*2)])))
        r=[]
        for s in (2,1):
            for i in range(a*2+s,b*2-s,s):
                m=lambda x,y:float(np.abs(I[x]-I[y]).mean()); d1,d2,d3=m(i,i-s),m(i,i+s),m(i-s,i+s)
                if min(d1,d2)>1.2 and min(d1,d2)>1.25*d3: r.append((('img' if s==2 else 'sous'),i/2,round(d1,1),round(d2,1),round(d3,1)))
        print(p,r)
