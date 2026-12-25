import sys,glob
from PIL import Image,ImageDraw
idf,pas,out=sys.argv[1],int(sys.argv[2]),sys.argv[3]; deb=int(sys.argv[4]) if len(sys.argv)>4 else 0; fin=int(sys.argv[5]) if len(sys.argv)>5 else 99999
import os
L=[f for d in('sortie','../../../instances/Atheria-test-accueil/minecraft/screenshots') for f in glob.glob(f'{d}/vid_{idf}_*.png')]; L={int(f[-9:-4]):f for f in L}
K=[k for k in sorted(L) if deb<=k<=fin and (k-deb)%pas==0]; c=6; w,h=384,216; W=Image.new('RGB',(c*w,-(-len(K)//c)*h))
for i,k in enumerate(K):
    try: im=Image.open(L[k]).convert('RGB').resize((w,h))
    except Exception: continue
    ImageDraw.Draw(im).text((4,4),str(k),fill='yellow'); W.paste(im,(i%c*w,i//c*h))
W.save(out); print(len(K),len(L))
