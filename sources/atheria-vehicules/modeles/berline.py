# Berline Atheria : tricorps des années 90, carrosserie moyennement détaillée, habitacle détaillé.
# Garde la position des roues, sièges, moteur, feux et volant du JSON existant (atheriavh:berline).
import math
from fab import Modele, Atlas
from habitacle import poste, contre_porte, plafond

C, CB, CD, J = 'carrosserie', 'carrosserie_bas', 'carrosserie_dessus', 'joint'


def construire():
    a = Atlas()
    m = Modele(a)
    B, I = 'body', 'interieur'
    W = 0.92          # demi-largeur de caisse
    ZF, ZR = 2.14, -2.14
    YB = -0.10        # bas de caisse
    YC = 0.62         # ligne de ceinture
    YT = 1.30         # pavillon (dessous)
    RF, RR = 1.30, -1.30   # roues
    RA = 0.44         # demi-longueur de passage de roue
    YA = 0.42         # haut du passage de roue

    for s in (1, -1):
        X = lambda v: s * v
        # --- flancs : bas de caisse, portes, passages de roue ---
        m.boite(B, X(W - 0.05), X(W), YB, YC, RR + RA, RF - RA, {'*': C, 'yn': CB, 'xn' if s > 0 else 'xp': 'portiere'})
        m.boite(B, X(W - 0.05), X(W + 0.005), YB, 0.10, RR + RA, RF - RA, CB)               # bas de caisse
        m.boite(B, X(W - 0.06), X(W), YA, YC, RF - RA, RF + RA, {'*': C, 'yn': 'noir'})   # aile AV au-dessus de la roue
        m.boite(B, X(W - 0.06), X(W), YB + 0.04, YC, RF + RA, ZF - 0.06, {'*': C, 'yn': CB})  # nez d'aile
        m.boite(B, X(W - 0.06), X(W), YA, YC, RR - RA, RR + RA, {'*': C, 'yn': 'noir'})   # aile AR
        m.boite(B, X(W - 0.06), X(W), YB + 0.04, YC, ZR + 0.06, RR - RA, {'*': C, 'yn': CB})
        # élargisseurs d'aile (arrondi du passage de roue, en trois pans)
        for z0, z1 in ((RF - RA, RF + RA), (RR - RA, RR + RA)):
            m.boite(B, X(W - 0.01), X(W + 0.02), YA - 0.02, YA + 0.04, z0 + 0.10, z1 - 0.10, C)
            m.pente(B, X(W - 0.01), X(W + 0.02), YA - 0.02, YA + 0.04, z0 + 0.10, 0.16, 0.22, z0 + 0.01, C)
            m.pente(B, X(W - 0.01), X(W + 0.02), YA - 0.02, YA + 0.04, z1 - 0.10, 0.16, 0.22, z1 - 0.01, C)
            m.boite(B, X(0.52), X(0.55), -0.05, YA, z0, z1, 'noir')                      # fond de passage
            m.boite(B, X(0.52), X(W - 0.06), YA - 0.02, YA, z0, z1, 'noir')
        # joints de portes et poignées
        for z in (RF - RA - 0.005, -0.08, RR + RA + 0.005):
            m.boite(B, X(W - 0.002), X(W + 0.008), 0.08, YC, z - 0.008, z + 0.008, J)
        m.boite(B, X(W - 0.002), X(W + 0.008), 0.08, 0.09, RR + RA, RF - RA, J)
        for z in (0.32, -0.50):
            m.boite(B, X(W), X(W + 0.02), 0.50, 0.535, z, z + 0.13, 'plastique')
            m.boite(B, X(W), X(W + 0.012), 0.48, 0.50, z + 0.03, z + 0.10, 'noir')
        # baguette de protection latérale
        for z0, z1 in ((RR + RA + 0.02, RF - RA - 0.02), (RF + RA + 0.02, ZF - 0.12), (ZR + 0.12, RR - RA - 0.02)):
            m.boite(B, X(W), X(W + 0.022), 0.24, 0.30, z0, z1, 'plastique')
        # joint de capot / malle sur l'aile
        m.boite(B, X(W - 0.10), X(W - 0.06), YC - 0.01, YC + 0.005, RF - RA - 0.05, ZF - 0.06, J)
        m.boite(B, X(W - 0.10), X(W - 0.06), YC - 0.01, YC + 0.005, ZR + 0.06, RR + RA - 0.5, J)
        # trappe à carburant (côté droit seulement)
        if s < 0:
            m.boite(B, X(W), X(W + 0.008), 0.42, 0.54, -1.75, -1.60, J)
        # rétroviseurs
        m.boite(B, X(W - 0.02), X(W + 0.06), 0.64, 0.70, 0.76, 0.86, 'noir')
        m.boite(B, X(W + 0.04), X(W + 0.17), 0.66, 0.80, 0.74, 0.84, {'*': C, 'zn': 'retro'})
        # vitrage incliné vers l'intérieur : x extérieur = xg(y)
        def xg(y): return (W - 0.05) + (0.80 - (W - 0.05)) * (y - YC) / (YT - YC)
        def hx(obj, zb0, zb1, zt0, zt1, ep, t, y0=YC, y1=YT):
            c = [(X(xg(y0) - ep), y0, zb0), (X(xg(y0)), y0, zb0), (X(xg(y0)), y0, zb1), (X(xg(y0) - ep), y0, zb1),
                 (X(xg(y1) - ep), y1, zt0), (X(xg(y1)), y1, zt0), (X(xg(y1)), y1, zt1), (X(xg(y1) - ep), y1, zt1)]
            m.hexa(obj, c, t)
        tin = 'xn' if s > 0 else 'xp'
        hx(B, 0.86, 0.94, 0.26, 0.34, 0.07, {'*': C, tin: 'plastique_gris'})                 # montant A
        hx(B, -0.14, -0.02, -0.14, -0.02, 0.05, {'*': 'noir', tin: 'plastique_gris'})           # montant B
        hx(B, -1.46, -0.98, -0.95, -0.80, 0.07, {'*': C, tin: 'plastique_gris'})                # custode (C)
        m.boite(B, X(0.80), X(0.84), YT - 0.03, YT + 0.02, -0.95, 0.32, 'noir')                 # gouttière
        m.boite(B, X(W - 0.07), X(W), YC, YC + 0.035, -1.0, 0.92, 'noir')                      # baguette de ceinture
        # vitres latérales : porte avant (trapèze), porte arrière
        hx('window_cote', 0.30, 0.86, 0.26, 0.27, 0.01, '@verre', YC + 0.03, YT - 0.02)
        hx('window_cote', -0.02, 0.30, -0.02, 0.26, 0.01, '@verre', YC + 0.03, YT - 0.02)
        hx('window_cote', -0.98, -0.14, -0.80, -0.14, 0.01, '@verre', YC + 0.03, YT - 0.02)
        # cadres de vitres (joints noirs) sur la porte
        hx(B, -0.04, -0.02, -0.04, -0.02, 0.06, 'noir')
        # --- feux ---
        m.boite('&headlights', X(0.50), X(0.84), 0.38, 0.55, ZF - 0.02, ZF + 0.025, {'*': 'phare'})
        m.boite(B, X(0.84), X(0.91), 0.38, 0.50, ZF - 0.08, ZF + 0.02, 'clignotant')
        m.boite('&brakelights', X(0.46), X(0.88), 0.38, 0.56, ZR - 0.025, ZR + 0.02, {'*': 'feu_rouge'})
        m.boite(B, X(0.30), X(0.46), 0.38, 0.56, ZR - 0.02, ZR + 0.01, 'recul')
        m.boite(B, X(0.86), X(W + 0.005), 0.38, 0.56, ZR + 0.02, ZR + 0.12, 'clignotant')
        # essuie-glaces
        m.boite(B, X(0.05), X(0.55), YC + 0.07, YC + 0.09, 0.93, 0.95, 'noir')
        # habitacle : contre-portes (garnitures), accoudoirs, poignées, haut-parleurs, lève-vitres
        for z0, z1 in ((-0.08, RF - RA), (RR + RA, -0.08)):
            contre_porte(m, s, W - 0.05, 0.10, YC, z0, z1)
        # garnitures de montants, ceintures de sécurité
        m.boite(I, X(0.80), X(0.825), 0.30, YT - 0.10, -0.12, -0.06, 'ceinture')
        m.boite(I, X(0.79), X(0.815), 0.30, YT - 0.10, -1.00, -0.94, 'ceinture')
        m.boite(I, X(0.80), X(0.84), 0.98, 1.04, -0.13, -0.05, 'metal_sombre')

    # --- caisse : plancher, tablier, capot, malle, pavillon, faces avant et arrière ---
    m.boite(B, -W + 0.05, W - 0.05, YB, -0.02, ZR + 0.06, ZF - 0.06, {'*': CB, 'yp': 'moquette'})
    m.boite(B, -0.80, 0.80, -0.02, 0.50, 0.92, ZF - 0.06, 'noir')                             # compartiment moteur
    m.boite(B, -0.82, 0.82, -0.02, YC, -1.46, -1.40, {'*': 'noir', 'zp': 'plastique'})        # cloison de malle
    m.boite(B, -0.82, 0.82, -0.02, 0.50, ZR + 0.06, -1.46, 'noir')                            # coffre (plein)
    # capot légèrement bombé, plus bas à l'avant
    m.pente(B, -W + 0.06, W - 0.06, YC - 0.02, YC + 0.035, 0.94, 0.54, 0.585, ZF - 0.04, {'*': C, 'yp': CD, 'yn': 'noir'})
    m.boite(B, -W + 0.06, W - 0.06, YC - 0.02, YC + 0.04, 0.88, 0.94, J)                       # grille d'auvent
    # malle
    m.pente(B, -W + 0.06, W - 0.06, YC - 0.02, YC + 0.03, -1.44, YC - 0.04, YC + 0.01, ZR + 0.04, {'*': C, 'yp': CD})
    m.boite(B, -0.05, 0.05, 0.50, 0.56, ZR - 0.012, ZR, 'chrome')                               # serrure de malle
    # pavillon, ciel de toit, plafonnier, rétroviseur intérieur
    m.boite(B, -0.81, 0.81, YT, YT + 0.05, -0.95, 0.32, {'*': C, 'yp': CD, 'yn': 'ciel'})
    m.boite(B, -0.78, 0.78, YT + 0.05, YT + 0.06, -0.90, 0.27, CD)
    plafond(m, 0.80, YT, -0.95, 0.30, 0.24)
    # pare-brise et lunette
    m.pente('window_avant', -0.84, 0.84, YC + 0.035, YC + 0.045, 0.92, YT - 0.01, YT, 0.31, '@verre', xb=(-0.78, 0.78), sauf=('xp', 'xn'))
    m.pente('window_arriere', -0.82, 0.82, YC + 0.01, YC + 0.02, -1.42, YT - 0.01, YT, -0.94, '@verre', xb=(-0.77, 0.77), sauf=('xp', 'xn'))
    # face avant : calandre, phares (voir plus haut), pare-chocs, plaque, entrée d'air
    m.boite(B, -W + 0.04, W - 0.04, YB + 0.04, 0.38, ZF - 0.08, ZF - 0.04, C)
    m.boite(B, -0.50, 0.50, 0.38, 0.55, ZF - 0.07, ZF - 0.03, C)
    m.boite(B, -0.48, 0.48, 0.40, 0.53, ZF - 0.03, ZF + 0.005, 'calandre')
    m.boite(B, -0.06, 0.06, 0.44, 0.50, ZF + 0.005, ZF + 0.02, 'chrome')                       # écusson sans marque
    m.boite(B, -W - 0.01, W + 0.01, 0.05, 0.26, ZF - 0.04, ZF + 0.09, {'*': 'plastique', 'yp': 'noir'})
    m.boite(B, -0.60, 0.60, 0.08, 0.16, ZF + 0.09, ZF + 0.10, 'grille_fine')
    m.boite(B, -0.26, 0.26, 0.10, 0.22, ZF + 0.10, ZF + 0.11, 'plaque')
    m.boite(B, -0.85, 0.85, YB, 0.05, ZF - 0.10, ZF + 0.04, 'noir')                             # bavolet
    # face arrière
    m.boite(B, -W + 0.04, W - 0.04, YB + 0.04, YC - 0.04, ZR + 0.04, ZR + 0.08, C)
    m.boite(B, -0.30, 0.30, 0.38, 0.56, ZR - 0.01, ZR + 0.04, J)
    m.boite(B, -W - 0.01, W + 0.01, 0.05, 0.26, ZR - 0.09, ZR + 0.04, {'*': 'plastique', 'yp': 'noir'})
    m.boite(B, -0.26, 0.26, 0.27, 0.37, ZR - 0.012, ZR + 0.04, 'plaque')
    m.boite(B, -0.85, 0.85, YB, 0.05, ZR - 0.04, ZR + 0.10, 'noir')
    m.prisme(B, (-0.50, -0.02, ZR - 0.08), (0, 0, 1), 0.035, 0.22, 8, 'metal_sombre', 'noir')   # échappement
    # antenne
    m.boite(B, 0.70, 0.72, YT + 0.05, YT + 0.45, -0.70, -0.68, 'noir')

    poste(m, (0.36, 0.89, 0.28), (0.0, -1.721, 2.457), 0.84, -0.02, 0.92)
    # accoudoir central arrière replié (tablette)
    m.boite(I, -0.82, 0.82, YC - 0.01, YC + 0.02, -1.40, -1.12, {'*': 'plastique', 'yp': 'moquette'})
    for x in (-0.55, 0.55):
        m.boite(I, x - 0.12, x + 0.12, YC + 0.02, YC + 0.06, -1.36, -1.18, {'*': 'plastique', 'yp': 'haut_parleur'})
    # repose-tête de banquette n'existent pas : sièges = pièces MTS ; on habille l'arrière d'un dossier de banquette
    m.boite(I, -0.82, 0.82, -0.02, YC, -1.14, -1.10, 'tissu')

    return m, a


if __name__ == '__main__':
    import sys, os
    from peint import peindre
    out = sys.argv[1]
    m, a = construire()
    os.makedirs(f'{out}/objmodels/vehicles', exist_ok=True); os.makedirs(f'{out}/textures/vehicles', exist_ok=True)
    n = m.ecrire(f'{out}/objmodels/vehicles/berline.obj')
    for v in ('_rouge', '_bleu', '_blanc', '_vert', '_jaune', '_gris', '_noir', '_beige', '_rouille', '_brulee'):
        peindre(a, v, f'{out}/textures/vehicles/berline{v}.png')
    print('faces', n, 'tuiles', len(a.pos))
