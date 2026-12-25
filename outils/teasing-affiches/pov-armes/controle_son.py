# controle_son.py <50|30> : chaque tir / choc tombe-t-il sur son image ? niveau par plan. (mesure sur le mixage final)
import sys,json,numpy as np
V=sys.argv[1]; SR=48000; x=np.fromfile(f'sortie/son{V}_v2.f32',np.float32).reshape(-1,2).mean(1).astype(float); E=json.load(open(f'sortie/ev{V}_v2.json',encoding='utf8')); hp=np.diff(x,prepend=0); w=96; e=np.sqrt(np.add.reduceat(hp**2,np.arange(0,len(hp),w))/w)
ec=[]
for f,k,db,q in E:
    if not q.startswith('tir '): continue
    i=int(f/60*SR/w); a=e[max(0,i-25):i+30]; d=np.diff(a); ec.append((int(d.argmax())+1-min(i,25))*w/SR*60)
ec=np.array(ec); print(V,'tirs',len(ec),'ecart attaque/image : median %.2f, max %.2f image'%(np.median(ec),np.abs(ec).max()), 'hors +-1 image :',int((abs(ec)>1).sum()))
s=np.array([np.sqrt((x[i:i+SR//2]**2).mean()+1e-12) for i in range(0,len(x),SR//2)]); print(' niveau par demi-seconde dB',np.round(20*np.log10(s)).astype(int).tolist())
