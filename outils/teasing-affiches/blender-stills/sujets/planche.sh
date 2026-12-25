#!/bin/bash
# planche.sh <dossier/sous-dossier> <prefixe> : 2 horizontales + 2 verticales
python - "$1" "$2" <<'P'
import sys,glob
from PIL import Image
d,p=sys.argv[1:]; H=sorted(f for f in glob.glob(f'{d}/{p}*.png') if '16x9' in f and '8bits' not in f and '239' not in f); V=sorted(f for f in glob.glob(f'{d}/{p}*.png') if '9x16' in f and '8bits' not in f)
o=lambda f: Image.open(f).convert('RGB') if Image.open(f).mode!='I;16' else Image.open(f)
S=Image.new('RGB',(1760,1000))
for i,f in enumerate(H[:2]): S.paste(o(f).resize((889,500)),(0,i*500))
for i,f in enumerate(V[:2]): S.paste(o(f).resize((434,772)),(892+i*436,0))
S.save(f'{d}/planche.jpg',quality=88)
P
