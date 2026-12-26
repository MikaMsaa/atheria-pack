#!/bin/sh
# nouveau.sh modele variante : régénère et rend 4 vues dans o/n_<modele>_planche.png
cd /home/user/vh-gen && python3 $1.py /home/user/y/assets/atheriavh || exit 1
cd /home/user/rendu && python3 rendu.py /home/user/y/assets atheriavh:$1:$2 o/n_$1 ext,arr,int,coupe > o/n_$1.log 2>&1
grep -A4 Traceback o/n_$1.log
python3 -c "
from PIL import Image
ims=[Image.open(f'/home/user/rendu/o/n_$1_{v}.png') for v in ('ext','arr','int','coupe')]
c=Image.new('RGB',(1800,1120))
for k,i in enumerate(ims): c.paste(i,((k%2)*900,(k//2)*560))
c.save('/home/user/rendu/o/n_$1_planche.png')"
