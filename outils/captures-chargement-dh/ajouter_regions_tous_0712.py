# 07/12 evening (« Lumiere du jeu » boards, every exterior shot): the capture world trailer-ciel-0712 (Atheria-test-accueil) only
# holds the regions around Mamoudzou. This adds, from the definitive freeze copy trailer/copies/carte-gel-definitif-20261201,
# the region (and entities) files that the cameras of serie_ciel_tous_0712.json need: every region within 300 m of a camera
# and of the point 300 m ahead of it. Never overwrites a file already in the world (copy only, nothing deleted).
import json, math, os, shutil, sys
R = r'C:\Users\El-Afdal\Desktop\Atheria Zombie Edition'
O = os.path.join(R, 'outils', 'captures-chargement-dh')
SRC = os.path.join(R, 'trailer', 'copies', 'carte-gel-definitif-20261201')
W = os.path.join(R, 'instances', 'Atheria-test-accueil', 'minecraft', 'saves', 'trailer-ciel-0712')
RAY = 300
serie = json.load(open(os.path.join(O, 'serie_ciel_tous_0712.json'), encoding='utf-8'))
want = set()
for p in serie:
    yaw = math.radians(p['yaw']); dx, dz = -math.sin(yaw), math.cos(yaw)
    for cx, cz in ((p['x'], p['z']), (p['x'] + 300 * dx, p['z'] + 300 * dz)):
        for rx in range(int(cx - RAY) >> 9, (int(cx + RAY) >> 9) + 1):
            for rz in range(int(cz - RAY) >> 9, (int(cz + RAY) >> 9) + 1):
                x0, x1, z0, z1 = rx * 512, rx * 512 + 511, rz * 512, rz * 512 + 511
                ddx = max(x0 - cx, 0, cx - x1); ddz = max(z0 - cz, 0, cz - z1)
                if ddx * ddx + ddz * ddz <= RAY * RAY: want.add((rx, rz))
todo, absent, tot = [], [], 0
for rx, rz in sorted(want):
    n = 'r.%d.%d.mca' % (rx, rz)
    for sub in ('region', 'entities'):
        s, d = os.path.join(SRC, sub, n), os.path.join(W, sub, n)
        if os.path.exists(d): continue
        if not os.path.exists(s):
            if sub == 'region': absent.append(n)
            continue
        todo.append((s, d)); tot += os.path.getsize(s)
print('REGIONS voulues %d, a copier %d fichiers, %.0f Mo, absentes de la copie de gel : %s' % (len(want), len(todo), tot / 1e6, ' '.join(absent) or 'aucune'))
if '--essai' in sys.argv: raise SystemExit
for s, d in todo:
    os.makedirs(os.path.dirname(d), exist_ok=True); shutil.copy2(s, d)
print('REGIONS copiees %d (%.0f Mo)' % (len(todo), tot / 1e6))
