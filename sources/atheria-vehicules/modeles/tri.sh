#!/bin/sh
r=$1; n=$(echo $r | tr ':' '_')
[ -f o/tri/${n}_planche.png ] && exit 0
RES=small python3 /home/user/rendu/rendu.py /home/user/x/assets "$r" /home/user/rendu/o/tri/$n ext,int,coupe > o/tri/$n.log 2>&1
python3 -c "
from PIL import Image, ImageDraw
ims=[]
for v in ('ext','int','coupe'):
  try: ims.append(Image.open('o/tri/${n}_'+v+'.png'))
  except Exception: ims.append(Image.new('RGB',(560,350),'black'))
c=Image.new('RGB',(sum(i.width for i in ims),ims[0].height)); x=0
for i in ims: c.paste(i,(x,0)); x+=i.width
ImageDraw.Draw(c).text((6,4),'$r',fill='yellow')
c.save('o/tri/${n}_planche.png')"
