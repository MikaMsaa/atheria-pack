# livrer7.py : la version aux vrais yeux de kavelfg devient la principale (deplacements seulement, rien n'est ecrase)
import cv2,numpy as np,os,shutil,hashlib
D='../../../../../trailer/3 - Teasers et images/Refonte PvP/Final 4K/'; V=D+'Variante yeux du vrai skin/'; A=D+'Ancienne version des yeux/'
lit=lambda f:cv2.imdecode(np.fromfile(f,np.uint8),-1); md=lambda f:hashlib.md5(open(f,'rb').read()).hexdigest()
S={'horizontal':'essais/F4y_h.png','vertical':'essais/F4y_v.png'}
for n,s in S.items():
    a=lit(s); b=lit(V+f'PNG 8 bits/Refonte PvP {n}.png'); assert a.dtype==np.uint16
    assert np.array_equal((a/257.+.5).clip(0,255).astype(np.uint8),b),n; print(n,'16 bits = 8 bits : identique')
assert not os.path.exists(A)
L=lambda r:sorted(os.path.relpath(os.path.join(p,f),r) for p,_,q in os.walk(r) for f in q)
G=['Apercus','JPG','PNG 8 bits','PNG 16 bits']; old=[os.path.join(g,f) for g in G for f in os.listdir(D+g)]; new=L(V); assert len(old)==8 and len(new)==6
ho={f:md(D+f) for f in old}; hn={f:md(V+f) for f in new}
def mv(a,b): os.makedirs(os.path.dirname(b),exist_ok=True); assert not os.path.exists(b),b; os.rename(a,b)
for f in old: mv(D+f,A+f)
for f in new: mv(V+f,D+f)
for n,s in S.items():
    t=D+f'PNG 16 bits/Refonte PvP {n}.png'; assert not os.path.exists(t); shutil.copyfile(s,t); assert md(s)==md(t)
assert all(md(A+f)==h for f,h in ho.items()) and all(md(D+f)==h for f,h in hn.items())
for f in L(D): i=lit(D+f); print('%-70s %dx%d %s %.1f Mo'%(f,i.shape[1],i.shape[0],i.dtype,os.path.getsize(D+f)/1e6))
print('restes dans Variante :',L(V))
