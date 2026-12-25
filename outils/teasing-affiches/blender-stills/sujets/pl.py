import sys,glob
from PIL import Image
I=[Image.open(f).convert('RGB') for a in sys.argv[2:] for f in sorted(glob.glob(a))]; I=[i.resize((int(i.width*700/i.height),700)) for i in I]; S=Image.new('RGB',(2500,1410*max(1,-(-len(I)//4)))); x=y=0
for i in I:
    if x+i.width>2500: x=0;y+=705
    S.paste(i,(x,y)); x+=i.width+4
S.crop((0,0,2500,y+705)).save(sys.argv[1],quality=88)
