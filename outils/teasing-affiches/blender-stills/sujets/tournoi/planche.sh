N="$1"; bash lancer.sh banc.py essais/banc.log $N; grep -aE "PRISE|CROISE|Error|line |EQUIPE" essais/banc.log | cut -c1-500
python - "$N" <<'P'
from PIL import Image;import sys
n=sys.argv[1].split(','); im=Image.new('RGB',(len(n)*480,960))
for i,k in enumerate(n):
    for j,v in enumerate(('face','cote')): im.paste(Image.open(f'essais/banc_{k}_{v}.png').convert('RGB').resize((480,480)),(i*480,j*480))
im.save('essais/banc.jpg',quality=90)
P
