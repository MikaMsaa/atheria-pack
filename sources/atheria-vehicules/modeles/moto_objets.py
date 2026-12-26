# Objets d'inventaire de la moto : icônes 32 px (rendus détourés), modèles d'objet, noms. Usage : moto_objets.py <assets>
import json, os, sys
from PIL import Image
from moto_trail import VARIANTES
from moto_json import vehicule, moteur, pneu
A = sys.argv[1]; P = f'{A}/atheriavh'; IC = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'icones')
noms = {}
for sys_, d in (('moto_trail', vehicule), ('moteur_mono', moteur), ('roue_trail', pneu)):
    gen = 'vehicles' if d is vehicule else 'parts'
    noms[f'atheriavh.{sys_}.description'] = d['general']['description']
    for e in d['definitions']:
        n = sys_ + e['subName']; noms[f'atheriavh.{n}.name'] = e['name']
        json.dump({'parent': 'mts:item/basic', 'textures': {'layer0': f'atheriavh:item/{n}'}}, open(f'{A}/mts/models/item/atheriavh.{n}.json', 'w'))
        src = f'{IC}/{n}.png'
        if os.path.exists(src):
            os.makedirs(f'{P}/textures/items/{gen}', exist_ok=True)
            for q in (f'{P}/textures/item/{n}.png', f'{P}/textures/items/{gen}/{n}.png'): Image.open(src).save(q)
for f in os.listdir(f'{P}/language'):
    q = f'{P}/language/{f}'; d = json.load(open(q, encoding='utf-8')); d['entries'].update(noms); json.dump(d, open(q, 'w'), indent=1)
