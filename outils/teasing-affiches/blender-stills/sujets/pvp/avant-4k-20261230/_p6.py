s=open('monter5.py',encoding='utf8').read()
def r(a,b,n=1):
    global s; assert s.count(a)==n,(s.count(a),a); s=s.replace(a,b)
r("json.load(open('mont.json',encoding='utf8'))[FMT]","json.load(open(sys.argv[5] if len(sys.argv)>5 else 'mont.json',encoding='utf8'))[FMT]")
r("SS=lambda v:max(1,int(round(v*S)))","SS=lambda v:max(1,int(round(max(1,round(v))*S)))   # tailles entieres de l'apercu, multipliees telles quelles en 4K")
# recadrage en colonnes (memoire) autour du personnage
r("def lire(n,g): im=cv2.imread(f'{PX[n]}_{n}_{g}.png',-1).astype(np.float32)/65535; return im[...,:3]**2.2,im[...,3]",
"""ZC={}
def brut(n,g):
    im=cv2.imread(f'{PX[n]}_{n}_{g}.png',-1)
    if n not in ZC: c=np.where(im[...,3].any(0))[0]; m=int(im.shape[0]*.12); ZC[n]=(max(0,c[0]-m),min(im.shape[1],c[-1]+1+m),im.shape[1])
    a,b,_=ZC[n]; return im[:,a:b].astype(np.float32)/65535
def lire(n,g): im=brut(n,g); return im[...,:3]**2.2,im[...,3]
def plein(n,x): a,b,l=ZC[n]; y=np.zeros((x.shape[0],l)+x.shape[2:],np.float32); y[:,a:b]=x; return y""")
r("for ax in(0,1): d=np.abs(np.roll(t,-1,ax)-np.roll(t,1,ax))","rk=max(1,int(round(l.shape[0]/1400)))   # aretes : meme epaisseur relative que l'apercu (rendu de 1400)\n    for ax in(0,1): d=np.abs(np.roll(t,-rk,ax)-np.roll(t,rk,ax))")
r("np.ones((5,5))","np.ones((4*rk+1,)*2)")
r("cv2.imread(f'{PX[n]}_{n}_masque.png',-1).astype(np.float32)/65535","brut(n,'masque')",2)
r("    return np.clip(o,0,1),a\n","    return plein(n,np.clip(o,0,1)),plein(n,a)\n")
r("im=np.clip(im+rg.normal(0,.008,(H,W,1)).astype(np.float32),0,1)","B=CF['base']; gr=rg.normal(0,.008,(int(round(B*CF['ratio'])),B)).astype(np.float32); gr=gr if W==B else cv2.resize(gr,(W,H),interpolation=cv2.INTER_CUBIC); im=np.clip(im+gr[...,None],0,1)   # grain de l'apercu, agrandi")
open('monter6.py','w',encoding='utf8').write(s)
