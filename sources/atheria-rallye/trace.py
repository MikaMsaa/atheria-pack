# Trace du rallye sur la vraie carte : largeur libre, marches, epaves, plafonds.
# Usage : python3 -I trace.py HAUTEUR_LIBRE(3|4) SORTIE.json
import sys, os, json, math, heapq, pickle, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import monde

HREQ = int(sys.argv[1]) if len(sys.argv) > 1 else 3
SORTIE = sys.argv[2] if len(sys.argv) > 2 else '/home/user/banc/rallye/trace.json'
ys, bl, cl, noms = monde.charger()
NZ, NX = monde.NZ, monde.NX
X0, Z0 = monde.X0, monde.Z0

# Ouvertures faites par le script de la course (barrages retirés le temps de l'épreuve) : x1, z1, x2, z2, niveau de la chaussée
# 1 : poste de contrôle de la RN1 ; 2 et 3 : barrage du péage de Bacar (deux murs en chicane) et barrière levée de la voie
OUVERTURES = [(2546, -1866, 2557, -1822, 66), (1601, -50, 1605, -31, 68), (1612, -44, 1612, -44, 68)]
_asph = noms.index('minecraft:black_concrete')
for (ox1, oz1, ox2, oz2, oy) in OUVERTURES:
    zs, xs = slice(oz1 - Z0, oz2 - Z0 + 1), slice(ox1 - X0, ox2 - X0 + 1)
    haut = ys[0, zs, xs] > oy          # seulement ce qui dépasse de la chaussée : le reste n'est pas touché
    ys[0, zs, xs][haut] = oy; bl[0, zs, xs][haut] = _asph; cl[0, zs, xs][haut] = 8

ASPH = set(i for i, n in enumerate(noms) if n in ('minecraft:black_concrete', 'minecraft:black_concrete_powder',
        'minecraft:gray_concrete_powder', 'minecraft:light_gray_concrete_powder', 'minecraft:gray_concrete',
        'minecraft:white_concrete', 'minecraft:yellow_concrete', 'minecraft:white_concrete_powder'))
estA = np.isin(bl, list(ASPH))

# Vegetation basse prise pour un obstacle par surfaces.py (buissons) : la surface utile est dessous. On corrige ici :
# une "surface" dont le bloc est un buisson est ignoree (le sol dessous a ete vu avec une hauteur libre fausse, tant pis : hors route).

# --- Epaves : empreinte au sol de chaque vehicule MTS ---
DIM = {'berline': (1.8, 4.3), 'pickup': (1.9, 5.0), 'fourgon': (2.0, 5.1), 'ambulance': (2.3, 6.0), 'camion': (2.5, 7.4), 'bus': (2.5, 11.9)}
bloque = np.zeros((NZ, NX), bool); by = np.full((NZ, NX), -999, np.int16)
veh = pickle.load(open('/home/user/banc/rallye/veh.pkl', 'rb'))
nveh = 0
for e in veh:
    if e.get('entityid') != 'EntityVehicleF_Physics': continue
    x, y, z = e['positionx'], e['positiony'], e['positionz']
    w, l = DIM.get(e.get('systemName'), (2.5, 6.5))
    a = math.radians(e.get('anglesy', 0.0))
    # axe long = Z local ; rotation autour de Y
    ca, sa = math.cos(a), math.sin(a)
    n = 0
    for i in range(-int(l * 2) - 1, int(l * 2) + 2):
        for j in range(-int(w * 2) - 1, int(w * 2) + 2):
            lz, lx = i * 0.25, j * 0.25
            if abs(lz) > l / 2 or abs(lx) > w / 2: continue
            gx = x + lx * ca + lz * sa; gz = z - lx * sa + lz * ca
            ix, iz = int(math.floor(gx)) - X0, int(math.floor(gz)) - Z0
            if 0 <= ix < NX and 0 <= iz < NZ:
                bloque[iz, ix] = True; by[iz, ix] = int(round(y))
    nveh += 1
print('vehicules poses', nveh, 'cases', int(bloque.sum()), flush=True)

ouvert = (ys > -999) & (cl >= HREQ)
for k in range(3):
    ouvert[k] &= ~(bloque & (np.abs(by.astype(int) - ys[k].astype(int)) <= 3))

def decale(a, dz, dx, vide):
    r = np.full_like(a, vide)
    zs = slice(max(dz, 0), NZ + min(dz, 0)); zd = slice(max(-dz, 0), NZ + min(-dz, 0))
    xs = slice(max(dx, 0), NX + min(dx, 0)); xd = slice(max(-dx, 0), NX + min(-dx, 0))
    r[zd, xd] = a[zs, xs]
    return r

# rfree[k] = plus grand rayon (0..3) tel que tout le carre (2r+1) autour est roulable au meme niveau (+-r)
rfree = np.zeros((3, NZ, NX), np.int8)
ok_prec = ouvert.copy()
for r in (1, 2, 3):
    ok = ok_prec.copy()
    for dz in range(-r, r + 1):
        for dx in range(-r, r + 1):
            if max(abs(dz), abs(dx)) != r: continue
            ysd = [decale(ys[k2], dz, dx, -999) for k2 in range(3)]; ouvd = [decale(ouvert[k2], dz, dx, False) for k2 in range(3)]
            for k in range(3):
                t = np.zeros((NZ, NX), bool)
                for k2 in range(3):
                    t |= ouvd[k2] & (np.abs(ysd[k2].astype(np.int32) - ys[k].astype(np.int32)) <= r)
                ok[k] &= t
    rfree[ok] = r; ok_prec = ok
    print('rayon', r, int(ok.sum()), flush=True)

pres = np.zeros((NZ, NX), bool)                      # zone d'interet : a moins de 10 cases d'un bloc de chaussee
A2 = estA.any(axis=0)
pres = A2.copy()
for _ in range(10):
    p = pres.copy(); p[1:] |= pres[:-1]; p[:-1] |= pres[1:]; p[:, 1:] |= pres[:, :-1]; p[:, :-1] |= pres[:, 1:]; pres = p

def proche(x, z, rmin=1, rayon=60):
    ix, iz = x - X0, z - Z0; best = None
    for dz in range(-rayon, rayon + 1):
        for dx in range(-rayon, rayon + 1):
            for k in range(3):
                jz, jx = iz + dz, ix + dx
                if 0 <= jz < NZ and 0 <= jx < NX and rfree[k, jz, jx] >= rmin and estA[k, jz, jx]:
                    d = dz * dz + dx * dx
                    if best is None or d < best[0]: best = (d, k, jz, jx)
    return best

VOIS = [(-1, 0, 1.0), (1, 0, 1.0), (0, -1, 1.0), (0, 1, 1.0), (-1, -1, 1.4142), (-1, 1, 1.4142), (1, -1, 1.4142), (1, 1, 1.4142)]
def chemin(a, b, rmin):
    """Dijkstra de a vers b sur les noeuds de rayon libre >= rmin. Cout : prefere l'asphalte et les voies larges."""
    dist = {a: 0.0}; prec = {}; tas = [(0.0, a)]
    while tas:
        d, n = heapq.heappop(tas)
        if n == b: break
        if d > dist.get(n, 1e18): continue
        k, z, x = n; y = int(ys[k, z, x])
        for dz, dx, c in VOIS:
            z2, x2 = z + dz, x + dx
            if not (0 <= z2 < NZ and 0 <= x2 < NX) or not pres[z2, x2]: continue
            for k2 in range(3):
                r2 = rfree[k2, z2, x2]
                # rayon 2 : un passage de 3 blocs reste permis (voies du péage), mais coûte cher : pris seulement s'il le faut
                if r2 < rmin and not (rmin == 2 and r2 == 1): continue
                if abs(int(ys[k2, z2, x2]) - y) > 1: continue
                cout = c * (1.0 + (0.0 if estA[k2, z2, x2] else 6.0) + (3 - r2) * 0.8 + (4.0 if r2 < rmin else 0.0))
                nd = d + cout; m = (k2, z2, x2)
                if nd < dist.get(m, 1e18):
                    dist[m] = nd; prec[m] = n; heapq.heappush(tas, (nd, m))
    if b not in dist: return None, len(dist)
    ch = [b]
    while ch[-1] != a: ch.append(prec[ch[-1]])
    return ch[::-1], len(dist)

def libre_vers(k, z, x, pz, px, maxi=9):
    """Nombre de cases roulables d'affilée depuis (z, x) dans la direction (pz, px), en suivant le niveau (marche <= 1)."""
    y = int(ys[k, z, x]); n = 0
    for t in range(1, maxi + 1):
        z2, x2 = int(round(z + pz * t)), int(round(x + px * t))
        if not (0 <= z2 < NZ and 0 <= x2 < NX): break
        ok = False
        for k2 in range(3):
            if ouvert[k2, z2, x2] and abs(int(ys[k2, z2, x2]) - y) <= 1:
                ok = True; y = int(ys[k2, z2, x2]); break
        if not ok: break
        n = t
    return n

def centrer(ch):
    """Ligne de course : chaque case du chemin décalée vers le milieu de la largeur libre, décalage lissé sur 9 cases."""
    n = len(ch); dec = [0.0] * n; perp = [(0.0, 0.0)] * n
    for i in range(n):
        a, b = ch[max(0, i - 4)], ch[min(n - 1, i + 4)]
        dz, dx = b[1] - a[1], b[2] - a[2]; l = math.hypot(dz, dx) or 1.0
        pz, px = dx / l, -dz / l                       # perpendiculaire
        perp[i] = (pz, px)
        k, z, x = ch[i]
        g = libre_vers(k, z, x, pz, px); d = libre_vers(k, z, x, -pz, -px)
        dec[i] = max(-4.0, min(4.0, (g - d) / 2.0))
    lis = []
    for i in range(n):
        seg = dec[max(0, i - 4):i + 5]; lis.append(sum(seg) / len(seg))
    out = []
    for i in range(n):
        k, z, x = ch[i]; pz, px = perp[i]
        out.append([round(x + X0 + 0.5 + px * lis[i], 1), int(ys[k, z, x]) + 1, round(z + Z0 + 0.5 + pz * lis[i], 1)])
    return out

POINTS = [('Porte du district de Longoni', 2487, -2940), ('Station Total', 2850, -620), ('Peage de Bacar', 1616, -46), ('Camp de la RN1', 1047, -40), ('Carrefour de Coconi', -1190, -925)]
res = {'hauteur_libre': HREQ, 'troncons': []}
for rmin in (1, 2, 3):
    tout = []; ok_tout = True
    for (na, xa, za), (nb, xb, zb) in zip(POINTS, POINTS[1:]):
        pa, pb = proche(xa, za, min(rmin, 1) if rmin == 2 else rmin), proche(xb, zb, min(rmin, 1) if rmin == 2 else rmin)
        if not pa or not pb:
            print('rayon', rmin, na, '->', nb, 'point introuvable', pa, pb, flush=True); ok_tout = False; break
        ch, vus = chemin(pa[1:], pb[1:], rmin)
        if ch is None:
            print('rayon', rmin, na, '->', nb, 'PAS DE CHEMIN (noeuds atteints', vus, ')', flush=True); ok_tout = False; break
        ch = [(k, z, x) for k, z, x in ch]
        lon = sum(math.hypot(ch[i + 1][1] - ch[i][1], ch[i + 1][2] - ch[i][2]) for i in range(len(ch) - 1))
        hors = sum(1 for n in ch if not estA[n])
        print('rayon', rmin, na, '->', nb, 'longueur %.0f' % lon, 'cases hors asphalte', hors, flush=True)
        tout.append({'de': na, 'a': nb, 'longueur': lon, 'hors_asphalte': hors,
                     'points': [[int(x + X0), int(ys[k, z, x]) + 1, int(z + Z0), int(rfree[k, z, x]), int(cl[k, z, x]), noms[bl[k, z, x]]] for k, z, x in ch],
                     'centre': centrer(ch)})
    if ok_tout:
        res['rayon_%d' % rmin] = tout
json.dump(res, open(SORTIE, 'w'))
print('ecrit', SORTIE)
