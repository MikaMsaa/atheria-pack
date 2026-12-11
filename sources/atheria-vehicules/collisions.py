# Sépare les boîtes de collision des véhicules Atheria en deux groupes :
#  - les boîtes d'origine gardent les clics, les coups, les balles, les entités et les autres véhicules ;
#  - de nouvelles boîtes, relevées, servent seules aux collisions avec les blocs.
# But : une voiture monte une marche d'un bloc (les roues grimpent 1,5) au lieu de buter dessus avec le bas de caisse.
# Usage : python3 -I collisions.py JAR_ENTREE JAR_SORTIE [garde_au_sol] [version]
import json, sys, zipfile
src, dst = sys.argv[1], sys.argv[2]
GARDE = float(sys.argv[3]) if len(sys.argv) > 3 else 1.10
# Les modèles longs demandent plus : dans un creux d'un bloc plus court que le véhicule, le nez plonge avant que les
# roues arrière ne soient descendues, et il butait sur la remontée (bus arrêté au banc à la sortie de Longoni).
GARDES = {'ambulance': 1.30, 'camion': 1.60, 'bus': 1.60}
ROUES = {'mtsofficialpack:wheelmedium': 0.75, 'mtsofficialpack:wheellarge': 1.0}
zin = zipfile.ZipFile(src)
zout = zipfile.ZipFile(dst, 'w', zipfile.ZIP_DEFLATED)
for info in zin.infolist():
    data = zin.read(info.filename)
    if info.filename.startswith('assets/atheriavh/jsondefs/vehicles/') and info.filename.endswith('.json'):
        d = json.loads(data)
        haut_roue = max(ROUES[p['defaultPart']] for p in d['parts'] if 'ground_wheel' in p['types'])
        sol = -haut_roue / 2.0
        garde = GARDES.get(info.filename.split('/')[-1][:-5], GARDE)
        plancher = sol + garde
        anciens = [g for g in d['collisionGroups'] if 'block' not in g.get('collisionTypes', ['block'])] or d['collisionGroups'][:1]
        boites = [b for g in d['collisionGroups'][:1] for b in g['collisions']]
        blocs = []
        for b in boites:
            bas = b['pos'][1] - b['height'] / 2.0
            haut = b['pos'][1] + b['height'] / 2.0
            bas2 = max(bas, plancher)
            if haut - bas2 < 0.25:
                # capot ou coffre plus bas que la garde : une boîte fine juste au-dessus, pour buter sur un mur
                haut = bas2 + 0.25
            nb = dict(b)
            nb['pos'] = [b['pos'][0], round((haut + bas2) / 2.0, 3), b['pos'][2]]
            nb['height'] = round(haut - bas2, 3)
            blocs.append(nb)
        g0 = dict(d['collisionGroups'][0])
        g0['collisionTypes'] = ['entity', 'vehicle', 'attack', 'bullet', 'click']
        g0['collisions'] = boites
        d['collisionGroups'] = [g0, {'collisionTypes': ['block'], 'collisions': blocs}]
        data = json.dumps(d, indent=2).encode()
        print(info.filename.split('/')[-1], 'sol %.2f plancher %.2f' % (sol, plancher), 'boites', len(boites), '-> blocs', len(blocs),
              'z %.2f..%.2f' % (min(b['pos'][2] - b['width'] / 2 for b in blocs), max(b['pos'][2] + b['width'] / 2 for b in blocs)))
    if info.filename == 'META-INF/neoforge.mods.toml' and len(sys.argv) > 4:
        import re
        data = re.sub(rb'(modId="atheriavh"\s*\nversion=")[^"]*(")', lambda m: m.group(1) + sys.argv[4].encode() + m.group(2), data)
    zout.writestr(info, data)
zout.close()
