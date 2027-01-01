# Recompose l'image à partir des 6 fichiers de sortie/ SEULEMENT (comme le fera le mod) : python test_cage.py <skin.png> <image.png> [brut]
import sys,json,os,numpy as np
from PIL import Image
D=os.path.dirname(os.path.abspath(__file__))+'/sortie/cage'
lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def ton(x):x=np.maximum(x,0);y=x*(2.51*x+.03)/(x*(2.43*x+.59)+.14);return np.clip(y,0,1)**(1/2.2)
def est_fin(a):return a.shape[0]==64 and a[20:32,54:56,3].max()==0
def elargir(a):
    """skin à bras fins (3 px) -> disposition classique (4 px) : la colonne du milieu des faces avant, arrière, dessus, dessous est doublée"""
    b=a.copy()
    for u,v in((40,16),(40,32),(32,48),(48,48)):
        S=a[v:v+16,u:u+16];T=np.zeros_like(S);T[4:,:4]=S[4:,:4]                       # côté extérieur (4 px)
        T[4:,4:8]=S[4:,[4,5,5,6]];T[4:,8:12]=S[4:,7:11];T[4:,12:16]=S[4:,[11,12,12,13]]   # avant, côté intérieur, arrière
        T[:4,4:8]=S[:4,[4,5,5,6]];T[:4,8:12]=S[:4,[7,8,8,9]];b[v:v+16,u:u+16]=T            # dessus, dessous
    return b
def recompose(skin,brut=False):
    a=np.asarray(Image.open(skin).convert('RGBA'));fin=est_fin(a)
    if fin and not brut:a=elargir(a)
    J=json.load(open(D+'.json'));B=J['bits'];f=np.asarray(Image.open(D+'.jpg').convert('RGB')).astype('f4')/255;h,w=f.shape[:2];o=f.repeat(2,0).repeat(2,1)
    for c in('base','dessus'):
        t=np.asarray(Image.open(f'{D}-{c}.png').convert('RGB')).astype(int);v=t[...,0]<<16|t[...,1]<<8|t[...,2];x=((v>>B)&(2**B-1))*64>>B;y=(v&(2**B-1))*64>>B
        L=(np.asarray(Image.open(f'{D}-{c}-lum.png').convert('RGB')).astype('f4')/255)**2*J['lum'][c];L=L.repeat(2,0).repeat(2,1);p=a[y,x];m=(v>>2*B)>0
        if c=='dessus':m&=p[...,3]>102
        o[m]=ton(lin(p[m][:,:3]/255.)*L[m])
    return Image.fromarray((o.reshape(h,2,w,2,3).mean((1,3))*255+.5).astype('uint8')),fin
if __name__=='__main__':
    i,fin=recompose(sys.argv[1],'brut' in sys.argv);i.save(sys.argv[2]);print(sys.argv[2],'bras fins' if fin else 'bras classiques')
