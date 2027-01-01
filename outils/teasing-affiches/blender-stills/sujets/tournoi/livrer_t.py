# livrer_t.py : essais/F4K{h,v}_f.png (16 bits, finis) -> Final 4K (PNG 16 / PNG 8 / JPG / Apercus) ; 2.39 = bande haute (rien de coupe dans le ciel), barres noires 3840x2160. N'ecrase jamais.
import os,cv2,numpy as np
D="../../../../../trailer/3 - Teasers et images/Tournoi d'Angellow/Final 4K"; tot=n=0
def ecrire(p,im,ex,op=[]):
    global tot,n
    assert not os.path.exists(p),p; os.makedirs(os.path.dirname(p),exist_ok=True); cv2.imencode(ex,im,op)[1].tofile(p); tot+=os.path.getsize(p); n+=1
h=cv2.imread('essais/F4Kh_f.png',-1); v=cv2.imread('essais/F4Kv_f.png',-1); assert h.dtype==np.uint16 and h.shape==(2160,3840,3) and v.shape==(3840,2160,3)
b=int(round(3840/2.39/2))*2; c=np.zeros_like(h); t=(2160-b)//2; c[t:t+b]=h[:b]
for nom,im,w in(('horizontal',h,1600),('horizontal 2.39',c,1600),('vertical',v,900)):
    x8=(im/65535*255+.5).astype(np.uint8); N="Tournoi d'Angellow "+nom
    ecrire(f'{D}/PNG 16 bits/{N}.png',im,'.png'); ecrire(f'{D}/PNG 8 bits/{N}.png',x8,'.png'); ecrire(f'{D}/JPG/{N}.jpg',x8,'.jpg',[1,95])
    ecrire(f'{D}/Apercus/{N} apercu.jpg',cv2.resize(x8,(w,w*im.shape[0]//im.shape[1]),interpolation=cv2.INTER_AREA),'.jpg',[1,90])
print(n,'fichiers',round(tot/1e9,3),'Go')
