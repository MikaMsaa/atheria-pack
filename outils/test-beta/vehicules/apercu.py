# Apercu hors jeu de la vue du conducteur d'un vehicule atheriavh (petit rendu logiciel, faces vues de face seulement,
# comme le jeu). Sert a regler les interieurs sans lancer Minecraft ; le controle final se fait en jeu.
# Usage : python apercu.py dossier_pack vehicule variante sortie.png [tangage] [lacet] [oeil_dy]
import sys, os, io, json, math
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ouvrir_cabines as oc

def rendu(pack, nom, var, tang=0.0, lacet=0.0, L=640, H=360, fov=70.0, oeil=None, k=0.93):
    objs = oc.lire(os.path.join(pack, 'assets/atheriavh/objmodels/vehicles/%s.obj' % nom))
    tex = np.asarray(Image.open(os.path.join(pack, 'assets/atheriavh/textures/vehicles/%s_%s.png' % (nom, var))).convert('RGBA')).astype(np.float32)
    TH, TW = tex.shape[:2]
    j = json.load(io.open(os.path.join(pack, 'assets/atheriavh/jsondefs/vehicles/%s.json' % nom), encoding='utf-8'))
    if oeil is None:
        s = [p for p in j['parts'] if p.get('isController')][0]; ps = s.get('playerScale', [1, 1, 1])[1]
        oeil = (s['pos'][0], s['pos'][1] + k * (ps if ps != 1 else 1), s['pos'][2])
    img = np.zeros((H, L, 3), np.float32); img[:] = (150, 185, 225)
    hor = H // 2 + int(math.tan(math.radians(tang)) * (H / 2) / math.tan(math.radians(fov / 2)))
    img[max(0, min(H, hor)):] = (96, 112, 84)
    zb = np.full((H, L), 1e9, np.float32)
    f = (H / 2) / math.tan(math.radians(fov / 2))
    ct, st = math.cos(math.radians(tang)), math.sin(math.radians(tang)); cl, sl = math.cos(math.radians(lacet)), math.sin(math.radians(lacet))
    def cam(v):
        x, y, z = v[0] - oeil[0], v[1] - oeil[1], v[2] - oeil[2]
        x, z = x * cl - z * sl, x * sl + z * cl          # lacet (positif = vers la gauche, x+)
        y, z = y * ct + z * st, -y * st + z * ct         # tangage (positif = vers le bas)
        return (-x, y, z)                                # ecran : droite = -x
    lum = np.array([0.35, 0.8, 0.5]); lum /= np.linalg.norm(lum)
    for o in objs:
        verre = o[0].startswith('window')
        for fa in o[1]:
            P = [cam(v) for v in fa['v']]; T = fa['t']
            # face vue de dos : ignoree
            a, b, c = np.array(P[0]), np.array(P[1]), np.array(P[2]); n = np.cross(b - a, c - b)
            if np.dot(n, a) <= 0: continue   # (x est inverse a l'ecran : le sens de parcours aussi)
            # decoupe au plan proche
            zn = 0.03; Q = []
            for i in range(len(P)):
                p, q = P[i], P[(i + 1) % len(P)]; tp, tq = T[i], T[(i + 1) % len(P)]
                if p[2] >= zn: Q.append((p, tp))
                if (p[2] >= zn) != (q[2] >= zn):
                    u = (zn - p[2]) / (q[2] - p[2]); Q.append((tuple(p[k2] + (q[k2] - p[k2]) * u for k2 in range(3)), tuple(tp[k2] + (tq[k2] - tp[k2]) * u for k2 in range(2))))
            if len(Q) < 3: continue
            nn = np.array(fa['n']); ombre = 0.62 + 0.38 * abs(float(np.dot(nn, lum)))
            S = [(L / 2 + f * p[0] / p[2], H / 2 - f * p[1] / p[2], 1 / p[2], t[0] / p[2], t[1] / p[2]) for p, t in Q]
            for i in range(1, len(S) - 1):
                tri = np.array([S[0], S[i], S[i + 1]])
                x0 = max(0, int(math.floor(tri[:, 0].min()))); x1 = min(L - 1, int(math.ceil(tri[:, 0].max())))
                y0 = max(0, int(math.floor(tri[:, 1].min()))); y1 = min(H - 1, int(math.ceil(tri[:, 1].max())))
                if x0 > x1 or y0 > y1: continue
                xs, ys = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
                (ax, ay), (bx, by), (cx, cy) = tri[0, :2], tri[1, :2], tri[2, :2]
                d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
                if abs(d) < 1e-9: continue
                w0 = ((by - cy) * (xs - cx) + (cx - bx) * (ys - cy)) / d; w1 = ((cy - ay) * (xs - cx) + (ax - cx) * (ys - cy)) / d; w2 = 1 - w0 - w1
                m = (w0 >= -1e-6) & (w1 >= -1e-6) & (w2 >= -1e-6)
                iz = w0 * tri[0, 2] + w1 * tri[1, 2] + w2 * tri[2, 2]; z = 1 / np.maximum(iz, 1e-9)
                sub = zb[y0:y1 + 1, x0:x1 + 1]; m &= z < sub
                if not m.any(): continue
                u = (w0 * tri[0, 3] + w1 * tri[1, 3] + w2 * tri[2, 3]) * z; v = (w0 * tri[0, 4] + w1 * tri[1, 4] + w2 * tri[2, 4]) * z
                tx = np.clip((u * TW).astype(int), 0, TW - 1); ty = np.clip(((1 - v) * TH).astype(int), 0, TH - 1)
                col = tex[ty, tx]
                reg = img[y0:y1 + 1, x0:x1 + 1]
                if verre:
                    reg[m] = reg[m] * 0.82 + np.array([120, 150, 170]) * 0.18   # vitre : teinte legere, n'ecrit pas la profondeur
                else:
                    op = m & (col[..., 3] > 10)
                    reg[op] = col[..., :3][op] * ombre; sub[op] = z[op]
    return Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))

if __name__ == '__main__':
    pack, nom, var, sortie = sys.argv[1:5]
    tang = float(sys.argv[5]) if len(sys.argv) > 5 else 0.0; lac = float(sys.argv[6]) if len(sys.argv) > 6 else 0.0
    rendu(pack, nom, var, tang, lac).save(sortie)
