# Camion bâché Atheria : porteur à cabine avancée, plateau à ridelles sous bâche, cabine couchette détaillée.
from fab import Modele, Atlas
from habitacle import poste, contre_porte, plafond

C, CB, CD, J = 'carrosserie', 'carrosserie_bas', 'carrosserie_dessus', 'joint'
VARIANTES = ('_vert', '_bleu', '_gris', '_sable')


def construire():
    a = Atlas(); m = Modele(a)
    B, I = 'body', 'interieur'
    W = 1.20
    ZF, ZCR = 4.12, 2.40          # face avant, dos de cabine
    YS, YC, YT = 0.86, 1.62, 2.62  # plancher, ceinture, pavillon
    ZWB, ZWT = 4.08, 3.96          # pare-brise bas / haut (presque vertical)
    RF, RA, YA = 3.05, 0.58, 0.62
    ZR = -4.02
    YP = 0.96                      # plateau
    WB = 1.24                      # demi-largeur de caisse
    for s in (1, -1):
        X = lambda v: s * v
        tin = 'xn' if s > 0 else 'xp'
        # --- cabine ---
        m.boite(B, X(W - 0.05), X(W), YA, YC, ZCR, ZF - 0.06, {'*': C, 'yn': 'noir', tin: 'portiere'})
        m.boite(B, X(W - 0.05), X(W), 0.30, YA, ZCR, RF - RA, {'*': C, 'yn': CB})
        m.boite(B, X(W - 0.05), X(W), 0.30, YA, RF + RA, ZF - 0.06, {'*': C, 'yn': CB})
        m.boite(B, X(W - 0.05), X(W), YC, YT, ZCR, ZCR + 0.12, C)
        m.boite(B, X(W - 0.05), X(W), YC, YT, 3.88, ZF - 0.06, {'*': C, tin: 'plastique_gris'})
        m.boite(B, X(W - 0.05), X(W), YT - 0.12, YT, ZCR + 0.12, 3.88, C)
        m.boite('window_cote', X(W - 0.03), X(W - 0.02), YC, YT - 0.12, ZCR + 0.12, 3.88, '@verre', sauf=('yp', 'yn', 'zn', 'zp'))
        m.boite(B, X(W - 0.01), X(W + 0.012), YC - 0.03, YC, ZCR + 0.12, 3.88, 'noir')
        m.boite(B, X(W - 0.002), X(W + 0.008), 0.66, YT - 0.10, 3.05, 3.065, J)
        m.boite(B, X(W - 0.002), X(W + 0.008), 0.66, YT - 0.10, 3.86, 3.875, J)
        m.boite(B, X(W), X(W + 0.022), 1.40, 1.44, 3.10, 3.26, 'plastique')
        # garde-boue avant, marchepieds, poignée de montée
        m.boite(B, X(W - 0.01), X(W + 0.06), YA - 0.02, YA + 0.06, RF - RA + 0.08, RF + RA - 0.08, 'noir')
        m.pente(B, X(W - 0.01), X(W + 0.06), YA - 0.02, YA + 0.06, RF + RA - 0.08, 0.30, 0.38, RF + RA + 0.02, 'noir')
        m.pente(B, X(W - 0.01), X(W + 0.06), YA - 0.02, YA + 0.06, RF - RA + 0.08, 0.30, 0.38, RF - RA - 0.02, 'noir')
        m.boite(B, X(0.72), X(0.75), 0.0, YA, RF - RA, RF + RA, 'noir')
        m.boite(B, X(0.72), X(W - 0.05), YA - 0.02, YA, RF - RA, RF + RA, 'noir')
        for y in (0.20, 0.52):
            m.boite(B, X(W - 0.22), X(W + 0.02), y, y + 0.05, 3.30, 3.80, {'*': 'metal_sombre', 'yp': 'tapis'})
        m.boite(B, X(W - 0.04), X(W + 0.02), 0.10, 0.60, 3.30, 3.34, 'noir'); m.boite(B, X(W - 0.04), X(W + 0.02), 0.10, 0.60, 3.76, 3.80, 'noir')
        m.boite(B, X(W), X(W + 0.04), 1.00, 1.90, 3.94, 3.98, 'chrome')
        # grands rétroviseurs
        m.boite(B, X(W - 0.02), X(W + 0.20), 2.00, 2.04, 3.96, 4.00, 'noir')
        m.boite(B, X(W + 0.18), X(W + 0.24), 1.55, 2.25, 3.92, 4.02, {'*': 'noir', 'zn': 'retro'})
        # phares dans le pare-chocs, clignotants, feux de gabarit
        m.boite('&headlights', X(0.66), X(1.02), 0.32, 0.50, ZF + 0.06, ZF + 0.11, 'phare')
        m.boite(B, X(1.02), X(W + 0.02), 0.32, 0.50, ZF + 0.06, ZF + 0.11, 'clignotant')
        m.boite(B, X(W - 0.10), X(W), YT + 0.02, YT + 0.08, ZF - 0.12, ZF - 0.04, 'clignotant')
        # cabine intérieure
        contre_porte(m, s, W - 0.05, YS + 0.04, YC, 3.07, 3.86)
        m.boite(I, X(W - 0.10), X(W - 0.07), YS + 0.50, YT - 0.20, ZCR + 0.14, ZCR + 0.20, 'ceinture')
        # --- châssis : longerons, réservoir, coffre à batteries, garde-boue de l'essieu tandem ---
        m.boite(B, X(0.36), X(0.48), 0.24, 0.52, ZR + 0.10, ZF - 0.30, 'noir')
        m.boite(B, X(WB), X(WB + 0.02), 0.62, 1.02, -3.62, -1.23, 'noir')
        m.boite(B, X(0.75), X(WB), 0.62, 0.66, -3.62, -1.23, 'noir')
        m.boite(B, X(0.86), X(0.92), 0.06, 0.62, -3.66, -3.62, 'caoutchouc')
        # --- caisse : ridelles peintes, bâche sur arceaux ---
        m.boite(B, X(WB - 0.05), X(WB), YP, YP + 0.50, ZR, 2.20, {'*': C, tin: 'bois'})
        for z in (-3.20, -2.40, -1.60, -0.80, 0.0, 0.80, 1.60):
            m.boite(B, X(WB), X(WB + 0.02), YP, YP + 0.50, z, z + 0.05, 'metal_sombre')
        m.boite(B, X(WB - 0.04), X(WB + 0.01), YP + 0.50, 3.00, ZR + 0.02, 2.18, {'*': 'bache', tin: 'bache'})
        for z in (-3.60, -2.60, -1.60, -0.60, 0.40, 1.40):
            m.boite(B, X(WB + 0.01), X(WB + 0.02), YP + 0.50, 3.00, z, z + 0.04, 'caoutchouc')   # sangles de bâche
        m.boite(B, X(WB + 0.01), X(WB + 0.03), YP + 0.48, YP + 0.53, ZR, 2.20, 'caoutchouc')
        m.boite('&brakelights', X(WB - 0.30), X(WB - 0.04), 0.40, 0.56, ZR - 0.06, ZR - 0.02, 'feu_rouge')
        m.boite(B, X(WB - 0.42), X(WB - 0.30), 0.40, 0.56, ZR - 0.06, ZR - 0.02, 'clignotant')
        m.boite(B, X(WB - 0.04), X(WB + 0.02), 2.60, 2.66, -2.0, -1.90, 'clignotant')
    # cabine : plancher, dos, face avant, pavillon, déflecteur
    m.boite(B, -W + 0.05, W - 0.05, 0.40, YS, ZCR, ZF - 0.06, {'*': CB, 'yp': 'tapis'})
    m.boite(B, -W + 0.05, W - 0.05, YS, YT, ZCR, ZCR + 0.06, {'*': C, 'zp': 'portiere'})
    m.boite('window_avant', -0.40, 0.40, 1.95, 2.25, ZCR - 0.005, ZCR + 0.065, '@verre', sauf=('xp', 'xn', 'yp', 'yn'))
    m.boite(B, -W + 0.04, W - 0.04, 0.30, YC - 0.08, ZF - 0.06, ZF, C)
    m.boite(B, -0.90, 0.90, 0.80, 1.40, ZF, ZF + 0.03, 'calandre')
    m.boite(B, -0.20, 0.20, 1.44, 1.52, ZF, ZF + 0.02, 'chrome')
    m.pente('window_avant', -W + 0.06, W - 0.06, YC - 0.08, YC - 0.06, ZWB, YT - 0.02, YT, ZWT, '@verre', sauf=('xp', 'xn'))
    m.boite(B, -W + 0.04, W - 0.04, YC - 0.12, YC - 0.06, ZWB - 0.04, ZF + 0.02, 'noir')
    for x in (-0.10, -0.80):
        m.boite(B, x, x + 0.70, YC - 0.04, YC - 0.02, ZWB + 0.02, ZWB + 0.04, 'noir')
    m.boite(B, -W, W, YT, YT + 0.06, ZCR, ZF, {'*': C, 'yp': CD, 'yn': 'ciel'})
    m.pente(B, -W + 0.10, W - 0.10, YT + 0.06, YT + 0.08, ZF - 0.30, YT + 0.40, YT + 0.42, ZCR + 0.30, {'*': C, 'yp': CD})   # déflecteur
    m.boite(B, -W + 0.12, W - 0.12, YT + 0.06, YT + 0.42, ZCR + 0.28, ZCR + 0.32, C)
    m.boite('&gyro_orange', -0.16, 0.16, YT + 0.42, YT + 0.56, ZCR + 0.40, ZCR + 0.60, 'gyro_orange')
    m.boite(B, -W - 0.04, W + 0.04, 0.24, 0.56, ZF - 0.02, ZF + 0.06, {'*': 'metal_sombre', 'yp': 'noir'})   # pare-chocs
    m.boite(B, -0.26, 0.26, 0.60, 0.72, ZF + 0.00, ZF + 0.015, 'plaque')
    m.boite(B, -0.12, 0.12, 0.12, 0.24, ZF - 0.04, ZF + 0.10, 'metal_sombre')
    # échappement vertical derrière la cabine
    m.prisme(B, (-0.95, 2.20, ZCR - 0.12), (0, 1, 0), 0.06, 2.60, 8, 'metal_sombre', 'noir')
    m.prisme(B, (-0.95, 1.90, ZCR - 0.12), (0, 1, 0), 0.09, 0.80, 8, 'grille_fine', 'noir')
    # réservoir et coffre à batteries (côtés)
    m.prisme(B, (-0.84, 0.40, 1.40), (0, 0, 1), 0.22, 1.00, 10, 'metal', 'metal_sombre')
    m.boite(B, 0.60, 1.05, 0.22, 0.58, 1.10, 1.70, {'*': 'noir', 'yp': 'tapis'})
    # roue de secours sous le plateau
    m.prisme(B, (0.0, 0.50, 0.60), (0, 1, 0), 0.42, 0.24, 12, 'caoutchouc', 'metal_sombre')
    # plateau, tablier avant, ridelle arrière, bâche arrière relevée, pare-cycliste, plaque
    m.boite(B, -WB, WB, YP - 0.10, YP, ZR, 2.24, {'*': 'noir', 'yp': 'bois'})
    m.boite(B, -WB + 0.05, WB - 0.05, YP, 3.00, 2.16, 2.24, {'*': 'bache', 'zn': 'bache'})
    m.boite(B, -WB, WB, 2.98, 3.06, ZR, 2.24, {'*': 'bache', 'yn': 'bache'})
    for z in (-3.20, -2.00, -0.80, 0.40, 1.60):
        m.boite(B, -WB + 0.06, WB - 0.06, 2.90, 2.96, z, z + 0.05, 'metal_sombre')
    m.boite(B, -WB + 0.05, WB - 0.05, YP, YP + 0.50, ZR, ZR + 0.05, {'*': C, 'zp': 'bois'})
    m.boite(B, -0.10, 0.10, YP + 0.30, YP + 0.40, ZR - 0.02, ZR, 'chrome')
    m.boite(B, -WB + 0.05, WB - 0.05, 2.50, 3.00, ZR - 0.02, ZR + 0.02, 'bache')        # bâche roulée en haut
    m.prisme(B, (0, 2.48, ZR + 0.00), (1, 0, 0), 0.08, 2 * WB - 0.12, 8, 'bache', 'bache')
    m.boite(B, -WB, WB, 0.18, 0.30, ZR - 0.06, ZR, 'metal_sombre')
    for x in (-WB + 0.10, WB - 0.14):
        m.boite(B, x, x + 0.04, 0.18, YP - 0.10, ZR - 0.04, ZR, 'metal_sombre')
    m.boite(B, -0.26, 0.26, 0.34, 0.46, ZR - 0.07, ZR - 0.06, 'plaque')
    # chargement visible par l'arrière : caisses, fûts, sacs
    m.boite(I, -1.05, -0.35, YP, YP + 0.60, -3.70, -3.00, {'*': 'bois', 'yp': 'bois'})
    m.boite(I, -0.95, -0.45, YP + 0.60, YP + 1.05, -3.60, -3.10, 'bois')
    for x, z in ((0.55, -3.55), (0.95, -3.55), (0.75, -3.10)):
        m.prisme(I, (x, YP + 0.45, z), (0, 1, 0), 0.20, 0.90, 10, 'rouille_brute', 'metal_sombre')
    m.boite(I, -1.10, 1.10, YP, YP + 0.80, -2.60, -1.40, {'*': 'bache', 'yp': 'bache'})
    m.boite(I, -0.20, 0.50, YP, YP + 0.30, -2.95, -2.65, 'tissu')
    # cabine : poste, couchette, console de pavillon
    poste(m, (0.55, 1.64, 3.6), (0.0, -2.007, 2.229), W - 0.07, YS, ZF - 0.08, zmax=ZWB - 0.04, rayon=0.21)
    m.boite(I, -W + 0.06, W - 0.06, YS, YS + 0.40, ZCR + 0.06, ZCR + 0.62, {'*': 'portiere', 'yp': 'tissu'})   # couchette
    m.boite(I, -W + 0.06, W - 0.06, YS + 0.40, YS + 0.52, ZCR + 0.06, ZCR + 0.56, 'tissu')
    m.boite(I, -0.90, -0.60, YS + 0.52, YS + 0.62, ZCR + 0.10, ZCR + 0.40, 'tissu')
    for x in (-0.50, 0.10):
        m.boite(I, x, x + 0.40, YS + 0.05, YS + 0.30, ZCR + 0.61, ZCR + 0.62, J)
    m.boite(I, -W + 0.06, W - 0.06, YT - 0.30, YT - 0.02, ZCR + 0.06, ZCR + 0.50, {'*': 'plastique', 'zp': 'portiere'})
    m.boite(I, -0.80, 0.80, YT - 0.08, YT - 0.02, 3.70, 3.90, {'*': 'plastique', 'yn': 'plastique_gris'})   # console de pavillon
    plafond(m, W - 0.06, YT - 0.02, ZCR + 0.50, 3.58)
    return m, a


if __name__ == '__main__':
    import sys, os
    from peint import peindre
    out = sys.argv[1]
    m, a = construire()
    os.makedirs(f'{out}/objmodels/vehicles', exist_ok=True); os.makedirs(f'{out}/textures/vehicles', exist_ok=True)
    n = m.ecrire(f'{out}/objmodels/vehicles/camion.obj')
    for v in VARIANTES:
        peindre(a, v, f'{out}/textures/vehicles/camion{v}.png')
    print('faces', n, 'tuiles', len(a.pos))
