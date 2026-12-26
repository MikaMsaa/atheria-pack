# Pick-up Atheria : cabine simple, benne en bois, carrosserie moyennement détaillée, cabine détaillée.
# Garde roues, sièges, moteur, emplacement de chargement, feux et volant du JSON (atheriavh:pickup).
from fab import Modele, Atlas
from habitacle import poste, contre_porte, plafond

C, CB, CD, J = 'carrosserie', 'carrosserie_bas', 'carrosserie_dessus', 'joint'
VARIANTES = ('_rouge', '_bleu', '_blanc', '_vert', '_jaune', '_gris', '_noir', '_beige', '_rouille', '_brulee')


def construire():
    a = Atlas(); m = Modele(a)
    B = 'body'
    W = 0.98
    ZF, ZR = 2.50, -2.52
    YB, YC, YT = 0.02, 0.84, 1.54
    RF, RR, RA, YA = 1.65, -1.55, 0.46, 0.48
    ZCF, ZCR = 1.12, -0.34          # cabine : bas du pare-brise, cloison arrière
    ZTF, ZTR = 0.64, -0.30          # pavillon
    YBN = 0.52                      # plancher de benne
    for s in (1, -1):
        X = lambda v: s * v
        tin = 'xn' if s > 0 else 'xp'
        # flancs de cabine (porte) et bas de caisse
        m.boite(B, X(W - 0.05), X(W), YB, YC, ZCR, RF - RA, {'*': C, 'yn': CB, tin: 'portiere'})
        m.boite(B, X(W - 0.05), X(W + 0.005), YB, 0.16, ZCR, RF - RA, CB)
        # marchepied
        m.boite(B, X(W - 0.02), X(W + 0.10), 0.12, 0.16, ZCR + 0.05, RF - RA - 0.05, {'*': 'noir', 'yp': 'tapis'})
        m.boite(B, X(W - 0.06), X(W - 0.02), 0.06, 0.14, 0.10, 0.14, 'noir'); m.boite(B, X(W - 0.06), X(W - 0.02), 0.06, 0.14, 0.80, 0.84, 'noir')
        # ailes avant, nez
        m.boite(B, X(W - 0.06), X(W), YA, YC, RF - RA, RF + RA, {'*': C, 'yn': 'noir'})
        m.boite(B, X(W - 0.06), X(W), YB + 0.06, YC, RF + RA, ZF - 0.06, {'*': C, 'yn': CB})
        # passages de roue : lèvre élargie (style tout-terrain), fond noir
        for z0, z1 in ((RF - RA, RF + RA), (RR - RA, RR + RA)):
            m.boite(B, X(W - 0.01), X(W + 0.05), YA - 0.02, YA + 0.06, z0 + 0.10, z1 - 0.10, 'plastique')
            m.pente(B, X(W - 0.01), X(W + 0.05), YA - 0.02, YA + 0.06, z0 + 0.10, 0.20, 0.28, z0 - 0.02, 'plastique')
            m.pente(B, X(W - 0.01), X(W + 0.05), YA - 0.02, YA + 0.06, z1 - 0.10, 0.20, 0.28, z1 + 0.02, 'plastique')
            m.boite(B, X(0.52), X(0.55), 0.0, YA, z0, z1, 'noir')
            m.boite(B, X(0.52), X(W - 0.06), YA - 0.02, YA, z0, z1, 'noir')
        # benne : ridelles, passage de roue intérieur, bavette
        m.boite(B, X(W - 0.05), X(W), YB + 0.06, 1.06, ZR + 0.04, RR - RA, {'*': C, 'yn': CB})
        m.boite(B, X(W - 0.05), X(W), YA, 1.06, RR - RA, RR + RA, {'*': C, 'yn': 'noir'})
        m.boite(B, X(W - 0.05), X(W), YB + 0.06, 1.06, RR + RA, ZCR - 0.06, {'*': C, 'yn': CB})
        m.boite(B, X(W - 0.07), X(W + 0.01), 1.06, 1.10, ZR + 0.02, ZCR - 0.06, 'noir')        # chapeau de ridelle
        m.boite(B, X(W - 0.32), X(W - 0.05), YBN, YA + 0.06, RR - RA + 0.04, RR + RA - 0.04, {'*': C, 'yp': 'metal_sombre'})
        for z in (ZR + 0.40, -1.00, ZCR - 0.30):
            m.boite(B, X(W - 0.07), X(W - 0.05), YBN, 1.06, z, z + 0.04, 'metal_sombre')       # arceaux de ridelle
        m.boite(B, X(0.72), X(0.92), -0.10, 0.30, ZR + 0.20, ZR + 0.23, 'caoutchouc')         # bavette
        # joints, poignée, rétro, baguette
        m.boite(B, X(W - 0.002), X(W + 0.008), 0.16, YC, ZCR + 0.02, ZCR + 0.035, J)
        m.boite(B, X(W - 0.002), X(W + 0.008), 0.16, YC, RF - RA - 0.02, RF - RA - 0.005, J)
        m.boite(B, X(W), X(W + 0.022), 0.70, 0.735, -0.10, 0.03, 'chrome')
        m.boite(B, X(W - 0.02), X(W + 0.06), 0.88, 0.94, 1.02, 1.10, 'noir')
        m.boite(B, X(W + 0.04), X(W + 0.20), 0.86, 1.08, 1.00, 1.08, {'*': 'noir', 'zn': 'retro'})
        m.boite(B, X(W), X(W + 0.02), 0.40, 0.46, ZCR + 0.04, RF - RA - 0.06, 'plastique')
        m.boite(B, X(W - 0.10), X(W - 0.06), YC - 0.01, YC + 0.005, RF - RA - 0.05, ZF - 0.06, J)
        # montants, vitres (rentrée légère)
        def xg(y): return (W - 0.05) + (0.88 - (W - 0.05)) * (y - YC) / (YT - YC)
        def hx(obj, zb0, zb1, zt0, zt1, ep, t, y0=YC, y1=YT):
            c = [(X(xg(y0) - ep), y0, zb0), (X(xg(y0)), y0, zb0), (X(xg(y0)), y0, zb1), (X(xg(y0) - ep), y0, zb1),
                 (X(xg(y1) - ep), y1, zt0), (X(xg(y1)), y1, zt0), (X(xg(y1)), y1, zt1), (X(xg(y1) - ep), y1, zt1)]
            m.hexa(obj, c, t)
        hx(B, ZCF - 0.08, ZCF, ZTF - 0.08, ZTF, 0.07, {'*': C, tin: 'plastique_gris'})
        hx(B, ZCR, ZCR + 0.16, ZTR, ZTR + 0.12, 0.07, {'*': C, tin: 'plastique_gris'})
        hx('window_cote', ZCR + 0.16, ZCF - 0.08, ZTR + 0.12, ZTF - 0.08, 0.01, '@verre', YC + 0.03, YT - 0.02)
        m.boite(B, X(W - 0.07), X(W), YC, YC + 0.035, ZCR, ZCF, 'noir')
        m.boite(B, X(0.86), X(0.90), YT - 0.03, YT + 0.02, ZTR, ZTF, 'noir')
        # feux : phares carrés dans la calandre, clignotants d'angle, feux AR verticaux sur la ridelle
        m.boite('&headlights', X(0.56), X(0.84), 0.60, 0.80, ZF - 0.02, ZF + 0.03, 'phare')
        m.boite(B, X(0.84), X(W + 0.005), 0.60, 0.74, ZF - 0.10, ZF + 0.02, 'clignotant')
        m.boite('&brakelights', X(W - 0.10), X(W + 0.005), 0.62, 0.98, ZR - 0.01, ZR + 0.03, 'feu_rouge')
        m.boite(B, X(W - 0.10), X(W + 0.005), 0.52, 0.62, ZR - 0.01, ZR + 0.03, 'recul')
        # cabine intérieure
        contre_porte(m, s, W - 0.05, 0.22, YC, ZCR + 0.04, RF - RA - 0.08)
        m.boite('interieur', X(0.84), X(0.87), 0.40, YT - 0.10, ZCR + 0.04, ZCR + 0.10, 'ceinture')
        m.boite('interieur', X(0.84), X(0.88), 1.16, 1.22, ZCR + 0.04, ZCR + 0.12, 'metal_sombre')
        # essuie-glaces
        m.boite(B, X(0.05), X(0.58), YC + 0.07, YC + 0.09, ZCF + 0.01, ZCF + 0.03, 'noir')

    # plancher de cabine, cloison, compartiment moteur, capot
    m.boite(B, -W + 0.05, W - 0.05, YB, 0.20, ZCR, ZCF, {'*': CB, 'yp': 'moquette'})
    m.boite(B, -W + 0.05, W - 0.05, 0.20, YT, ZCR - 0.06, ZCR, {'*': C, 'zp': 'portiere'}, sauf=('yp',))
    m.boite('window_arriere', -0.52, 0.52, 1.02, 1.40, ZCR - 0.065, ZCR + 0.005, '@verre', sauf=('xp', 'xn', 'yp', 'yn'))
    m.boite(B, -0.56, 0.56, 1.40, 1.44, ZCR - 0.07, ZCR + 0.01, 'noir'); m.boite(B, -0.56, 0.56, 0.98, 1.02, ZCR - 0.07, ZCR + 0.01, 'noir')
    m.boite(B, -0.86, 0.86, 0.10, YC - 0.12, ZCF, ZF - 0.06, 'noir')
    m.pente(B, -W + 0.06, W - 0.06, YC - 0.02, YC + 0.035, ZCF + 0.02, YC - 0.06, YC - 0.005, ZF - 0.04, {'*': C, 'yp': CD, 'yn': 'noir'})
    for x in (-0.42, 0.42):
        m.boite(B, x - 0.03, x + 0.03, YC + 0.03, YC + 0.04, ZCF + 0.20, ZF - 0.10, CD)    # nervures de capot
    m.boite(B, -W + 0.06, W - 0.06, YC - 0.02, YC + 0.045, ZCF - 0.04, ZCF + 0.02, J)
    m.pente('window_avant', -0.90, 0.90, YC + 0.035, YC + 0.045, ZCF, YT - 0.01, YT, ZTF + 0.01, '@verre', xb=(-0.86, 0.86), sauf=('xp', 'xn'))
    # pavillon, ciel, plafonnier ; feux de gabarit
    m.boite(B, -0.89, 0.89, YT, YT + 0.05, ZTR, ZTF, {'*': C, 'yp': CD, 'yn': 'ciel'})
    for x in (-0.3, 0.0, 0.3):
        m.boite(B, x - 0.05, x + 0.05, YT + 0.05, YT + 0.08, ZTF - 0.08, ZTF - 0.02, 'clignotant')
    plafond(m, 0.88, YT, ZTR, ZTF, ZTF - 0.08)
    # face avant : calandre pleine largeur, pare-chocs chromé, plaque
    m.boite(B, -W + 0.04, W - 0.04, YB + 0.10, YC - 0.04, ZF - 0.08, ZF - 0.04, C)
    m.boite(B, -0.56, 0.56, 0.48, 0.80, ZF - 0.04, ZF + 0.01, 'calandre')
    m.boite(B, -0.58, 0.58, 0.80, 0.83, ZF - 0.04, ZF + 0.02, 'chrome')
    m.boite(B, -W - 0.02, W + 0.02, 0.24, 0.44, ZF - 0.02, ZF + 0.12, {'*': 'chrome', 'yp': 'metal'})
    m.boite(B, -0.26, 0.26, 0.26, 0.40, ZF + 0.12, ZF + 0.13, 'plaque')
    m.boite(B, -0.90, 0.90, YB + 0.02, 0.24, ZF - 0.10, ZF + 0.02, 'noir')
    for x in (-0.6, 0.6):
        m.boite(B, x - 0.05, x + 0.05, 0.36, 0.42, ZF + 0.12, ZF + 0.17, 'metal_sombre')      # crochets de remorquage
    # benne : plancher bois, tablier, hayon, attelage
    m.boite(B, -W + 0.05, W - 0.05, 0.40, YBN, ZR + 0.04, ZCR - 0.06, {'*': CB, 'yp': 'bois'})
    for x in (-0.6, -0.2, 0.2, 0.6):
        m.boite(B, x - 0.02, x + 0.02, YBN, YBN + 0.015, ZR + 0.06, ZCR - 0.08, 'metal_sombre')
    m.boite(B, -W + 0.05, W - 0.05, YB + 0.08, 0.40, ZR + 0.20, ZCR - 0.06, 'noir')
    m.boite(B, -W + 0.03, W - 0.03, YBN, 1.04, ZR, ZR + 0.05, {'*': C, 'zp': C})
    m.boite(B, -0.12, 0.12, 0.92, 0.98, ZR - 0.012, ZR, 'chrome')
    m.boite(B, -W + 0.08, W - 0.08, 1.02, 1.04, ZR - 0.005, ZR, J)
    m.boite(B, -W - 0.02, W + 0.02, 0.24, 0.40, ZR - 0.10, ZR + 0.02, {'*': 'chrome', 'yp': 'metal'})
    m.boite(B, -0.26, 0.26, 0.42, 0.52, ZR - 0.012, ZR, 'plaque')
    m.boite(B, -0.06, 0.06, 0.22, 0.30, ZR - 0.28, ZR - 0.10, 'metal_sombre')
    m.prisme(B, (0.0, 0.32, ZR - 0.26), (0, 1, 0), 0.04, 0.06, 8, 'chrome', 'chrome')
    m.prisme(B, (-0.55, 0.12, ZR + 0.10), (0, 0, 1), 0.04, 0.24, 8, 'metal_sombre', 'noir')
    # antenne d'aile
    m.boite(B, 0.92, 0.935, YC, YC + 0.70, ZCF + 0.05, ZCF + 0.065, 'noir')
    # poste de conduite (centre/axe du volant = JSON) ; banquette = deux sièges MTS, on habille l'arrière
    poste(m, (0.4, 1.01, 0.66), (0.0, -1.721, 2.457), 0.90, 0.20, ZCF + 0.06)
    m.boite('interieur', -0.88, 0.88, 0.20, 0.30, ZCR, ZCR + 0.18, {'*': 'moquette', 'yp': 'plastique'})
    return m, a


if __name__ == '__main__':
    import sys, os
    from peint import peindre
    out = sys.argv[1]
    m, a = construire()
    os.makedirs(f'{out}/objmodels/vehicles', exist_ok=True); os.makedirs(f'{out}/textures/vehicles', exist_ok=True)
    n = m.ecrire(f'{out}/objmodels/vehicles/pickup.obj')
    for v in VARIANTES:
        peindre(a, v, f'{out}/textures/vehicles/pickup{v}.png')
    print('faces', n, 'tuiles', len(a.pos))
