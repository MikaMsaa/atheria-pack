# planche2.py <prefixe> <sous> <sortie> id:images ... : 8 vignettes par prise, regulierement espacees
import sys,os
from PIL import Image,ImageDraw
pre,S,out=sys.argv[1],int(sys.argv[2]),sys.argv[3]; L=[a.split(':') for a in sys.argv[4:]]; W,H=400,225
im=Image.new('RGB',(W*4,H*2*len(L)))
for r,(i,fs) in enumerate(L):
    fs=[int(x) for x in fs.split(',')]; 
    if len(fs)==1: fs=[round(2+k*(fs[0]-4)/7) for k in range(8)]
    for k,f in enumerate(fs):
        p=f'sortie/vid_{pre}_{i}_%05d.png'%(f*S)
        if os.path.exists(p): im.paste(Image.open(p).convert('RGB').resize((W,H)),((k%4)*W,(r*2+k//4)*H)); ImageDraw.Draw(im).text(((k%4)*W+4,(r*2+k//4)*H+3),f'{i} {f}',fill='yellow')
im.save(out,quality=88)
