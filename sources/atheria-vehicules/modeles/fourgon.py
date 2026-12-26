# Fourgon Atheria : utilitaire tôlé à capot court, porte latérale, portes arrière battantes, soute aménagée.
from fab import Modele, Atlas
from habitacle import poste, contre_porte, plafond

C, CB, CD, J = 'carrosserie', 'carrosserie_bas', 'carrosserie_dessus', 'joint'
VARIANTES = ('_rouge', '_bleu', '_blanc', '_vert', '_jaune', '_gris', '_noir', '_beige', '_rouille', '_brulee')


def construire():
    a = Atlas(); m = Modele(a)
    B, I = 'body', 'interieur'
    W = 1.06
    ZF, ZR = 2.46, -2.50
    YB, YT = 0.00, 2.08
    YH = 1.20                 # dessus du capot / ceinture avant
    YC = 1.28                 # ceinture des vitres de cabine
    RF, RR, RA, YA = 1.60, -1.50, 0.46, 0.48
    ZCF = 1.50                # bas du pare-brise
    ZTF = 1.02                # haut du pare-brise
    ZP = 0.10                 # cloison cabine / soute
    YS, YSO = 0.55, 0.42      # plancher cabine, plancher de soute
    for s in (1, -1):
        X = lambda v: s * v
        tin = 'xn' if s > 0 else 'xp'
        # flanc complet (tôle), découpé aux roues
        zA = lambda y: ZCF + (ZTF - ZCF) * (y - YH) / (YT - YH)
        m.boite(B, X(W - 0.05), X(W), YB + 0.06, YT, RR + RA, ZP, {'*': C, 'yn': CB, tin: 'tole_int'}, sauf=('yp',))
        m.boite(B, X(W - 0.05), X(W), YB + 0.06, YC, ZP, RF - RA, {'*': C, 'yn': CB, tin: 'portiere'})
        m.boite(B, X(W - 0.05), X(W), YA, YC, RF - RA, zA(YC), {'*': C, 'yn': 'noir', tin: 'portiere'})
        m.boite(B, X(W - 0.05), X(W), YA, YH, zA(YC), RF + RA, {'*': C, 'yn': 'noir'})
        # au-dessus de la ceinture : montant milieu, encadrement, vitre qui suit le montant de pare-brise
        m.boite(B, X(W - 0.05), X(W), YC, YT, ZP, ZP + 0.08, C)
        m.hexa(B, [(X(W - 0.05), YT - 0.12, ZP + 0.08), (X(W), YT - 0.12, ZP + 0.08), (X(W), YT - 0.12, zA(YT - 0.12)), (X(W - 0.05), YT - 0.12, zA(YT - 0.12)),
                   (X(W - 0.05), YT, ZP + 0.08), (X(W), YT, ZP + 0.08), (X(W), YT, ZTF), (X(W - 0.05), YT, ZTF)], C)
        m.boite(B, X(W - 0.05), X(W), YB + 0.08, YH, RF + RA, ZF - 0.06, {'*': C, 'yn': CB})
        m.boite(B, X(W - 0.05), X(W), YA, YT, RR - RA, RR + RA, {'*': C, 'yn': 'noir', tin: 'tole_int'}, sauf=('yp',))
        m.boite(B, X(W - 0.05), X(W), YB + 0.08, YT, ZR + 0.04, RR - RA, {'*': C, 'yn': CB, tin: 'tole_int'}, sauf=('yp',))
        for z0, z1 in ((RF - RA, RF + RA), (RR - RA, RR + RA)):
            m.boite(B, X(W - 0.01), X(W + 0.03), YA - 0.02, YA + 0.05, z0 + 0.10, z1 - 0.10, 'plastique')
            m.pente(B, X(W - 0.01), X(W + 0.03), YA - 0.02, YA + 0.05, z0 + 0.10, 0.14, 0.21, z0 - 0.01, 'plastique')
            m.pente(B, X(W - 0.01), X(W + 0.03), YA - 0.02, YA + 0.05, z1 - 0.10, 0.14, 0.21, z1 + 0.01, 'plastique')
            m.boite(B, X(0.55), X(0.58), 0.0, YA, z0, z1, 'noir')
            m.boite(B, X(0.55), X(W - 0.05), YA - 0.02, YA, z0, z1, 'noir')
        # porte de cabine : joints, poignée, vitre, rétro « bras long »
        m.boite(B, X(W - 0.002), X(W + 0.008), 0.30, YT - 0.10, ZP + 0.05, ZP + 0.065, J)
        m.boite(B, X(W), X(W + 0.022), 1.06, 1.095, ZP + 0.14, ZP + 0.28, 'plastique')
        m.hexa('window_cote', [(X(W - 0.03), YC, ZP + 0.08), (X(W - 0.02), YC, ZP + 0.08), (X(W - 0.02), YC, zA(YC)), (X(W - 0.03), YC, zA(YC)),
                               (X(W - 0.03), YT - 0.12, ZP + 0.08), (X(W - 0.02), YT - 0.12, ZP + 0.08), (X(W - 0.02), YT - 0.12, zA(YT - 0.12)), (X(W - 0.03), YT - 0.12, zA(YT - 0.12))], '@verre')
        m.boite(B, X(W - 0.01), X(W + 0.012), YC - 0.03, YC, ZP + 0.08, zA(YC), 'noir')
        m.boite(B, X(W - 0.02), X(W + 0.10), 1.30, 1.34, ZCF - 0.14, ZCF - 0.08, 'noir')
        m.boite(B, X(W + 0.08), X(W + 0.14), 1.18, 1.62, ZCF - 0.16, ZCF - 0.08, {'*': 'noir', 'zn': 'retro'})
        # marchepied de cabine
        m.boite(B, X(W - 0.20), X(W + 0.02), 0.22, 0.27, ZP + 0.10, RF - RA - 0.06, {'*': 'noir', 'yp': 'tapis'})
        # baguette de protection et nervures de tôle sur la soute
        m.boite(B, X(W), X(W + 0.025), 0.62, 0.72, ZR + 0.10, ZF - 0.20, 'plastique')
        for y in (1.40, 1.70):
            m.boite(B, X(W), X(W + 0.008), y, y + 0.03, ZR + 0.20, ZP - 0.10, CD)
        # feux arrière verticaux, feux de position latéraux
        m.boite('&brakelights', X(W - 0.14), X(W + 0.005), 0.42, 0.96, ZR - 0.015, ZR + 0.02, 'feu_rouge')
        m.boite(B, X(W - 0.14), X(W + 0.005), 0.30, 0.42, ZR - 0.015, ZR + 0.02, 'clignotant')
        m.boite(B, X(W), X(W + 0.01), 0.72, 0.78, -0.6, -0.5, 'clignotant')
        # phares, clignotants
        m.boite('&headlights', X(0.54), X(0.90), 0.62, 0.82, ZF - 0.02, ZF + 0.03, 'phare')
        m.boite(B, X(0.90), X(W + 0.005), 0.62, 0.82, ZF - 0.10, ZF + 0.02, 'clignotant')
        # montant de pare-brise
        m.pente(B, X(W - 0.06), X(W), YH, YH + 0.04, ZCF, YT - 0.04, YT, ZTF, {'*': C, tin: 'plastique_gris'})
        # cabine : contre-porte, ceinture
        contre_porte(m, s, W - 0.05, YS + 0.05, YC, ZP + 0.05, ZCF - 0.10)
        m.boite(I, X(0.96), X(0.99), YS + 0.30, YT - 0.20, ZP + 0.06, ZP + 0.12, 'ceinture')
        # soute : lisses d'arrimage, renforts, étagère côté gauche (x>0)
        for y in (0.80, 1.40):
            m.boite(I, X(W - 0.09), X(W - 0.05), y, y + 0.04, ZR + 0.10, ZP - 0.06, 'metal')
        for z in (-2.0, -1.0, -0.3):
            m.boite(I, X(W - 0.08), X(W - 0.05), YSO, YT - 0.05, z, z + 0.06, 'metal_sombre')
        m.boite(I, X(0.76), X(0.79), YA + 0.05, YA + 0.20, RR - RA, RR + RA, 'noir')   # caisson de roue
        m.boite(I, X(0.79), X(W - 0.05), YSO, YA + 0.20, RR - RA, RR + RA, {'*': 'tole_int', 'yp': 'metal_sombre'})
    # étagère de soute (côté conducteur) avec caisses et bidons
    for y in (0.95, 1.45):
        m.boite(I, 0.62, W - 0.09, y, y + 0.04, -2.30, -0.90, 'metal')
    for z in (-2.30, -1.60, -0.94):
        m.boite(I, 0.62, 0.66, YSO, 1.50, z, z + 0.04, 'metal_sombre')
    m.boite(I, 0.68, 0.96, 0.99, 1.20, -2.24, -1.94, {'*': 'plastique_gris', 'yp': 'noir'})
    m.boite(I, 0.68, 0.94, 0.99, 1.16, -1.50, -1.10, 'bois')
    m.prisme(I, (0.80, 1.65, -2.05), (0, 1, 0), 0.10, 0.36, 8, 'rouille_brute', 'metal_sombre')
    m.prisme(I, (0.80, 1.65, -1.65), (0, 1, 0), 0.10, 0.36, 8, 'rouille_brute', 'metal_sombre')
    # plancher de soute antidérapant, cloison avec vitre, plafonnier de soute
    m.boite(B, -W + 0.05, W - 0.05, YB + 0.06, YSO, ZR + 0.04, ZP, {'*': CB, 'yp': 'tapis'})
    m.boite(B, -W + 0.05, W - 0.05, YSO, YS, ZP - 0.10, ZP, {'*': 'tole_int'})
    m.boite(B, -W + 0.05, W - 0.05, YB + 0.06, YS, ZP, ZCF, {'*': CB, 'yp': 'moquette'})
    m.boite(I, -W + 0.06, W - 0.06, YS, YT - 0.02, ZP - 0.06, ZP - 0.02, {'*': 'tole_int', 'zp': 'portiere'}, sauf=())
    m.boite('window_arriere', -0.40, 0.40, 1.40, 1.80, ZP - 0.07, ZP - 0.01, '@verre', sauf=('xp', 'xn', 'yp', 'yn'))
    m.boite(I, -0.08, 0.08, YT - 0.02, YT, -1.30, -1.10, 'plafonnier')
    # compartiment moteur, capot court, calandre, pare-chocs
    m.boite(B, -0.95, 0.95, 0.20, YH - 0.14, ZCF, ZF - 0.06, 'noir')
    m.pente(B, -W + 0.06, W - 0.06, YH - 0.02, YH + 0.03, ZCF + 0.02, YH - 0.10, YH - 0.05, ZF - 0.04, {'*': C, 'yp': CD})
    m.boite(B, -W + 0.06, W - 0.06, YH - 0.02, YH + 0.04, ZCF - 0.04, ZCF + 0.02, J)
    m.boite(B, -W + 0.04, W - 0.04, YB + 0.10, YH - 0.10, ZF - 0.08, ZF - 0.04, C)
    m.boite(B, -0.52, 0.52, 0.60, 0.86, ZF - 0.04, ZF + 0.01, 'calandre')
    m.boite(B, -W - 0.01, W + 0.01, 0.20, 0.44, ZF - 0.03, ZF + 0.10, {'*': 'plastique', 'yp': 'noir'})
    m.boite(B, -0.60, 0.60, 0.26, 0.36, ZF + 0.10, ZF + 0.11, 'grille_fine')
    m.boite(B, -0.26, 0.26, 0.30, 0.42, ZF + 0.10, ZF + 0.115, 'plaque')
    m.boite(B, -0.95, 0.95, YB + 0.04, 0.20, ZF - 0.12, ZF + 0.02, 'noir')
    m.boite(B, -0.06, 0.06, 0.70, 0.78, ZF + 0.01, ZF + 0.02, 'chrome')
    # pare-brise, pavillon (galerie de toit), essuie-glaces
    m.pente('window_avant', -0.98, 0.98, YH + 0.03, YH + 0.04, ZCF, YT - 0.01, YT, ZTF, '@verre', sauf=('xp', 'xn'))
    for x in (-0.05, -0.55):
        m.boite(B, x, x + 0.55, YH + 0.06, YH + 0.08, ZCF - 0.04, ZCF - 0.02, 'noir')
    m.boite(B, -W, W, YT, YT + 0.05, ZR, ZTF, {'*': C, 'yp': CD, 'yn': 'ciel'})
    m.boite(B, -W + 0.02, W - 0.02, YT - 0.06, YT, ZR, ZP - 0.06, {'*': 'tole_int', 'yp': None})
    for z in (-2.2, -1.4, -0.6, 0.2):
        m.boite(B, -W + 0.10, W - 0.10, YT + 0.05, YT + 0.12, z, z + 0.05, 'metal_sombre')  # barres de galerie
    for x in (-W + 0.08, W - 0.12):
        m.boite(B, x, x + 0.04, YT + 0.05, YT + 0.14, ZR + 0.10, 0.40, 'metal_sombre')
    # porte latérale coulissante (droite) : joints et rail
    m.boite(B, -W - 0.008, -W + 0.002, 0.30, YT - 0.12, -1.10, -1.085, J)
    m.boite(B, -W - 0.008, -W + 0.002, 0.30, YT - 0.12, ZP - 0.06, ZP - 0.045, J)
    m.boite(B, -W - 0.02, -W, 1.66, 1.69, -1.40, ZP - 0.06, 'metal_sombre')
    m.boite(B, -W - 0.022, -W, 1.02, 1.05, -0.95, -0.80, 'plastique')
    # portes arrière battantes : joint central, poignée, charnières, vitres, pare-chocs, marchepied
    m.boite(B, -W + 0.04, W - 0.04, YB + 0.20, YT, ZR, ZR + 0.04, {'*': C, 'zp': 'tole_int'})
    m.boite(B, -0.008, 0.008, 0.30, YT - 0.04, ZR - 0.008, ZR, J)
    m.boite(B, 0.04, 0.16, 1.08, 1.12, ZR - 0.02, ZR, 'chrome')
    for x in (-W + 0.06, W - 0.10):
        for y in (0.50, 1.20, 1.85):
            m.boite(B, x, x + 0.04, y, y + 0.10, ZR - 0.02, ZR, 'metal_sombre')
    for x0 in (-0.86, 0.14):
        m.boite('window_arriere', x0, x0 + 0.72, 1.40, 1.86, ZR - 0.005, ZR + 0.045, '@verre', sauf=('xp', 'xn', 'yp', 'yn'))
    m.boite(B, -W - 0.01, W + 0.01, 0.16, 0.38, ZR - 0.10, ZR + 0.02, {'*': 'plastique', 'yp': 'tapis'})
    m.boite(B, -0.26, 0.26, 0.42, 0.54, ZR - 0.012, ZR, 'plaque')
    m.prisme(B, (-0.65, 0.12, ZR + 0.10), (0, 0, 1), 0.04, 0.26, 8, 'metal_sombre', 'noir')
    # cabine
    poste(m, (0.42, 1.51, 1.01), (0.0, -1.721, 2.457), 0.98, YS, ZCF, zmax=ZCF + (ZTF - ZCF) * (1.32 - YH) / (YT - YH) - 0.03)
    plafond(m, 0.98, YT - 0.02, ZP, ZTF + 0.08, ZTF + 0.02)
    return m, a


if __name__ == '__main__':
    import sys, os
    from peint import peindre
    out = sys.argv[1]
    m, a = construire()
    os.makedirs(f'{out}/objmodels/vehicles', exist_ok=True); os.makedirs(f'{out}/textures/vehicles', exist_ok=True)
    n = m.ecrire(f'{out}/objmodels/vehicles/fourgon.obj')
    for v in VARIANTES:
        peindre(a, v, f'{out}/textures/vehicles/fourgon{v}.png')
    print('faces', n, 'tuiles', len(a.pos))
