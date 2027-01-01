# finir_t.py <rendu.png> <sortie.png> : finition legere de l'affiche (niveaux, saturation, retouche des visuels valides en plus doux, soleil chaud a gauche)
import sys,os,numpy as np,cv2
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+'/../../outils'); import retouche as R
P=dict(R.PROFILS['coupeurs'],detail=.35,clarte=.20,brume=.05,brume_coul=(1.,.93,.84),bloom=.32,seuil=.80,curve=.38,ombres=(-.012,.003,.018),hautes=(.020,.006,-.010),sat=1.12,vign=.24,grain=.005,lueur=(-.08,.30,.42,.13,(1.,.76,.50)))
im=cv2.imdecode(np.fromfile(sys.argv[1],np.uint8),cv2.IMREAD_UNCHANGED)[...,:3]; b=im.astype(np.float32)/(65535 if im.dtype==np.uint16 else 255)
if '--sans-niveaux' not in sys.argv:
    a,z=np.percentile(R.lum(b),(.5,99.5)); b=np.clip((b-a*.8)/(z*.35+.65-a*.8),0,1)
g=R.lum(b)[...,None]; b=np.clip(g+(b-g)*float(os.environ.get('FT_SAT','1.40')),0,1); x=R.retouche(b,P)
cv2.imencode('.png',(x*65535+.5).astype(np.uint16))[1].tofile(sys.argv[2]); print('FINITION',sys.argv[2])
