# Assemble les surfaces de toutes les regions en tableaux globaux.
import numpy as np, json, os, re
X0, Z0 = -3 * 512, -7 * 512          # coin nord-ouest
NX, NZ = 9 * 512, 8 * 512
def charger(dossier='/home/user/banc/rallye/surf'):
    cache = os.path.join(dossier, 'global.npz')
    if os.path.exists(cache):
        d = np.load(cache, allow_pickle=True)
        return d['ys'], d['bl'], d['cl'], list(d['noms'])
    ys = np.full((3, NZ, NX), -999, np.int16); bl = np.zeros((3, NZ, NX), np.uint16); cl = np.zeros((3, NZ, NX), np.uint8)
    noms = {'minecraft:air': 0}; liste = ['minecraft:air']
    for f in sorted(os.listdir(dossier)):
        m = re.match(r'r\.(-?\d+)\.(-?\d+)\.npz', f)
        if not m: continue
        rx, rz = int(m.group(1)), int(m.group(2))
        d = np.load(os.path.join(dossier, f)); loc = json.load(open(os.path.join(dossier, f[:-4] + '.json')))
        table = np.zeros(len(loc), np.uint16)
        for i, n in enumerate(loc):
            if n not in noms: noms[n] = len(liste); liste.append(n)
            table[i] = noms[n]
        ox, oz = rx * 512 - X0, rz * 512 - Z0
        ys[:, oz:oz + 512, ox:ox + 512] = d['ys']; bl[:, oz:oz + 512, ox:ox + 512] = table[d['bl']]; cl[:, oz:oz + 512, ox:ox + 512] = d['cl']
    np.savez(cache, ys=ys, bl=bl, cl=cl, noms=np.array(liste, dtype=object))
    return ys, bl, cl, liste
