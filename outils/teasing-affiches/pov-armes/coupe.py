# coupe.py : lit un volume (copie du monde, lecture seule) -> npy d'objets [z,x,y]
import sys,numpy as np
A=sys.argv[1:]; D='../../atheria-ile-mod/scripts-test/'; src=open(D+'comparer_chunks.py').read()
src=src.split('import re as _re')[0].replace("os.path.dirname(os.path.abspath(__file__))","r'"+D+"'"); sys.argv=['x','.','0/0']; exec(src)
M='../../../instances/Atheria-test-accueil/minecraft/saves/captures-chargement-dh'
def volume(x0,x1,z0,z1,y0,y1):
    G=np.full((z1-z0,x1-x0,y1-y0),'air',object)
    for cx in range(x0>>4,(x1-1>>4)+1):
        for cz in range(z0>>4,(z1-1>>4)+1):
            r=lire(M,cx,cz)
            if not r: continue
            for yy in range(y0,y1):
                b=r[1].get(yy>>4)
                if not b: continue
                for lz in range(16):
                    for lx in range(16):
                        X,Z=cx*16+lx,cz*16+lz
                        if x0<=X<x1 and z0<=Z<z1: G[Z-z0,X-x0,yy-y0]=b[(yy&15)*256+lz*16+lx].split('[')[0].split(':')[-1]
    return G
if __name__=='__main__':
    x0,x1,z0,z1=2850,2965,-1252,-1190; G=volume(x0,x1,z0,z1,48,96); np.save(A[0],G)
    for X in (2858,2870,2885,2900,2915,2930,2945,2952):
        print('--- x',X)
        for Z in range(-1250,-1226):
            c=G[Z-z0,X-x0]; s=[(48+k,n) for k,n in enumerate(c) if n!='air']; top=[p for p in s if p[0]>=60]; print(Z,[(y,n) for y,n in top if y>=65][:7], 'bas',[p for p in s if p[0]<65][-1:] )
