# Cabines des vehicules Atheria (pack MTS atheriavh) : interieur complet, sur le modele des vehicules officiels du mod
# (planche de bord, compteurs, volant qui tourne, aerateurs, radio, boite a gants, garnitures de portes, pavillon, montants,
# retroviseur, console, levier). Les modeles d'origine sont des boites vues de dehors seulement : de l'interieur le jeu
# n'affiche pas l'envers des faces, donc le conducteur ne voyait qu'une dalle unie (retour de Mika du 05/12).
# Usage : python interieurs.py dossier_pack_entree dossier_pack_sortie
#   (dossier = racine du jar extrait, avec assets/atheriavh/...)
import sys, os, io, json, math, glob, random, shutil
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ouvrir_cabines as oc

ATLAS = 512   # largeur ajoutee a droite de chaque texture pour les motifs de l'interieur

# ---------- motifs (dessines en pixels, style du jeu) ----------
MOTIFS = {}   # nom -> (x, y, l, h) dans l'atlas

def bruit(im, x0, y0, l, h, base, amp, graine):
    r = random.Random(graine)
    for y in range(h):
        for x in range(l):
            d = r.randint(-amp, amp)
            im.putpixel((x0 + x, y0 + y), tuple(max(0, min(255, c + d)) for c in base) + (255,))

def rect(im, x0, y0, l, h, c):
    for y in range(h):
        for x in range(l):
            im.putpixel((x0 + x, y0 + y), tuple(c) + (255,))

def cadran(im, cx, cy, r, aiguille):
    for y in range(-r, r + 1):
        for x in range(-r, r + 1):
            d = math.hypot(x, y)
            if d <= r + 0.3: im.putpixel((cx + x, cy + y), (190, 192, 196, 255) if d > r - 0.9 else (30, 31, 36, 255))
    for k in range(9):
        a = math.radians(225 - k * 33.75); x = cx + round((r - 2) * math.cos(a)); y = cy - round((r - 2) * math.sin(a))
        im.putpixel((x, y), (235, 235, 225, 255) if k < 7 else (220, 60, 50, 255))
    a = math.radians(aiguille)
    for t in range(0, r - 1):
        im.putpixel((cx + round(t * math.cos(a)), cy - round(t * math.sin(a))), (235, 80, 40, 255))
    im.putpixel((cx, cy), (200, 200, 200, 255))

def dessiner_atlas():
    im = Image.new('RGBA', (ATLAS, 64), (0, 0, 0, 0))
    def m(nom, x, y, l, h): MOTIFS[nom] = (x, y, l, h)
    m('plast', 0, 0, 16, 16); bruit(im, 0, 0, 16, 16, (62, 64, 70), 3, 1)
    m('garn', 16, 0, 16, 16)
    bruit(im, 16, 0, 16, 9, (92, 94, 98), 2, 2); rect(im, 16, 9, 16, 1, (58, 60, 64)); bruit(im, 16, 10, 16, 6, (66, 68, 72), 2, 3)
    rect(im, 16, 0, 16, 1, (52, 54, 58))
    m('pavillon', 32, 0, 16, 16); bruit(im, 32, 0, 16, 16, (128, 128, 124), 2, 4)
    m('sol', 48, 0, 16, 16); bruit(im, 48, 0, 16, 16, (30, 30, 33), 3, 5)
    m('montant', 64, 0, 8, 16); bruit(im, 64, 0, 8, 16, (74, 76, 80), 2, 6)
    m('volant', 72, 0, 8, 8); bruit(im, 72, 0, 8, 8, (44, 44, 49), 3, 7)
    m('moyeu', 72, 8, 8, 8); bruit(im, 72, 8, 8, 8, (58, 58, 64), 2, 8); rect(im, 75, 11, 2, 2, (170, 172, 176))
    m('retro', 80, 0, 16, 8)
    for y in range(8):
        for x in range(16):
            bord = x in (0, 15) or y in (0, 7)
            im.putpixel((80 + x, y), (24, 24, 27, 255) if bord else (120 + x * 3, 140 + x * 3, 158 + x * 2, 255))
    m('face', 96, 0, 16, 16); bruit(im, 96, 0, 16, 16, (76, 78, 85), 2, 9); rect(im, 96, 0, 16, 1, (100, 102, 110)); rect(im, 96, 15, 16, 1, (30, 31, 34))
    # combine : fond noir, deux cadrans, ecran et temoins
    m('combine', 112, 0, 48, 16); rect(im, 112, 0, 48, 16, (52, 54, 60)); rect(im, 113, 1, 46, 14, (20, 21, 25))
    cadran(im, 122, 8, 6, 200); cadran(im, 149, 8, 6, 160)
    rect(im, 131, 4, 9, 5, (20, 46, 36)); rect(im, 132, 5, 3, 1, (120, 230, 150)); rect(im, 136, 5, 3, 1, (120, 230, 150)); rect(im, 132, 7, 6, 1, (70, 150, 100))
    for i, c in enumerate([(230, 70, 50), (240, 190, 60), (90, 200, 110), (80, 140, 230)]): rect(im, 131 + i * 2 + (i > 1), 11, 1, 1, c)
    # aerateurs et radio
    m('aerateur', 160, 0, 16, 8); rect(im, 160, 0, 16, 8, (76, 78, 85)); rect(im, 161, 1, 14, 6, (16, 17, 20))
    for y in (2, 4): rect(im, 162, y, 12, 1, (110, 112, 120))
    m('radio', 160, 8, 24, 8); rect(im, 160, 8, 24, 8, (30, 31, 35)); rect(im, 162, 10, 12, 4, (22, 60, 48)); rect(im, 163, 11, 6, 1, (130, 235, 160))
    for i in range(3): rect(im, 176 + i * 2, 10, 1, 1, (190, 190, 185)); rect(im, 176 + i * 2, 13, 1, 1, (190, 190, 185))
    rect(im, 182, 11, 1, 2, (200, 90, 50))
    m('gants', 184, 0, 32, 16); bruit(im, 184, 0, 32, 16, (76, 78, 85), 2, 10); rect(im, 184, 0, 32, 1, (100, 102, 110)); rect(im, 184, 15, 32, 1, (30, 31, 34))
    for x in range(2, 30): im.putpixel((184 + x, 3), (32, 33, 37, 255)); im.putpixel((184 + x, 12), (32, 33, 37, 255))
    for y in range(3, 13): im.putpixel((186, y), (32, 33, 37, 255)); im.putpixel((213, y), (32, 33, 37, 255))
    rect(im, 198, 5, 4, 1, (150, 152, 156))
    m('pommeau', 216, 0, 8, 8); bruit(im, 216, 0, 8, 8, (24, 24, 27), 2, 11); rect(im, 219, 2, 2, 1, (210, 210, 205)); rect(im, 218, 4, 4, 1, (210, 210, 205))
    m('caisse', 224, 0, 16, 16); bruit(im, 224, 0, 16, 16, (104, 106, 108), 3, 12)
    for x in range(0, 16, 4): rect(im, 224 + x, 0, 1, 16, (84, 86, 88))
    m('pare', 240, 0, 16, 8); bruit(im, 240, 0, 16, 8, (112, 112, 108), 2, 13); rect(im, 240, 7, 16, 1, (80, 80, 78))
    m('cloison', 256, 0, 16, 16); bruit(im, 256, 0, 16, 16, (84, 86, 90), 2, 14)
    for y in (5, 10): rect(im, 256, y, 16, 1, (64, 66, 70))
    m('poignee', 272, 0, 8, 4); rect(im, 272, 0, 8, 4, (160, 162, 166)); rect(im, 273, 1, 6, 2, (40, 41, 45))
    return im

ATLAS_IMG = dessiner_atlas()

# ---------- geometrie ----------
class Maillage:
    def __init__(self, W, H):
        self.W = W; self.H = H; self.faces = {}   # objet -> [(sommets[4], uvs[4], normale)]
    def uv(self, nom, s, t):
        x, y, l, h = MOTIFS[nom]; e = 0.25
        return ((self.W - ATLAS + x + e + (l - 2 * e) * s) / self.W, 1.0 - (y + e + (h - 2 * e) * t) / self.H)
    def quad(self, obj, P, n, nom, st=((0, 1), (1, 1), (1, 0), (0, 0))):
        """P = 4 sommets ; ordonnes pour que la face regarde vers n ; st = coordonnees du motif (s vers la droite, t vers le bas)"""
        a, b, c = P[0], P[1], P[2]; e1 = oc.sub(b, a); e2 = oc.sub(c, b)
        cr = (e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0])
        uvs = [self.uv(nom, s, t) for s, t in st]
        if oc.dot(cr, n) < 0: P = [P[0], P[3], P[2], P[1]]; uvs = [uvs[0], uvs[3], uvs[2], uvs[1]]
        ln = math.sqrt(oc.dot(n, n)); self.faces.setdefault(obj, []).append((list(P), uvs, tuple(x / ln for x in n)))
    def plan(self, obj, axe, val, a0, a1, b0, b1, n, nom, trous=(), cadre=None):
        """rectangle dans le plan axe=val ; (a,b) = les deux autres axes dans l'ordre x,y,z ; trous = [(a0,a1,b0,b1)]
        le motif est etire sur 'cadre' (par defaut le rectangle entier) ; le haut du motif est du cote des y hauts (ou z hauts au sol)"""
        ca = cadre or (a0, a1, b0, b1)
        mor = [(a0, a1, b0, b1)]
        for (h0, h1, g0, g1) in trous:
            suite = []
            for (p0, p1, q0, q1) in mor:
                x0, x1, y0, y1 = max(p0, h0), min(p1, h1), max(q0, g0), min(q1, g1)
                if x0 >= x1 - 1e-6 or y0 >= y1 - 1e-6: suite.append((p0, p1, q0, q1)); continue
                if p0 < x0 - 1e-6: suite.append((p0, x0, q0, q1))
                if x1 < p1 - 1e-6: suite.append((x1, p1, q0, q1))
                if q0 < y0 - 1e-6: suite.append((x0, x1, q0, y0))
                if y1 < q1 - 1e-6: suite.append((x0, x1, y1, q1))
            mor = suite
        for (p0, p1, q0, q1) in mor:
            P = []; st = []
            for (a, b) in ((p0, q0), (p1, q0), (p1, q1), (p0, q1)):
                if axe == 0: P.append((val, a, b)); s = (b - ca[2]) / (ca[3] - ca[2]); t = 1 - (a - ca[0]) / (ca[1] - ca[0])      # a=y b=z
                elif axe == 1: P.append((a, val, b)); s = (a - ca[0]) / (ca[1] - ca[0]); t = 1 - (b - ca[2]) / (ca[3] - ca[2])    # a=x b=z
                else: P.append((a, b, val)); s = (a - ca[0]) / (ca[1] - ca[0]); t = 1 - (b - ca[2]) / (ca[3] - ca[2])              # a=x b=y
                st.append((s, t))
            self.quad(obj, P, n, nom, st)
    def boite(self, obj, x0, x1, y0, y1, z0, z1, nom, faces='xXyYzZ', motifs=None):
        mo = motifs or {}
        if 'x' in faces: self.plan(obj, 0, x0, y0, y1, z0, z1, (-1, 0, 0), mo.get('x', nom))
        if 'X' in faces: self.plan(obj, 0, x1, y0, y1, z0, z1, (1, 0, 0), mo.get('X', nom))
        if 'y' in faces: self.plan(obj, 1, y0, x0, x1, z0, z1, (0, -1, 0), mo.get('y', nom))
        if 'Y' in faces: self.plan(obj, 1, y1, x0, x1, z0, z1, (0, 1, 0), mo.get('Y', nom))
        if 'z' in faces: self.plan(obj, 2, z0, x0, x1, y0, y1, (0, 0, -1), mo.get('z', nom))
        if 'Z' in faces: self.plan(obj, 2, z1, x0, x1, y0, y1, (0, 0, 1), mo.get('Z', nom))

def volant(M, cx, cy, cz, r, incl, ep=0.022):
    """couronne en 12 segments, 3 branches, moyeu ; incl = angle du plan du volant avec la verticale (degres)"""
    ci, si = math.cos(math.radians(incl)), math.sin(math.radians(incl))
    def pt(u, v, w):   # u a droite, v vers le haut du volant, w vers le conducteur (le long de la colonne)
        return (cx + u, cy + v * ci + w * si, cz + v * si - w * ci)
    def dir_(u, v, w): return (u, v * ci + w * si, v * si - w * ci)
    N = 12
    for i in range(N):
        a0 = 2 * math.pi * i / N; a1 = 2 * math.pi * (i + 1) / N
        for (r0, r1, w0, w1, n) in ((r - ep, r + ep, ep, ep, (0, 0, 1)), (r - ep, r + ep, -ep, -ep, (0, 0, -1)), (r + ep, r + ep, -ep, ep, None), (r - ep, r - ep, -ep, ep, 'in')):
            P = [pt(r0 * math.cos(a0), r0 * math.sin(a0), w0), pt(r0 * math.cos(a1), r0 * math.sin(a1), w0 if r0 != r1 else w0),
                 pt(r1 * math.cos(a1), r1 * math.sin(a1), w1), pt(r1 * math.cos(a0), r1 * math.sin(a0), w1)]
            am = (a0 + a1) / 2
            if n is None: nn = dir_(math.cos(am), math.sin(am), 0)
            elif n == 'in': nn = dir_(-math.cos(am), -math.sin(am), 0)
            else: nn = dir_(*n)
            M.quad('volant', P, nn, 'volant')
    for a in (math.radians(90 + 120), math.radians(90 - 120), math.radians(270)):   # branches
        d = (math.cos(a), math.sin(a)); p = (-d[1], d[0]); l = 0.03
        for w, n in ((ep * 0.8, (0, 0, 1)), (-ep * 0.8, (0, 0, -1))):
            P = [pt(p[0] * l, p[1] * l, w), pt(-p[0] * l, -p[1] * l, w), pt(d[0] * r - p[0] * l, d[1] * r - p[1] * l, w), pt(d[0] * r + p[0] * l, d[1] * r + p[1] * l, w)]
            M.quad('volant', P, dir_(*n), 'volant')
    h = r * 0.34
    for w, n in ((ep * 1.5, (0, 0, 1)),):
        M.quad('volant', [pt(-h, -h, w), pt(h, -h, w), pt(h, h, w), pt(-h, h, w)], dir_(*n), 'moyeu', ((0, 1), (1, 1), (1, 0), (0, 0)))
    for (u0, v0, u1, v1, n) in ((-h, -h, h, -h, (0, -1, 0)), (h, -h, h, h, (1, 0, 0)), (h, h, -h, h, (0, 1, 0)), (-h, h, -h, -h, (-1, 0, 0))):
        M.quad('volant', [pt(u0, v0, -ep), pt(u1, v1, -ep), pt(u1, v1, ep * 1.5), pt(u0, v0, ep * 1.5)], dir_(*n), 'volant')
    # colonne (fixe) : du moyeu vers la planche
    c = 0.035; L = 0.22
    for (u0, v0, u1, v1, n) in ((-c, -c, c, -c, (0, -1, 0)), (c, -c, c, c, (1, 0, 0)), (c, c, -c, c, (0, 1, 0)), (-c, c, -c, -c, (-1, 0, 0))):
        M.quad('interieur', [pt(u0, v0, -L), pt(u1, v1, -L), pt(u1, v1, -ep), pt(u0, v0, -ep)], dir_(*n), 'plast')
    return dir_(0, 0, -1)   # axe de la colonne (vers l'avant)

# ---------- parametres par vehicule ----------
# W demi-largeur interieure, yf plancher, yr pavillon, zb fond de cabine, zw plan du pare-brise, pb = nouveau pare-brise
# (x0,x1,y0,y1) ou None pour garder l'actuel, cx = x du conducteur, sieges = {indice de siege : (x,y,z)}, r/incl du volant
CFG = {
    'fourgon': dict(W=0.94, yf=0.47, yr=2.11, zb=0.12, zw=1.35, pb=(-0.86, 0.86, 1.62, 2.05), cx=0.42, r=0.15, incl=35, prof=0.24,
                    avant=lambda z: z > 0.5, zs=0.55, fond='cloison', console=False),
    'berline': dict(W=0.77, yf=0.73, yr=1.30, zb=-1.03, zw=0.60, pb=(-0.72, 0.72, 1.00, 1.29), cx=0.36, r=0.14, incl=35, prof=0.22,
                    avant=lambda z: z > 0.0, zs=-0.10, fond='garn', console=True),
    'pickup': dict(W=0.92, yf=0.52, yr=1.53, zb=-0.18, zw=1.00, pb=None, cx=0.40, r=0.15, incl=35, prof=0.24,
                   avant=lambda z: z > 0.0, zs=0.30, fond='garn', console=True),
    'camion': dict(W=1.17, yf=1.02, yr=2.87, zb=2.63, zw=4.00, pb=None, cx=0.55, r=0.21, incl=42, prof=0.30,
                   avant=lambda z: z > 2.6, zs=3.32, fond='garn', console=False),
    'bus': dict(W=1.22, yf=0.56, yr=2.82, zb=-5.87, zw=5.90, pb=None, cx=0.70, r=0.24, incl=55, prof=0.34,
                avant=lambda z: z > 4.5, zs=4.92, ys=0.72, ytous=0.62, fond='garn', console=False, ydash=1.18),
    'ambulance': dict(W=1.02, yf=0.61, yr=1.97, zb=0.92, zw=2.00, pb=None, cx=0.45, r=0.15, incl=35, prof=0.24,
                      avant=lambda z: z > 0.9, zs=1.30, fond='cloison', console=False),
}

def affine(faces):
    """ajuste u,v = fonction affine de (x,y) sur les sommets de faces coplanaires (moindres carres)"""
    import numpy as np
    A = []; U = []; V = []
    for f in faces:
        for v, t in zip(f['v'], f['t']): A.append([v[0], v[1], 1.0]); U.append(t[0]); V.append(t[1])
    A = np.array(A); cu = np.linalg.lstsq(A, np.array(U), rcond=None)[0]; cv = np.linalg.lstsq(A, np.array(V), rcond=None)[0]
    return lambda x, y: (float(cu[0] * x + cu[1] * y + cu[2]), float(cv[0] * x + cv[1] * y + cv[2]))

def traiter(nom, src, dst):
    c = CFG[nom]
    objs = oc.lire(os.path.join(src, 'assets/atheriavh/objmodels/vehicles/%s.obj' % nom))
    texs = sorted(glob.glob(os.path.join(src, 'assets/atheriavh/textures/vehicles/%s_*.png' % nom)))
    W0, H0 = Image.open(texs[0]).size
    WT = W0 + ATLAS
    # 1) les u existants : la texture est elargie a droite, donc u -> u * W0 / WT
    for o in objs:
        for f in o[1]: f['t'] = [(t[0] * W0 / WT, t[1]) for t in f['t']]
    M = Maillage(WT, H0)
    W, yf, yr, zb, zw = c['W'], c['yf'], c['yr'], c['zb'], c['zw']
    corps = [o for o in objs if o[0] == 'body'][0]
    vitres = [(o[0], b) for o in objs if o[0].startswith('window') for b in oc.boites(o[1])]
    def bornes(b): return oc.bornes(b)
    # 2) pare-brise agrandi : refaire la face avant de la cabine avec la nouvelle ouverture, et la vitre
    pare = None
    for nomv, b in vitres:
        mn, mx = bornes(b)
        if mx[2] - mn[2] < 0.05 and abs(mn[2] - zw) < 0.05: pare = (nomv, b, mn, mx)
    if c['pb'] and pare:
        x0, x1, y0, y1 = c['pb']
        devant = [f for f in corps[1] if f['n'][2] > 0.5 and all(abs(v[2] - zw) < 1e-3 for v in f['v'])]
        mn, mx = bornes(devant); fn = affine(devant)
        corps[1] = [f for f in corps[1] if f not in devant]
        tmp = Maillage(WT, H0); tmp.plan('t', 2, zw, mn[0], mx[0], mn[1], mx[1], (0, 0, 1), 'plast', [(x0, x1, y0, y1)])
        for P, _, n in tmp.faces['t']: corps[1].append({'v': P, 't': [fn(p[0], p[1]) for p in P], 'n': n})
        # la vitre : meme boite, nouvelles bornes
        ob = [o for o in objs if o[0] == pare[0]][0]; pm, pM = pare[2], pare[3]
        def rem(v): return (x0 if abs(v[0] - pm[0]) < 1e-4 else x1, y0 if abs(v[1] - pm[1]) < 1e-4 else y1, v[2])
        for f in pare[1]: f['v'] = [rem(v) for v in f['v']]
        pbx = (x0, x1, y0, y1)
    else:
        pbx = (pare[2][0], pare[3][0], pare[2][1], pare[3][1])
    # 3) coque interieure
    trous_c = {1: [], -1: []}; trous_f = []
    for nomv, b in vitres:
        mn, mx = bornes(b)
        if mx[0] - mn[0] < 0.05 and abs(abs(mn[0]) - W) < 0.12 and mx[2] > zb and mn[2] < zw: trous_c[1 if mn[0] > 0 else -1].append((mn[1], mx[1], mn[2], mx[2]))
        if mx[2] - mn[2] < 0.05 and abs(mn[2] - zb) < 0.12: trous_f.append((mn[0], mx[0], mn[1], mx[1]))
    ymil = min([t[0] for s in trous_c.values() for t in s] + [pbx[2]])   # bas des vitres : la garniture s'arrete la
    for s in (1, -1):
        M.plan('interieur', 0, s * W, yf, ymil, zb, zw, (-s, 0, 0), 'garn')
        M.plan('interieur', 0, s * W, ymil, yr, zb, zw, (-s, 0, 0), 'montant', trous_c[s])
        # accoudoir et poignee de la porte avant
        M.boite('interieur', min(s * W, s * (W - 0.05)), max(s * W, s * (W - 0.05)), ymil - 0.22, ymil - 0.17, c['zs'] - 0.35, c['zs'] + 0.25, 'plast', 'yYzZ' + ('x' if s > 0 else 'X'))
        M.plan('interieur', 0, s * (W - 0.004), ymil - 0.12, ymil - 0.07, c['zs'] + 0.02, c['zs'] + 0.14, (-s, 0, 0), 'poignee')
    M.plan('interieur', 1, yf, -W, W, zb, zw, (0, 1, 0), 'sol')
    M.plan('interieur', 1, yr, -W, W, zb, zw, (0, -1, 0), 'pavillon')
    M.plan('interieur', 2, zw - 0.004, -W, W, yf, yr, (0, 0, -1), 'montant', [pbx])
    M.plan('interieur', 2, zb, -W, W, yf, yr, (0, 0, 1), c['fond'], trous_f)
    # 4) planche de bord
    yd = c.get('ydash', pbx[2] - 0.02); p = c['prof']; zf = zw - p; hf = min(0.30, yd - yf); cx = c['cx']
    M.plan('interieur', 1, yd, -W, W, zf, zw, (0, 1, 0), 'plast')
    M.plan('interieur', 1, yd - hf, -W, W, zf, zw, (0, -1, 0), 'plast')
    # face cote conducteur : decoupee en zones
    M.plan('interieur', 2, zf, -W, W, yd - hf, yd, (0, 0, -1), 'face')
    e = 0.006
    # combine sous une casquette, devant le conducteur
    lc = 0.42; hc = 0.14
    M.plan('interieur', 2, zf - e, cx - lc / 2, cx + lc / 2, yd - hc - 0.01, yd - 0.01, (0, 0, -1), 'combine')
    M.boite('interieur', cx - lc / 2 - 0.02, cx + lc / 2 + 0.02, yd, yd + 0.035, zf - 0.05, zf + 0.12, 'plast', 'xXYz')
    # centre : aerateurs, radio
    M.plan('interieur', 2, zf - e, -0.17, -0.01, yd - 0.09, yd - 0.01, (0, 0, -1), 'aerateur')
    M.plan('interieur', 2, zf - e, 0.01, 0.17, yd - 0.09, yd - 0.01, (0, 0, -1), 'aerateur')
    M.plan('interieur', 2, zf - e, -0.13, 0.13, yd - min(0.19, hf - 0.01), yd - 0.105, (0, 0, -1), 'radio')
    # passager : boite a gants, aerateur lateral
    M.plan('interieur', 2, zf - e, -cx - 0.21, -cx + 0.19, yd - min(0.26, hf - 0.02), yd - 0.06, (0, 0, -1), 'gants')
    for s in (1, -1):
        xa = s * (W - 0.10); M.plan('interieur', 2, zf - e, xa - 0.07, xa + 0.07, yd - 0.08, yd - 0.01, (0, 0, -1), 'aerateur')
    # 5) volant
    zv = zf - 0.10; yv = yd - 0.09
    axe = volant(M, cx, yv, zv, c['r'], c['incl'])
    # 6) retroviseur et pare-soleil
    ymx = pbx[3]
    M.boite('interieur', -0.13, 0.13, ymx - 0.10, ymx - 0.02, zw - 0.12, zw - 0.09, 'plast', 'xXyYZ', {})
    M.plan('interieur', 2, zw - 0.12, -0.13, 0.13, ymx - 0.10, ymx - 0.02, (0, 0, -1), 'retro')
    for s in (1, -1):
        M.boite('interieur', s * cx - 0.24, s * cx + 0.24, yr - 0.03, yr - 0.005, zw - 0.30, zw - 0.04, 'pare', 'xXyz')
    # 7) console et levier
    if c['console']:
        hc2 = min(0.24, (yd - yf) * 0.45); M.boite('interieur', -0.09, 0.09, yf, yf + hc2, c['zs'] - 0.35, zf, 'plast', 'xXYz')
    zl = c['zs'] + 0.16; yl = yf + (hc2 if c['console'] else 0.0); hl = min(0.16, max(0.05, yd - yl - 0.12))
    M.boite('interieur', -0.015, 0.015, yl, yl + hl, zl - 0.015, zl + 0.015, 'volant', 'xXzZ')
    M.boite('interieur', -0.035, 0.035, yl + hl, yl + hl + 0.06, zl - 0.035, zl + 0.035, 'volant', 'xXyzZ', {'Y': 'pommeau'})
    M.plan('interieur', 1, yl + hl + 0.06, -0.035, 0.035, zl - 0.035, zl + 0.035, (0, 1, 0), 'pommeau')
    # pedales
    for dx, l in ((-0.14, 0.09), (0.0, 0.07), (0.13, 0.05)):
        M.boite('interieur', cx + dx - l / 2, cx + dx + l / 2, yf + 0.05, yf + 0.16, zf + 0.02, zf + 0.04, 'volant', 'xXyYz')
    # ---------- ecriture de l'OBJ ----------
    out = io.StringIO()
    def ecrire(nomo, faces):
        out.write('o %s\n' % nomo)
        for P, T, n in faces:
            for v in P: out.write('v %.5f %.5f %.5f\n' % v)
            for t in T: out.write('vt %.6f %.6f\n' % t)
            out.write('vn %.4f %.4f %.4f\n' % tuple(n))
            k = len(P)
            out.write('f ' + ' '.join('%d/%d/%d' % (ecrire.v + i + 1, ecrire.v + i + 1, ecrire.n + 1) for i in range(k)) + '\n')
            ecrire.v += k; ecrire.n += 1
    ecrire.v = 0; ecrire.n = 0
    for o in objs: ecrire(o[0], [(f['v'], f['t'], f['n']) for f in o[1]])
    for k in ('interieur', 'volant'): ecrire(k, M.faces[k])
    d = os.path.join(dst, 'assets/atheriavh/objmodels/vehicles'); os.makedirs(d, exist_ok=True)
    io.open(os.path.join(d, nom + '.obj'), 'w', encoding='utf-8', newline='\n').write(out.getvalue())
    # ---------- textures ----------
    atlas = ATLAS_IMG
    d = os.path.join(dst, 'assets/atheriavh/textures/vehicles'); os.makedirs(d, exist_ok=True)
    for t in texs:
        im = Image.open(t).convert('RGBA'); n = Image.new('RGBA', (WT, H0), (0, 0, 0, 0)); n.paste(im, (0, 0))
        a = atlas
        if 'brulee' in t:   # epave brulee : interieur noirci
            a = atlas.copy(); px = a.load()
            for y in range(a.size[1]):
                for x in range(a.size[0]):
                    r, g, b, al = px[x, y]
                    if al: m = (r + g + b) // 3; px[x, y] = (int(m * 0.42) + 6, int(m * 0.40) + 5, int(m * 0.38) + 4, al)
        n.paste(a.crop((0, 0, ATLAS, min(64, H0))), (W0, 0)); n.save(os.path.join(d, os.path.basename(t)))
    # ---------- JSON : sieges, volant ----------
    pj = 'assets/atheriavh/jsondefs/vehicles/%s.json' % nom
    j = json.load(io.open(os.path.join(src, pj), encoding='utf-8'))
    for part in j['parts']:
        if 'seat' in part.get('types', []) and 'ytous' in c: part['pos'][1] = c['ytous']
        if 'seat' in part.get('types', []) and c['avant'](part['pos'][2]):
            part['pos'][2] = c['zs']
            if 'ys' in c and part.get('isController'): part['pos'][1] = c['ys']
            if 'dismountPos' in part: part['dismountPos'][2] = round(c['zs'] - 0.3, 2)
    r = j['rendering']; r['animatedObjects'] = [a for a in r.get('animatedObjects', []) if a.get('objectName') != 'volant']
    r['animatedObjects'].append({'objectName': 'volant', 'animations': [{'animationType': 'rotation', 'variable': 'rudder',
        'centerPoint': [round(cx, 4), round(yv, 4), round(zv, 4)], 'axis': [0.0, round(axe[1] * 3.0, 3), round(axe[2] * 3.0, 3)]}]})
    os.makedirs(os.path.dirname(os.path.join(dst, pj)), exist_ok=True)
    io.open(os.path.join(dst, pj), 'w', encoding='utf-8', newline='\n').write(json.dumps(j, indent=1, ensure_ascii=False))
    print('%s : %d faces d\'interieur, %d de volant, pare-brise %s, planche a y=%.2f, texture %dx%d' % (nom, len(M.faces['interieur']), len(M.faces['volant']), pbx, yd, WT, H0))

if __name__ == '__main__':
    src, dst = sys.argv[1], sys.argv[2]
    if os.path.abspath(src) != os.path.abspath(dst): shutil.copytree(src, dst, dirs_exist_ok=True)
    for nom in CFG: traiter(nom, src, dst)
