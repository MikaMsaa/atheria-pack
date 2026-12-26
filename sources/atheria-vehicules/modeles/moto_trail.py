# Moto tout-terrain Atheria. Origine au sol, entre les roues : le mod penche la machine autour de ce point,
# le pneu reste donc posé pendant l'inclinaison. Suspendu (cadre, selle, moteur, guidon) et non suspendu (bras, roues) séparés.
import math
from fab import Modele, Atlas, sub, add, mul, norm

ZAV, ZAR, R = 0.74, -0.66, 0.33                      # essieux, rayon des roues
TETE, ESS = (0, 1.00, 0.41), (0, R, ZAV)             # colonne de direction, axe avant
AXE = norm(sub(TETE, ESS))
VARIANTES = ('_rouge', '_bleu', '_blanc', '_vert', '_noir', '_sable', '_rouille', '_brulee')
C, CD, CB = 'carrosserie', 'carrosserie_dessus', 'carrosserie_bas'


def tige(m, obj, p, q, r, tuile, n=6, bout=None):
    d = sub(q, p); l = math.sqrt(sum(v * v for v in d))
    m.prisme(obj, mul(add(p, q), 0.5), d, r, l, n, tuile, bout)


def ligne(m, obj, pts, r, tuile, n=6):
    for p, q in zip(pts, pts[1:]): tige(m, obj, p, q, r, tuile, n)


def sur_axe(t, x=0.0, av=0.0):
    """Point de la fourche : t en mètres au-dessus de l'essieu le long de la colonne, av = décalage vers l'avant."""
    p = add(ESS, mul(AXE, t)); return (x, p[1] + av * -AXE[2], p[2] + av * AXE[1])


def moto():
    a = Atlas(); m = Modele(a)
    K, F, BR = 'cadre', 'fourche', 'bras'
    # --- cadre : poutre, berceau, boucle arrière
    tige(m, K, (0, 0.86, 0.43), (0, 1.02, 0.36), 0.045, 'metal_sombre', 8, 'metal_sombre')
    ligne(m, K, [(0, 0.93, 0.40), (0, 0.80, 0.00), (0, 0.76, -0.24)], 0.028, 'metal_sombre')
    ligne(m, K, [(0, 0.90, 0.40), (0, 0.46, 0.30), (0, 0.30, 0.20)], 0.024, 'metal_sombre')
    for s in (1, -1):
        X = lambda v: s * v
        ligne(m, K, [(0, 0.31, 0.21), (X(0.10), 0.27, 0.10), (X(0.10), 0.27, -0.16), (X(0.10), 0.44, -0.24), (X(0.09), 0.76, -0.24)], 0.018, 'metal_sombre')
        ligne(m, K, [(X(0.09), 0.46, -0.24), (X(0.09), 0.76, -0.62), (X(0.08), 0.80, -0.92)], 0.014, 'metal_sombre')
        # réservoir : ouïes latérales peintes, avec bande sombre
        m.hexa(K, [(X(0.11), 0.60, 0.16), (X(0.16), 0.62, 0.16), (X(0.17), 0.66, 0.46), (X(0.13), 0.66, 0.46),
                   (X(0.11), 0.92, 0.10), (X(0.155), 0.90, 0.10), (X(0.17), 0.90, 0.42), (X(0.13), 0.92, 0.42)], {'*': C, 'yn': CB})
        m.boite(K, X(0.158), X(0.176), 0.72, 0.80, 0.18, 0.40, 'plastique')
        # flanc sous la selle, plaque de course sans numéro
        m.hexa(K, [(X(0.09), 0.54, -0.40), (X(0.12), 0.54, -0.40), (X(0.12), 0.50, -0.10), (X(0.09), 0.50, -0.10),
                   (X(0.09), 0.80, -0.56), (X(0.115), 0.80, -0.56), (X(0.125), 0.80, -0.06), (X(0.09), 0.80, -0.06)], {'*': C})
        m.hexa(K, [(X(0.118), 0.58, -0.36), (X(0.13), 0.58, -0.36), (X(0.133), 0.57, -0.16), (X(0.12), 0.57, -0.16),
                   (X(0.118), 0.75, -0.42), (X(0.13), 0.75, -0.42), (X(0.137), 0.75, -0.14), (X(0.12), 0.75, -0.14)], 'tole_int')
        # repose-pieds pilote et passager
        m.boite(K, X(0.10), X(0.24), 0.325, 0.345, -0.18, -0.12, {'*': 'metal_sombre', 'yp': 'caoutchouc'})
        tige(m, K, (X(0.10), 0.52, -0.36), (X(0.13), 0.44, -0.42), 0.012, 'metal_sombre', 4)
        m.boite(K, X(0.12), X(0.22), 0.43, 0.45, -0.45, -0.40, {'*': 'metal_sombre', 'yp': 'caoutchouc'})
        # porte-bagages
        ligne(m, K, [(X(0.10), 0.84, -0.70), (X(0.11), 0.87, -0.80), (X(0.11), 0.87, -1.06), (0, 0.87, -1.08)], 0.010, 'metal_sombre', 4)
        # clignotants arrière
        tige(m, K, (X(0.05), 0.77, -0.98), (X(0.15), 0.77, -0.98), 0.008, 'noir', 4)
        m.boite(K, X(0.13), X(0.17), 0.75, 0.79, -1.00, -0.95, {'*': 'noir', 'zn': 'clignotant'})
    # réservoir
    m.hexa(K, [(-0.13, 0.80, 0.00), (0.13, 0.80, 0.00), (0.13, 0.80, 0.36), (-0.13, 0.80, 0.36),
               (-0.075, 0.955, -0.02), (0.075, 0.955, -0.02), (0.10, 1.02, 0.30), (-0.10, 1.02, 0.30)], {'*': C, 'yp': CD, 'yn': 'noir'})
    m.hexa(K, [(-0.13, 0.80, 0.36), (0.13, 0.80, 0.36), (0.08, 0.84, 0.44), (-0.08, 0.84, 0.44),
               (-0.10, 1.02, 0.30), (0.10, 1.02, 0.30), (0.06, 0.98, 0.38), (-0.06, 0.98, 0.38)], C, sauf=('zn',))
    m.prisme(K, (0, 1.015, 0.20), (0, 0.98, -0.19), 0.038, 0.035, 8, 'chrome', 'chrome')
    # selle deux places, assise pilote creusée
    m.pente(K, -0.085, 0.085, 0.80, 0.955, 0.00, 0.80, 0.865, -0.14, {'*': 'selle', 'yn': 'noir'}, xb=(-0.115, 0.115))
    m.pente(K, -0.115, 0.115, 0.79, 0.865, -0.14, 0.80, 0.865, -0.42, {'*': 'selle', 'yn': 'noir'}, xb=(-0.12, 0.12))
    m.pente(K, -0.12, 0.12, 0.80, 0.865, -0.42, 0.82, 0.905, -0.50, {'*': 'selle', 'yn': 'noir'})
    m.pente(K, -0.12, 0.12, 0.82, 0.905, -0.50, 0.85, 0.915, -0.82, {'*': 'selle', 'yn': 'noir'}, xb=(-0.09, 0.09))
    m.boite(K, -0.124, 0.124, 0.83, 0.918, -0.475, -0.455, 'ceinture')                      # sangle de maintien
    # garde-boue arrière, feu, plaque
    m.pente(K, -0.085, 0.085, 0.74, 0.765, -0.50, 0.80, 0.825, -0.92, {'*': C, 'yn': 'noir'})
    m.pente(K, -0.085, 0.085, 0.80, 0.825, -0.92, 0.70, 0.725, -1.10, {'*': C, 'yn': 'noir'}, xb=(-0.06, 0.06))
    m.boite(K, -0.05, 0.05, 0.795, 0.85, -1.03, -0.94, 'plastique')
    m.boite('&brakelights', -0.045, 0.045, 0.80, 0.845, -1.045, -1.03, 'feu_rouge')
    m.pente(K, -0.07, 0.07, 0.60, 0.70, -1.105, 0.60, 0.70, -1.09, {'*': 'noir', 'zn': 'plaque'})
    # chargement du survivant : toile roulée sanglée sur le porte-bagages
    m.prisme(K, (0, 0.945, -0.95), (1, 0, 0), 0.075, 0.36, 8, 'bache', 'bache')
    for x in (-0.10, 0.10): m.prisme(K, (x, 0.945, -0.95), (1, 0, 0), 0.080, 0.025, 8, 'ceinture')
    # filtre à air, batterie, sabot moteur
    m.boite(K, -0.075, 0.075, 0.52, 0.74, -0.30, -0.12, 'plastique')
    m.pente(K, -0.09, 0.09, 0.235, 0.255, -0.12, 0.235, 0.255, 0.16, 'alu')
    m.pente(K, -0.09, 0.09, 0.235, 0.255, 0.16, 0.40, 0.42, 0.30, 'alu', xb=(-0.06, 0.06))
    # échappement côté droit : coude, tube, silencieux et pare-chaleur
    ligne(m, K, [(-0.03, 0.62, 0.16), (-0.06, 0.60, 0.25), (-0.11, 0.46, 0.25), (-0.13, 0.40, 0.14), (-0.13, 0.46, -0.14), (-0.145, 0.58, -0.36)], 0.020, 'rouille_brute')
    tige(m, K, (-0.150, 0.58, -0.36), (-0.155, 0.75, -0.84), 0.050, 'alu', 8, 'noir')
    tige(m, K, (-0.155, 0.75, -0.84), (-0.155, 0.76, -0.88), 0.022, 'metal_sombre', 6, 'noir')
    m.hexa(K, [(-0.215, 0.56, -0.62), (-0.200, 0.56, -0.62), (-0.200, 0.52, -0.40), (-0.215, 0.52, -0.40),
               (-0.215, 0.72, -0.62), (-0.200, 0.72, -0.62), (-0.200, 0.63, -0.40), (-0.215, 0.63, -0.40)], 'plastique')
    # --- bras oscillant, chaîne, amortisseur
    for s in (1, -1):
        X = lambda v: s * v
        m.pente(BR, X(0.075), X(0.105), 0.355, 0.415, -0.20, 0.305, 0.36, ZAR - 0.03, {'*': 'alu'})
        m.boite(BR, X(0.105), X(0.120), R - 0.02, R + 0.02, ZAR - 0.02, ZAR + 0.02, 'chrome')
    for y0, y1 in ((0.44, 0.415), (0.36, 0.25)):
        m.pente(BR, 0.056, 0.066, y0 - 0.010, y0 + 0.010, -0.12, y1 - 0.010, y1 + 0.010, ZAR, 'chaine')
    m.prisme(BR, (0.061, R, ZAR), (1, 0, 0), 0.088, 0.008, 12, 'metal', 'metal')
    m.pente(BR, 0.050, 0.075, 0.465, 0.475, -0.24, 0.44, 0.45, -0.56, 'plastique')
    tige(m, BR, (0, 0.40, -0.34), (0, 0.72, -0.24), 0.034, 'ressort', 8, 'metal')
    # --- fourche : tout ce qui tourne avec le guidon
    for s in (1, -1):
        X = lambda v: s * v
        tige(m, F, sur_axe(-0.02, X(0.095)), sur_axe(0.34, X(0.095)), 0.033, 'alu', 8, 'alu')
        tige(m, F, sur_axe(0.34, X(0.095)), sur_axe(0.82, X(0.095)), 0.024, 'chrome', 8, 'metal')
        tige(m, F, sur_axe(0.34, X(0.095)), sur_axe(0.46, X(0.095)), 0.032, 'caoutchouc', 8)     # soufflet
        # guidon : cintre, poignée, levier, protège-main, rétroviseur
        g = sur_axe(0.84)
        ligne(m, F, [(X(0.04), g[1], g[2]), (X(0.12), g[1] + 0.09, g[2] - 0.03), (X(0.26), g[1] + 0.11, g[2] - 0.07), (X(0.29), g[1] + 0.11, g[2] - 0.08)], 0.012, 'metal_sombre')
        tige(m, F, (X(0.27), g[1] + 0.11, g[2] - 0.075), (X(0.40), g[1] + 0.105, g[2] - 0.115), 0.019, 'caoutchouc', 8, 'noir')
        tige(m, F, (X(0.26), g[1] + 0.105, g[2] - 0.03), (X(0.39), g[1] + 0.09, g[2] - 0.05), 0.007, 'chrome', 4)
        m.hexa(F, [(X(0.27), g[1] + 0.05, g[2] + 0.00), (X(0.42), g[1] + 0.05, g[2] - 0.06), (X(0.42), g[1] + 0.05, g[2] - 0.045), (X(0.27), g[1] + 0.05, g[2] + 0.015),
                   (X(0.27), g[1] + 0.14, g[2] - 0.01), (X(0.42), g[1] + 0.13, g[2] - 0.07), (X(0.42), g[1] + 0.13, g[2] - 0.055), (X(0.27), g[1] + 0.14, g[2] + 0.005)], C)
        tige(m, F, (X(0.24), g[1] + 0.11, g[2] - 0.05), (X(0.32), g[1] + 0.22, g[2] - 0.03), 0.006, 'noir', 4)
        m.boite(F, X(0.27), X(0.37), g[1] + 0.20, g[1] + 0.27, g[2] - 0.045, g[2] - 0.025, {'*': 'noir', 'zn': 'retro'})
        # clignotants avant
        p = sur_axe(0.60, X(0.12), 0.05)
        m.boite(F, X(0.11), X(0.19), p[1] - 0.008, p[1] + 0.008, p[2], p[2] + 0.015, 'noir')
        m.boite(F, X(0.17), X(0.21), p[1] - 0.02, p[1] + 0.02, p[2] - 0.02, p[2] + 0.03, {'*': 'noir', 'zp': 'clignotant'})
    for t in (0.56, 0.78):                                                                      # tés
        p = sur_axe(t); m.boite(F, -0.13, 0.13, p[1] - 0.018, p[1] + 0.018, p[2] - 0.045, p[2] + 0.045, 'alu')
    tige(m, F, (0.13, g[1] + 0.09, g[2] - 0.03), (-0.13, g[1] + 0.09, g[2] - 0.03), 0.013, 'caoutchouc', 6)   # barre et mousse
    # garde-boue haut
    m.pente(F, -0.05, 0.05, 0.735, 0.755, 0.46, 0.765, 0.785, 0.70, {'*': C, 'yn': 'noir'}, xb=(-0.075, 0.075))
    m.pente(F, -0.075, 0.075, 0.765, 0.785, 0.70, 0.745, 0.765, 0.96, {'*': C, 'yn': 'noir'})
    m.pente(F, -0.075, 0.075, 0.745, 0.765, 0.96, 0.69, 0.71, 1.12, {'*': C, 'yn': 'noir'}, xb=(-0.045, 0.045))
    # tête de fourche : plaque phare peinte, optique, petit écran
    m.hexa(F, [(-0.10, 0.80, 0.63), (0.10, 0.80, 0.63), (0.085, 0.80, 0.67), (-0.085, 0.80, 0.67),
               (-0.12, 1.02, 0.55), (0.12, 1.02, 0.55), (0.10, 1.02, 0.60), (-0.10, 1.02, 0.60)], C)
    m.hexa(F, [(-0.10, 1.02, 0.55), (0.10, 1.02, 0.55), (0.10, 1.02, 0.60), (-0.10, 1.02, 0.60),
               (-0.06, 1.14, 0.50), (0.06, 1.14, 0.50), (0.06, 1.14, 0.53), (-0.06, 1.14, 0.53)], {'*': C, 'zn': 'noir'})
    m.pente(F, -0.075, 0.075, 0.84, 0.96, 0.62, 0.845, 0.955, 0.675, 'noir')
    m.pente('&headlights', -0.065, 0.065, 0.85, 0.95, 0.67, 0.855, 0.945, 0.685, 'phare')
    # compteur : boîtier incliné vers le pilote ; le cadran est un objet lumineux
    cb = [(-0.075, 1.055, 0.47), (0.075, 1.055, 0.47), (0.075, 1.03, 0.54), (-0.075, 1.03, 0.54),
          (-0.075, 1.085, 0.45), (0.075, 1.085, 0.45), (0.075, 1.125, 0.52), (-0.075, 1.125, 0.52)]
    m.hexa(F, cb, 'plastique')
    n = norm((0, 0.07, -0.04))
    m.hexa('&compteurs', [add(p, mul(n, k)) for k in (0.001, 0.003) for p in ((-0.066, 1.089, 0.455), (0.066, 1.089, 0.455), (0.066, 1.121, 0.515), (-0.066, 1.121, 0.515))],
           {'yp': 'compteurs'})
    ligne(m, F, [(0.03, 1.04, 0.52), (0.05, 0.92, 0.60), (0.06, 0.70, 0.62)], 0.006, 'noir', 4)
    # --- béquille latérale, dessinée déployée (la moto penche à gauche, le sol remonte de ce côté)
    tige(m, 'bequille', (0.10, 0.29, -0.10), (0.27, 0.05, -0.08), 0.012, 'metal_sombre', 6)
    m.boite('bequille', 0.25, 0.31, 0.040, 0.052, -0.11, -0.05, 'metal_sombre')
    return m, a


def moteur():
    """Monocylindre refroidi par air ; origine = axe du vilebrequin."""
    a = Atlas(); m = Modele(a); O = 'moteur'
    m.boite(O, -0.085, 0.085, -0.13, 0.05, -0.20, 0.10, 'alu')
    m.pente(O, -0.08, 0.08, -0.12, 0.04, 0.10, -0.09, 0.00, 0.15, 'alu')
    m.pente(O, -0.08, 0.08, 0.05, 0.09, -0.20, 0.05, 0.06, -0.06, 'alu')
    for s, r in ((1, 0.085), (-1, 0.095)):                                    # carters
        m.prisme(O, (s * 0.10, -0.03, 0.03), (1, 0, 0), r, 0.035, 12, 'metal_sombre', 'alu')
        m.prisme(O, (s * 0.095, -0.02, -0.12), (1, 0, 0), 0.060, 0.025, 10, 'metal_sombre', 'alu')
    m.prisme(O, (-0.12, -0.03, 0.03), (1, 0, 0), 0.025, 0.012, 8, 'chrome', 'chrome')
    # cylindre à ailettes, légèrement penché vers l'avant
    P = lambda t: (0, 0.05 + t, 0.045 + t * 0.12)
    for k in range(6):
        _, y, z = P(0.012 + k * 0.026)
        e = 0.082 if k % 2 == 0 else 0.066
        m.boite(O, -e, e, y - 0.008, y + 0.013, z - e, z + e, 'ailettes' if k % 2 else 'alu')
    _, y, z = P(0.168)
    m.boite(O, -0.075, 0.075, y - 0.010, y + 0.035, z - 0.080, z + 0.080, {'*': 'ailettes', 'yp': 'alu'})
    m.boite(O, -0.055, 0.055, y + 0.035, y + 0.062, z - 0.055, z + 0.055, 'metal_sombre')
    m.boite(O, 0.078, 0.088, y - 0.07, y + 0.02, z - 0.02, z + 0.02, 'metal_sombre')
    m.prisme(O, (0.09, y + 0.01, z), (1, 0, 0), 0.012, 0.03, 6, 'noir', 'noir')     # bougie
    # carburateur et pipe
    m.boite(O, -0.030, 0.030, y - 0.03, y + 0.02, z - 0.14, z - 0.08, 'metal_sombre')
    m.prisme(O, (0, y - 0.005, z - 0.17), (0, 0, 1), 0.030, 0.07, 8, 'alu', 'noir')
    m.boite(O, -0.022, 0.022, y - 0.075, y - 0.03, z - 0.19, z - 0.15, 'alu')
    # kick et sélecteur
    m.boite(O, -0.135, -0.115, -0.03, 0.13, -0.15, -0.13, 'chrome')
    m.boite(O, -0.175, -0.115, 0.13, 0.15, -0.155, -0.125, 'caoutchouc')
    m.boite(O, 0.115, 0.130, -0.10, -0.085, -0.10, 0.10, 'chrome')
    m.boite(O, 0.115, 0.175, -0.105, -0.080, 0.09, 0.115, 'caoutchouc')
    return m, a


def roue():
    """Roue à rayons, pneu à crampons ; axe = x."""
    a = Atlas(); m = Modele(a); O = 'roue'; n = 16
    m.tore(O, (0, 0, 0), (1, 0, 0), R - 0.050, 0.075, n, 'pneu')
    for k in range(n):                                                         # crampons, un sur deux décalé
        t = 2 * math.pi * (k + 0.5) / n; c, s = math.cos(t), math.sin(t)
        for x0, x1 in (((-0.045, -0.008), (0.008, 0.045)) if k % 2 else ((-0.026, 0.026),)):
            q = [(x, r_ * c - w * s, r_ * s + w * c) for r_ in (R - 0.022, R) for (x, w) in ((x0, -0.022), (x1, -0.022), (x1, 0.022), (x0, 0.022))]
            m.hexa(O, q, 'pneu')
    m.tore(O, (0, 0, 0), (1, 0, 0), R - 0.098, 0.034, n, 'alu')
    m.prisme(O, (0, 0, 0), (1, 0, 0), 0.042, 0.11, 8, 'alu', 'metal_sombre')
    for k in range(12):                                                        # rayons croisés
        t = 2 * math.pi * k / 12; dt = 0.45 if k % 2 else -0.45; x = 0.040 if k % 4 < 2 else -0.040
        tige(m, O, (x, 0.040 * math.cos(t), 0.040 * math.sin(t)), (0, (R - 0.105) * math.cos(t + dt), (R - 0.105) * math.sin(t + dt)), 0.0035, 'chrome', 3)
    m.prisme(O, (-0.062, 0, 0), (1, 0, 0), 0.105, 0.006, 14, 'metal', 'metal')  # disque
    return m, a


if __name__ == '__main__':
    import sys, os
    from peint import peindre
    out = sys.argv[1]
    for d in ('objmodels/vehicles', 'objmodels/parts', 'textures/vehicles', 'textures/parts'): os.makedirs(f'{out}/{d}', exist_ok=True)
    m, a = moto(); n = [m.ecrire(f'{out}/objmodels/vehicles/moto_trail.obj')]
    for v in VARIANTES: peindre(a, v, f'{out}/textures/vehicles/moto_trail{v}.png')
    for nom, f in (('moteur_mono', moteur), ('roue_trail', roue)):
        m, a = f(); n.append(m.ecrire(f'{out}/objmodels/parts/{nom}.obj')); peindre(a, '_gris', f'{out}/textures/parts/{nom}.png')
    print('faces moto, moteur, roue :', n)
