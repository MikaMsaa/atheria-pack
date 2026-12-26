# Icônes 32 px des deux-roues, à partir du rendu Blender (vue « icone »). Usage : icones.py <rendu.py> <assets> <dossier temporaire>
import subprocess, sys
from PIL import Image
from deux_roues_json import VEHICULES, PIECES
rendu, assets, tmp = sys.argv[1:4]
for n, d in {**VEHICULES, **PIECES}.items():
    for s in (e['subName'] for e in d['definitions']):
        subprocess.run([sys.executable, rendu, assets, f'atheriavh:{n}' + (f':{s}' if s else ''), f'{tmp}/{n}{s}', 'icone'], capture_output=True, check=True)
        i = Image.open(f'{tmp}/{n}{s}_icone.png').convert('RGBA'); i = i.crop(i.getbbox()); c = max(i.size)
        q = Image.new('RGBA', (c, c)); q.paste(i, ((c - i.width) // 2, (c - i.height) // 2)); q.resize((32, 32), Image.LANCZOS).save(f'icones/{n}{s}.png')
