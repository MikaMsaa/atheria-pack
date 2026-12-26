# Petit atelier de modelage pour les véhicules Atheria (format OBJ de Immersive Vehicles).
# Repère MTS : x vers la gauche du véhicule, y en haut, z vers l'avant. 1 unité = 1 bloc.
import math

T = 32          # côté d'une tuile en pixels
ATLAS = 512     # côté de la texture
N = ATLAS // T  # tuiles par ligne


class Atlas:
    def __init__(self):
        self.pos = {}

    def tuile(self, nom):
        if nom not in self.pos:
            i = len(self.pos)
            assert i < N * N, 'atlas plein'
            self.pos[nom] = (i % N, i // N)
        return self.pos[nom]

    def uv(self, nom, u, v):
        # u, v dans 0..1 à l'intérieur de la tuile ; demi-pixel de marge contre les bavures
        if nom == '@verre':
            return u, v
        cx, cy = self.tuile(nom)
        m = 0.5 / ATLAS
        x0, x1 = cx * T / ATLAS + m, (cx + 1) * T / ATLAS - m
        y0, y1 = 1 - (cy + 1) * T / ATLAS + m, 1 - cy * T / ATLAS - m
        return x0 + (x1 - x0) * u, y0 + (y1 - y0) * v


def sub(a, b): return (a[0] - b[0], a[1] - b[1], a[2] - b[2])
def add(a, b): return (a[0] + b[0], a[1] + b[1], a[2] + b[2])
def mul(a, k): return (a[0] * k, a[1] * k, a[2] * k)
def dot(a, b): return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
def cross(a, b): return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])
def norm(a):
    l = math.sqrt(dot(a, a)) or 1
    return (a[0] / l, a[1] / l, a[2] / l)


# Faces d'un hexaèdre : sommets 0-3 en bas (x0z0, x1z0, x1z1, x0z1), 4-7 en haut, même ordre.
FACES = {'yn': (0, 1, 2, 3), 'yp': (4, 5, 6, 7), 'zn': (0, 1, 5, 4), 'zp': (3, 2, 6, 7),
         'xn': (0, 3, 7, 4), 'xp': (1, 2, 6, 5)}
# x0 < x1 : 'xn' est le côté x0 (droite du véhicule), 'xp' le côté x1 (gauche)


class Modele:
    def __init__(self, atlas):
        self.a = atlas
        self.objs = {}

    def quad(self, obj, pts, tuile, ctr):
        n = norm(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])))
        if dot(n, sub(mul(add(add(pts[0], pts[1]), add(pts[2], pts[3])), 0.25), ctr)) < 0:
            pts = pts[::-1]
            n = mul(n, -1)
        # repère de la tuile : « haut » = y monde, sauf face horizontale (haut = z, vers l'avant)
        up = (0, 1, 0) if abs(n[1]) < 0.7 else (0, 0, 1)
        r = norm(cross(up, n))
        up = cross(n, r)
        us = [dot(p, r) for p in pts]
        vs = [dot(p, up) for p in pts]
        u0, u1, v0, v1 = min(us), max(us), min(vs), max(vs)
        uvs = [self.a.uv(tuile, (u - u0) / ((u1 - u0) or 1), (v - v0) / ((v1 - v0) or 1)) for u, v in zip(us, vs)]
        self.objs.setdefault(obj, []).append((pts, uvs, n))

    def hexa(self, obj, c, tuiles, sauf=()):
        """c : 8 sommets. tuiles : nom ou dict {face: nom, '*': défaut}; face absente du dict sans '*' = pas de face."""
        ctr = mul(c[0], 0)
        for p in c: ctr = add(ctr, mul(p, 1 / 8))
        for f, idx in FACES.items():
            if f in sauf: continue
            t = tuiles if isinstance(tuiles, str) else tuiles.get(f, tuiles.get('*'))
            if not t: continue
            pts = [c[i] for i in idx]
            if len({tuple(round(x, 5) for x in p) for p in pts}) < 3: continue
            self.quad(obj, pts, t, ctr)

    def boite(self, obj, x0, x1, y0, y1, z0, z1, tuiles, sauf=(), tf=None):
        x0, x1 = min(x0, x1), max(x0, x1)
        c = [(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1), (x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1)]
        if tf: c = [tf(p) for p in c]
        self.hexa(obj, c, tuiles, sauf)

    def pente(self, obj, x0, x1, ya0, ya1, za, yb0, yb1, zb, tuiles, xb=None, sauf=()):
        """Plaque inclinée entre la section A (z=za, y ya0..ya1) et B (z=zb, y yb0..yb1); xb = largeur différente en B."""
        x0, x1 = min(x0, x1), max(x0, x1)
        bx0, bx1 = (x0, x1) if xb is None else (min(xb), max(xb))
        za, zb_ = za, zb
        c = [(x0, ya0, za), (x1, ya0, za), (bx1, yb0, zb), (bx0, yb0, zb), (x0, ya1, za), (x1, ya1, za), (bx1, yb1, zb), (bx0, yb1, zb)]
        self.hexa(obj, c, tuiles, sauf)

    def prisme(self, obj, centre, axe, rayon, longueur, n, tuile_cote, tuile_bout=None, depart=0.0):
        """Cylindre à n côtés le long d'axe (unitaire), centré sur centre."""
        axe = norm(axe)
        a = (1, 0, 0) if abs(axe[0]) < 0.9 else (0, 1, 0)
        e1 = norm(cross(axe, a)); e2 = cross(axe, e1)
        h = mul(axe, longueur / 2)
        ring = [add(add(mul(e1, rayon * math.cos(depart + 2 * math.pi * k / n)), mul(e2, rayon * math.sin(depart + 2 * math.pi * k / n))), centre) for k in range(n)]
        for k in range(n):
            p, q = ring[k], ring[(k + 1) % n]
            self.quad(obj, [sub(p, h), sub(q, h), add(q, h), add(p, h)], tuile_cote, centre)
        if tuile_bout:
            for s in (-1, 1):
                o = mul(h, s)
                cc = add(centre, o)
                for k in range(0, n, 2):  # éventail en quads
                    pts = [cc, add(ring[k], o), add(ring[(k + 1) % n], o), add(ring[(k + 2) % n], o)]
                    self.quad(obj, pts, tuile_bout, centre)

    def tore(self, obj, centre, axe, rayon, epais, n, tuile):
        """Couronne (volant) : n segments de section carrée."""
        axe = norm(axe)
        a = (1, 0, 0) if abs(axe[0]) < 0.9 else (0, 1, 0)
        e1 = norm(cross(axe, a)); e2 = cross(axe, e1)
        for k in range(n):
            t0, t1 = 2 * math.pi * k / n, 2 * math.pi * (k + 1) / n
            def P(t, dr, da):
                rr = rayon + dr
                return add(add(add(centre, mul(e1, rr * math.cos(t))), mul(e2, rr * math.sin(t))), mul(axe, da))
            e = epais / 2
            c = [P(t0, -e, -e), P(t0, e, -e), P(t1, e, -e), P(t1, -e, -e), P(t0, -e, e), P(t0, e, e), P(t1, e, e), P(t1, -e, e)]
            self.hexa(obj, c, tuile)

    def ecrire(self, chemin):
        out = ['# Modèle généré par vh-gen/fab.py (Atheria)']
        iv = ivn = 1
        for obj, qs in self.objs.items():
            out.append(f'o {obj}')
            for pts, uvs, n in qs:
                for p in pts: out.append('v %.4f %.4f %.4f' % p)
                for u in uvs: out.append('vt %.6f %.6f' % u)
                out.append('vn %.4f %.4f %.4f' % n)
                out.append('f ' + ' '.join(f'{iv + k}/{iv + k}/{ivn}' for k in range(len(pts))))
                iv += len(pts); ivn += 1
        open(chemin, 'w').write('\n'.join(out) + '\n')
        return sum(len(q) for q in self.objs.values())
