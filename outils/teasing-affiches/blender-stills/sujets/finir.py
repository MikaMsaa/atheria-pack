# finir.py <dossier> <sujet> : melange etalonnage valide / image brute contrastee (moins de jaune), puis retouche (profil local)
import sys,os,glob,numpy as np,cv2
sys.path.insert(0,'../outils'); import retouche as R
d,suj=sys.argv[1:3]; os.makedirs(d+'/fin',exist_ok=True)
k={'trex':.40,'gele':.75,'eniy':.75}[suj]; P=dict(R.PROFILS['coupeurs'],hautes=(.012,.005,-.006),bloom=.35,vign=.30)
def lire(f):
    im=cv2.imread(f,cv2.IMREAD_UNCHANGED)[...,:3]; return im.astype(np.float32)/(65535 if im.dtype==np.uint16 else 255)
for f in sorted(glob.glob(d+'/et/*.png')):
    e=lire(f); b=lire(d+'/'+os.path.basename(f)); a,z=np.percentile(R.lum(b),(.5,99.5)); b=np.clip((b-a*.9)/(z-a*.9),0,1)
    g=R.lum(b)[...,None]; b=np.clip(g+(b-g)*1.45,0,1); x=R.retouche(e*k+b*(1-k),P)
    cv2.imwrite(d+'/fin/'+os.path.basename(f),(x*255+.5).astype(np.uint8))
