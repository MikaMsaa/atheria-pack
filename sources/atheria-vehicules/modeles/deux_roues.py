# Outils communs aux deux-roues Atheria : axe de direction incliné, guidon, roue. Mêmes repères que fab.py.
import math, os, sys
from fab import Modele, Atlas, sub, add, mul, norm
from moto_trail import tige, ligne
C, CD, CB = 'carrosserie', 'carrosserie_dessus', 'carrosserie_bas'
VARIANTES = ('_rouge', '_bleu', '_blanc', '_vert', '_noir', '_sable', '_rouille', '_brulee')


class Axe:
    """Colonne de direction, de l'essieu avant à la tête de fourche."""
    def __init__(self, ess, tete):
        self.ess, self.tete = ess, tete; self.d = norm(sub(tete, ess))
    def __call__(self, t, x=0.0, av=0.0):
        p = add(self.ess, mul(self.d, t)); return (x, p[1] + av * -self.d[2], p[2] + av * self.d[1])


def rond(m, obj, p, axe, r, l, cote, bout, n=10): m.prisme(obj, p, axe, r, l, n, cote, bout)


def roue_pneu(m, O, R, larg, jante, n=16, crampons=False):
    """Pneu à profil arrondi (trois couronnes) et jante."""
    m.tore(O, (0, 0, 0), (1, 0, 0), R - larg * 0.32, larg * 0.62, n, 'pneu')
    for x in (-larg * 0.30, larg * 0.30): m.tore(O, (x, 0, 0), (1, 0, 0), R - larg * 0.52, larg * 0.40, n, 'pneu')
    m.tore(O, (0, 0, 0), (1, 0, 0), R - larg * 0.92, larg * 0.42, n, jante)
    if crampons:
        for k in range(n):
            t = 2 * math.pi * (k + 0.5) / n; c, s = math.cos(t), math.sin(t); w = R * 0.045
            m.hexa(O, [(x, r_ * c - u * s, r_ * s + u * c) for r_ in (R - 0.012, R + 0.004) for x, u in ((-larg * .3, -w), (larg * .3, -w), (larg * .3, w), (-larg * .3, w))], 'pneu')


def rayons(m, O, r0, r1, x, n, tuile='chrome', ep=0.003, dt=0.45):
    for k in range(n):
        t = 2 * math.pi * k / n; d = dt if k % 2 else -dt; e = x if k % 4 < 2 else -x
        tige(m, O, (e, r0 * math.cos(t), r0 * math.sin(t)), (0, r1 * math.cos(t + d), r1 * math.sin(t + d)), ep, tuile, 3)


def batons(m, O, r0, r1, n, ep, tuile):
    """Roue coulée : n branches."""
    for k in range(n):
        t = 2 * math.pi * k / n; c, s = math.cos(t), math.sin(t)
        m.hexa(O, [(x, r * c - w * s, r * s + w * c) for r, u in ((r0, 0.030), (r1, 0.018)) for x, w in ((-ep, -u), (ep, -u), (ep, u), (-ep, u))], tuile)


def retro(m, F, s, p, h=0.12, dx=0.06, l=0.05):
    tige(m, F, p, (p[0] + s * dx, p[1] + h, p[2] + 0.02), 0.006, 'noir', 4)
    x = p[0] + s * dx
    m.boite(F, x - l, x + l, p[1] + h - 0.01, p[1] + h + 0.055, p[2] + 0.005, p[2] + 0.025, {'*': 'noir', 'zn': 'retro'})


def cadran(m, F, p, l, inc=0.5, h=0.045, obj='&compteurs'):
    """Boîtier de compteur incliné vers le pilote, cadran lumineux dessus. p = milieu du boîtier."""
    x, y, z = p; dy, dz = h * inc * 2, h * 1.3
    b = [(-l, y - 0.03, z - dz / 2), (l, y - 0.03, z - dz / 2), (l, y - 0.03, z + dz / 2 + 0.02), (-l, y - 0.03, z + dz / 2 + 0.02),
         (-l, y, z - dz / 2), (l, y, z - dz / 2), (l, y + dy, z + dz / 2), (-l, y + dy, z + dz / 2)]
    m.hexa(F, b, 'plastique')
    n = norm((0, dz, -dy)); i = l * 0.88
    bas, haut = (y + dy * 0.08, z - dz * 0.42), (y + dy * 0.92, z + dz * 0.42)
    m.hexa(obj, [add(q, mul(n, k)) for k in (0.001, 0.003) for q in ((-i, *bas), (i, *bas), (i, *haut), (-i, *haut))], {'yp': 'compteurs'})


def ecrire(sys_, corps, pieces, out):
    from peint import peindre
    for d in ('objmodels/vehicles', 'objmodels/parts', 'textures/vehicles', 'textures/parts'): os.makedirs(f'{out}/{d}', exist_ok=True)
    m, a = corps(); n = [m.ecrire(f'{out}/objmodels/vehicles/{sys_}.obj')]
    for v in VARIANTES: peindre(a, v, f'{out}/textures/vehicles/{sys_}{v}.png')
    for nom, f in pieces:
        m, a = f(); n.append(m.ecrire(f'{out}/objmodels/parts/{nom}.obj')); peindre(a, '_gris', f'{out}/textures/parts/{nom}.png')
    print('faces', sys_, n)
