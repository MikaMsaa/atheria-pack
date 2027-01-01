# finir4k.py <dossier> <sujet> <nom> : memes couleurs que finir.py, en 16 bits ; PNG16 / PNG8 / JPG95 + 2,39 vers A REGARDER
import sys,os,glob,numpy as np,cv2
sys.path.insert(0,'../outils'); import retouche as R
d,suj,nom=sys.argv[1:4]; D='../../../../trailer/3 - Teasers et images/Rallye 4K/Rallye v3 vraies voitures et joueurs'
k={'gele':.75,'eniy':.75}[suj]; P=dict(R.PROFILS['coupeurs'],hautes=(.012,.005,-.006),bloom=.35,vign=.30)
def lire(f): im=cv2.imread(f,cv2.IMREAD_UNCHANGED)[...,:3]; return im.astype(np.float32)/(65535 if im.dtype==np.uint16 else 255),im.dtype
def ecrire(dos,n,ex,im,*a): os.makedirs(f'{D}/{dos}',exist_ok=True); ok,b=cv2.imencode(ex,im,*a); b.tofile(f'{D}/{dos}/{n}{ex}')
A=D+'/ancien eniydeal'          # 27/12 : version precedente deplacee, jamais ecrasee
for q in('PNG 16 bits','PNG 8 bits','JPG','Apercus'):
    os.makedirs(f'{A}/{q}',exist_ok=True)
    for g in os.listdir(f'{D}/{q}'):
        if not os.path.exists(f'{A}/{q}/{g}'): os.rename(f'{D}/{q}/{g}',f'{A}/{q}/{g}')
for f in sorted(glob.glob(d+'/et/*.png')):
    e,te=lire(f); b,tb=lire(d+'/'+os.path.basename(f)); a,z=np.percentile(R.lum(b),(.5,99.5)); b=np.clip((b-a*.9)/(z-a*.9),0,1)
    g=R.lum(b)[...,None]; b=np.clip(g+(b-g)*1.45,0,1); x=R.retouche(e*k+b*(1-k),P); H,W=x.shape[:2]; c=os.path.basename(f)[len('4ke_rallye3')]; n=f"{nom} {c} {'horizontal' if W>H else 'vertical'}"; L=[(n,x)]
    if W>H: h=int(round(W/2.39/2))*2; y=(H-h)//2; l=np.zeros_like(x); s=100 if c=='A' else 0; l[y:y+h]=x[y+s:y+s+h]; L.append((n+' 2.39',l))
    for n,x in L:
        o=(x*255+.5).astype(np.uint8); ecrire('PNG 16 bits',n,'.png',(x*65535+.5).astype(np.uint16)); ecrire('PNG 8 bits',n,'.png',o); ecrire('JPG',n,'.jpg',o,[cv2.IMWRITE_JPEG_QUALITY,95])
        if '2.39' not in n: w=1600 if W>H else 900; ecrire('Apercus',n+' apercu','.jpg',cv2.resize(o,(w,w*H//W),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_JPEG_QUALITY,88])
    print(n,W,H,te,tb,flush=True)
