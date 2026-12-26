#!/bin/sh
# planche.sh pack:veh:var nom vues
python3 /home/user/rendu/rendu.py /home/user/x/assets "$1" /home/user/rendu/o/$2 ${3:-ext,int,coupe} >/dev/null 2>&1
python3 -c "
import sys
from PIL import Image
ims=[Image.open(f'/home/user/rendu/o/$2_{v}.png') for v in '${3:-ext,int,coupe}'.split(',')]
W=sum(i.width for i in ims); c=Image.new('RGB',(W,ims[0].height)); x=0
for i in ims: c.paste(i,(x,0)); x+=i.width
c.save('/home/user/rendu/o/$2_planche.png')"
