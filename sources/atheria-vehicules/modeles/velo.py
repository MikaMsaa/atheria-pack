# Vélo Atheria : cadre en tubes, garde-boue, porte-bagages chargé, lampe à dynamo. Le pédalier est la pièce « moteur ».
from deux_roues import *
ZAV, ZAR, R = 0.58, -0.50, 0.34
AX = Axe((0, R, ZAV), (0, 0.80, 0.40)); TETE = AX.tete
BOITIER = (0, 0.31, -0.06)


def velo():
    a = Atlas(); m = Modele(a); K, F, BR = 'cadre', 'fourche', 'bras'
    selle, tete = (0, 0.72, -0.20), AX(0.50)
    tige(m, K, AX(0.42), AX(0.60), 0.026, C, 8, 'metal_sombre')
    for p, q, r in ((selle, (tete[0], tete[1] + 0.03, tete[2]), 0.017), (BOITIER, (tete[0], tete[1] - 0.05, tete[2] + 0.015), 0.021), (BOITIER, (0, 0.80, -0.226), 0.018)): tige(m, K, p, q, r, C, 8, 'metal_sombre')
    tige(m, K, (0, 0.80, -0.226), (0, 0.90, -0.258), 0.013, 'chrome', 8); rond(m, K, (0, 0.785, -0.222), (0, 1, -0.32), 0.023, 0.02, 'metal_sombre', 'metal_sombre', 8)
    rond(m, K, BOITIER, (1, 0, 0), 0.030, 0.09, C, 'metal_sombre', 10)
    for s in (1, -1):
        X = lambda v: s * v
        tige(m, K, (X(0.03), 0.70, -0.20), (X(0.055), R + 0.01, ZAR + 0.01), 0.009, C, 6); tige(m, K, (X(0.03), 0.31, -0.08), (X(0.055), R - 0.005, ZAR), 0.010, C, 6)
        m.boite(K, X(0.048), X(0.062), R - 0.03, R + 0.03, ZAR - 0.03, ZAR + 0.02, 'metal'); rond(m, K, (X(0.068), R, ZAR), (1, 0, 0), 0.013, 0.014, 'chrome', 'chrome', 6)
        # porte-bagages et tringles de garde-boue
        ligne(m, K, [(X(0.055), R + 0.02, ZAR - 0.02), (X(0.075), 0.735, -0.64)], 0.006, 'metal_sombre', 4); ligne(m, K, [(X(0.025), 0.725, -0.215), (X(0.075), 0.745, -0.32), (X(0.075), 0.745, -0.80)], 0.007, 'metal_sombre', 4)
        tige(m, K, (X(0.055), R, ZAR), (X(0.036), 0.46, -0.85), 0.004, 'chrome', 4)
    for z in (-0.34, -0.46, -0.58, -0.70, -0.80): tige(m, K, (0.075, 0.745, z), (-0.075, 0.745, z), 0.006, 'metal_sombre', 4)
    # selle à ressorts
    m.pente(K, -0.025, 0.025, 0.905, 0.94, -0.10, 0.90, 0.95, -0.22, {'*': 'selle', 'yn': 'noir'}, xb=(-0.055, 0.055)); m.pente(K, -0.055, 0.055, 0.90, 0.95, -0.22, 0.905, 0.965, -0.36, {'*': 'selle', 'yn': 'noir'}, xb=(-0.085, 0.085))
    for x in (-0.05, 0.05): rond(m, K, (x, 0.885, -0.33), (0, 1, 0), 0.016, 0.05, 'ressort', 'metal', 6)
    # garde-boue arrière en quatre pans, feu, catadioptre
    pts = [(0.44, -0.145), (0.62, -0.24), (0.712, -0.40), (0.715, -0.60), (0.62, -0.77), (0.46, -0.865)]
    for (y0, z0), (y1, z1) in zip(pts, pts[1:]):
        dy, dz = y1 - y0, z1 - z0; l = math.hypot(dy, dz); ny, nz = -dz / l * 0.012, dy / l * 0.012
        m.hexa(K, [(-0.036, y0, z0), (0.036, y0, z0), (0.036, y1, z1), (-0.036, y1, z1), (-0.036, y0 + ny, z0 + nz), (0.036, y0 + ny, z0 + nz), (0.036, y1 + ny, z1 + nz), (-0.036, y1 + ny, z1 + nz)], C)
    m.boite(K, -0.030, 0.030, 0.630, 0.675, -0.805, -0.745, 'noir'); m.boite('&brakelights', -0.026, 0.026, 0.635, 0.670, -0.813, -0.805, 'feu_rouge')
    m.pente(K, -0.022, 0.022, 0.50, 0.53, -0.862, 0.50, 0.53, -0.852, {'*': 'noir', 'zn': 'feu_rouge'})
    # carter de chaîne, chaîne, pignon
    m.pente(K, 0.052, 0.060, 0.405, 0.425, 0.02, 0.385, 0.405, -0.46, C)
    for y0, y1 in ((0.395, 0.375), (0.225, 0.305)): m.pente(K, 0.044, 0.052, y0 - 0.006, y0 + 0.006, -0.06, y1 - 0.006, y1 + 0.006, ZAR, 'chaine')
    rond(m, K, (0.048, R, ZAR), (1, 0, 0), 0.036, 0.008, 'metal', 'metal', 10)
    # chargement : jerrican sanglé et couverture roulée ; pompe et gourde sur le cadre
    m.boite(K, -0.09, 0.09, 0.757, 0.93, -0.79, -0.60, 'bache'); m.boite(K, -0.03, 0.03, 0.93, 0.955, -0.73, -0.65, 'bache'); rond(m, K, (0.055, 0.94, -0.62), (0, 1, 0), 0.018, 0.03, 'metal_sombre', 'metal_sombre', 8)
    for z in (-0.755, -0.645): m.boite(K, -0.094, 0.094, 0.75, 0.935, z - 0.010, z + 0.010, 'ceinture')
    rond(m, K, (0, 0.812, -0.49), (1, 0, 0), 0.058, 0.24, 'tissu', 'tissu', 8)
    for x in (-0.07, 0.07): rond(m, K, (x, 0.812, -0.49), (1, 0, 0), 0.061, 0.018, 'ceinture', None, 8)
    p, q = add(mul(BOITIER, 0.62), mul(tete, 0.38)), add(mul(BOITIER, 0.30), mul(tete, 0.70)); up = (0, 0.036, -0.030)
    tige(m, K, add(p, up), add(q, up), 0.031, 'metal_sombre', 8, 'chrome'); tige(m, K, (0.026, 0.42, -0.095), (0.026, 0.66, -0.175), 0.011, 'noir', 6, 'chrome')
    # --- fourche : fourreaux, potence, guidon cintré, freins, sonnette, lampe
    for s in (1, -1):
        X = lambda v: s * v
        tige(m, F, AX(0.0, X(0.050)), AX(0.38, X(0.044)), 0.011, C, 6); rond(m, F, AX(0.0, X(0.064)), (1, 0, 0), 0.012, 0.016, 'chrome', 'chrome', 6)
        g = AX(0.72); y, z = g[1], g[2] + 0.03
        ligne(m, F, [(0, y, z), (X(0.08), y + 0.01, z), (X(0.17), y + 0.055, z - 0.03), (X(0.22), y + 0.055, z - 0.07)], 0.010, 'chrome', 6)
        tige(m, F, (X(0.20), y + 0.055, z - 0.055), (X(0.315), y + 0.045, z - 0.145), 0.016, 'caoutchouc', 8, 'noir'); tige(m, F, (X(0.195), y + 0.045, z - 0.01), (X(0.295), y + 0.03, z - 0.09), 0.005, 'chrome', 4)
        ligne(m, F, [(X(0.19), y + 0.05, z - 0.02), (X(0.12), y - 0.02, z + 0.07), (X(0.02), 0.70, AX(0.40)[2] + 0.05)], 0.004, 'noir', 4)
        tige(m, F, AX(0.0, X(0.052)), (X(0.036), 0.54, 0.86), 0.004, 'chrome', 4)
        m.boite(F, X(0.022), X(0.036), 0.645, 0.70, AX(0.37)[2] + 0.02, AX(0.37)[2] + 0.045, 'caoutchouc')
    p = AX(0.37); m.boite(F, -0.055, 0.055, p[1] - 0.012, p[1] + 0.022, p[2] - 0.02, p[2] + 0.02, C)
    tige(m, F, AX(0.60), AX(0.72), 0.014, 'chrome', 8); tige(m, F, AX(0.71), (0, g[1], g[2] + 0.03), 0.017, 'metal_sombre', 6)
    rond(m, F, (0.10, g[1] + 0.045, g[2] + 0.02), (0, 1, 0), 0.024, 0.026, 'chrome', 'chrome', 10)
    pts = [(0.70, 0.40), (0.715, 0.56), (0.665, 0.74), (0.55, 0.87)]
    for (y0, z0), (y1, z1) in zip(pts, pts[1:]):
        m.pente(F, -0.036, 0.036, y0, y0 + 0.012, z0, y1, y1 + 0.012, z1, C)
    tige(m, F, AX(0.42), (0, 0.775, 0.55), 0.007, 'metal_sombre', 4); rond(m, F, (0, 0.785, 0.565), (0, 0, 1), 0.036, 0.055, 'chrome', 'noir', 10); rond(m, '&headlights', (0, 0.785, 0.595), (0, 0, 1), 0.031, 0.008, 'phare', 'phare', 10)
    tige(m, 'bequille', (0.055, 0.30, -0.30), (0.20, 0.03, -0.26), 0.008, 'chrome', 6); m.boite('bequille', 0.185, 0.225, 0.018, 0.028, -0.285, -0.235, 'caoutchouc')
    return m, a


def pedalier():
    """Manivelles, plateau et pédales ; origine = axe du boîtier de pédalier."""
    a = Atlas(); m = Modele(a); O = 'pedalier'
    rond(m, O, (0, 0, 0), (1, 0, 0), 0.014, 0.17, 'chrome', 'chrome', 8)
    m.tore(O, (0.048, 0, 0), (1, 0, 0), 0.082, 0.012, 16, 'chaine')
    for k in range(5):
        t = 2 * math.pi * k / 5; tige(m, O, (0.048, 0, 0), (0.048, 0.08 * math.cos(t), 0.08 * math.sin(t)), 0.007, 'chrome', 4)
    for s in (1, -1):
        X = lambda v: s * v
        m.pente(O, X(0.072), X(0.088), -0.012, 0.012, -0.012 * s, -0.010, 0.010, 0.165 * s, 'chrome')
        m.boite('pedale_g' if s > 0 else 'pedale_d', X(0.092), X(0.175), -0.012, 0.012, 0.165 * s - 0.035, 0.165 * s + 0.035, {'*': 'noir', 'yp': 'caoutchouc', 'yn': 'caoutchouc'})
    return m, a


def roue():
    a = Atlas(); m = Modele(a); O = 'roue'
    roue_pneu(m, O, R, 0.05, 'chrome', 20); rayons(m, O, 0.02, R - 0.045, 0.028, 16)
    rond(m, O, (0, 0, 0), (1, 0, 0), 0.022, 0.08, 'chrome', 'metal_sombre', 8)
    m.boite(O, -0.004, 0.004, 0.19, 0.24, -0.02, 0.02, 'clignotant')
    return m, a


if __name__ == '__main__': ecrire('velo', velo, (('pedalier', pedalier), ('roue_velo', roue)), sys.argv[1])
