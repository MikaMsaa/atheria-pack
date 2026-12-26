# Autobus Atheria : bus urbain à plancher bas, deux portes doubles, intérieur complet (barres, sièges, poste).
from fab import Modele, Atlas
from habitacle import poste

C, CB, CD, J = 'carrosserie', 'carrosserie_bas', 'carrosserie_dessus', 'joint'
VARIANTES = ('_bleu', '_vert', '_jaune', '_rouge')


def construire():
    a = Atlas(); m = Modele(a)
    B, I = 'body', 'interieur'
    W = 1.28
    ZF, ZR = 5.95, -5.95
    YB, YS = 0.02, 0.30          # bas de caisse, plancher
    YC, YW, YT = 1.02, 2.20, 2.52  # ceinture, haut des vitres, pavillon
    RF, RR, RA, YA = 3.70, -2.30, 0.60, 0.64
    PORTES = ((4.55, 5.55), (-0.55, 0.85))   # portes côté droit (x < 0)
    for s in (1, -1):
        X = lambda v: s * v
        tin = 'xn' if s > 0 else 'xp'
        vitre = 'window_g' if s > 0 else 'window_d'
        # jupe et ceinture, découpées aux roues (et aux portes côté droit)
        trous = [(RF - RA, RF + RA), (RR - RA, RR + RA)] + (list(PORTES) if s < 0 else [])
        trous.sort()
        z = ZR + 0.05
        for z0, z1 in trous + [(ZF - 0.05, ZF)]:
            if z0 > z:
                m.boite(B, X(W - 0.05), X(W), YB, YC, z, z0, {'*': C, 'yn': CB, tin: 'tole_int'})
                m.boite(B, X(W - 0.05), X(W), YW, YT, z, z0, {'*': C, tin: 'tole_int'})
            z = z1
        for z0, z1 in ((RF - RA, RF + RA), (RR - RA, RR + RA)):
            m.boite(B, X(W - 0.05), X(W), YA, YC, z0, z1, {'*': C, 'yn': 'noir', tin: 'tole_int'})
            m.boite(B, X(W - 0.05), X(W), YW, YT, z0, z1, {'*': C, tin: 'tole_int'})
            m.boite(B, X(W - 0.01), X(W + 0.03), YA - 0.02, YA + 0.04, z0 + 0.06, z1 - 0.06, 'noir')
            m.boite(B, X(0.72), X(0.75), 0.0, YA, z0, z1, 'noir')
            m.boite(B, X(0.75), X(W - 0.05), YA - 0.02, YA, z0, z1, 'noir')
            m.boite(I, X(0.75), X(W - 0.05), YS, YA + 0.04, z0, z1, {'*': 'plastique_gris', 'yp': 'lino'})   # coffre de roue
        if s < 0:
            for z0, z1 in PORTES:
                m.boite(B, X(W - 0.05), X(W), YW, YT, z0, z1, {'*': C, tin: 'tole_int'})
                zm = (z0 + z1) / 2
                for za, zb in ((z0 + 0.03, zm - 0.01), (zm + 0.01, z1 - 0.03)):
                    m.boite(B, X(W - 0.04), X(W - 0.01), YS, YW, za, zb, {'*': 'noir'}, sauf=(tin,))
                    m.boite('window_portes', X(W - 0.035), X(W - 0.015), YS + 0.20, YW - 0.08, za + 0.05, zb - 0.05, '@verre', sauf=('yp', 'yn', 'zn', 'zp'))
                m.boite(B, X(W - 0.06), X(W), 0.10, YS, z0, z1, {'*': 'metal_sombre', 'yp': 'tapis'})   # seuil
        # bande vitrée continue + montants (coins avant et arrière pleins)
        m.boite(B, X(W - 0.05), X(W), YC, YW, ZF - 0.40, ZF - 0.05, {'*': C, tin: 'tole_int'})
        m.boite(B, X(W - 0.05), X(W), YC, YW, ZR + 0.05, ZR + 0.40, {'*': C, tin: 'tole_int'})
        m.boite(vitre, X(W - 0.035), X(W - 0.025), YC, YW, ZR + 0.40, ZF - 0.40, '@verre', sauf=('yp', 'yn', 'zn', 'zp'))
        z = ZR + 0.40
        while z < ZF - 0.40:
            if not (s < 0 and any(z0 - 0.1 < z < z1 + 0.1 for z0, z1 in PORTES)):
                m.boite(B, X(W - 0.05), X(W + 0.005), YC, YW, z, z + 0.06, 'noir')
            z += 1.10
        m.boite(B, X(W - 0.05), X(W + 0.005), YC - 0.04, YC, ZR + 0.40, ZF - 0.40, 'noir')
        m.boite(B, X(W - 0.05), X(W + 0.005), YW, YW + 0.04, ZR + 0.40, ZF - 0.40, 'noir')
        # bandeau de couleur, baguette, feux de gabarit
        m.boite(B, X(W), X(W + 0.008), 0.62, 0.80, ZR + 0.10, ZF - 0.10, 'joint')
        m.boite(B, X(W), X(W + 0.02), 0.40, 0.46, ZR + 0.10, ZF - 0.10, 'plastique')
        for z in (-4.5, -1.5, 2.0, 5.0):
            m.boite(B, X(W), X(W + 0.012), 2.40, 2.46, z, z + 0.10, 'clignotant')
        # rétroviseurs « antennes »
        m.boite(B, X(W - 0.02), X(W + 0.30), 2.30, 2.34, ZF - 0.10, ZF - 0.06, 'noir')
        m.boite(B, X(W + 0.28), X(W + 0.32), 1.70, 2.34, ZF - 0.06, ZF + 0.12, 'noir')
        m.boite(B, X(W + 0.24), X(W + 0.36), 1.50, 1.90, ZF + 0.08, ZF + 0.14, {'*': 'noir', 'zn': 'retro'})
        # face avant : phares, clignotants ; face arrière : feux
        m.boite('&headlights', X(0.74), X(1.12), 0.30, 0.50, ZF - 0.01, ZF + 0.03, 'phare')
        m.boite(B, X(1.12), X(W + 0.005), 0.30, 0.50, ZF - 0.04, ZF + 0.03, 'clignotant')
        m.boite('&brakelights', X(0.86), X(W + 0.005), 0.40, 1.00, ZR - 0.03, ZR + 0.01, 'feu_rouge')
        m.boite(B, X(0.86), X(W + 0.005), 0.30, 0.40, ZR - 0.03, ZR + 0.01, 'clignotant')
        # intérieur : barres verticales, main courante de plafond, boutons d'arrêt
        m.boite(I, X(0.36), X(0.40), YT - 0.18, YT - 0.14, ZR + 0.60, ZF - 1.40, 'barre')
        for z in (-3.70, -1.70, -0.50, 0.90, 2.10, 3.10, 4.40):
            m.prisme(I, (X(0.38), (YS + YT) / 2, z), (0, 1, 0), 0.025, YT - YS, 6, 'barre')
            m.boite(I, X(0.36), X(0.40), 1.50, 1.56, z + 0.03, z + 0.07, 'feu_rouge')
        # sièges décoratifs (rangs fenêtre en plus des sièges MTS)
        for z in (3.20, -0.20 if s > 0 else None, -4.00):
            if z is None: continue
            m.boite(I, X(0.40), X(1.14), 0.62, 0.70, z - 0.20, z + 0.25, 'siege_bus')
            m.pente(I, X(0.40), X(1.14), 0.70, 0.74, z - 0.22, 1.40, 1.44, z - 0.30, 'siege_bus')
            m.boite(I, X(0.70), X(0.84), YS, 0.62, z - 0.05, z + 0.10, 'metal_sombre')
            m.boite(I, X(0.40), X(1.14), 1.40, 1.46, z - 0.34, z - 0.26, 'barre')
    # plancher, pavillon, plafond lumineux, trappes, climatisation
    m.boite(B, -W + 0.05, W - 0.05, YB, YS, ZR + 0.05, ZF - 0.05, {'*': CB, 'yp': 'lino'})
    m.boite(B, -W, W, YT, YT + 0.06, ZR, ZF, {'*': C, 'yp': CD, 'yn': 'ciel'})
    for z0 in (-4.4, -1.8, 0.8, 3.4):
        m.boite(I, -0.18, 0.18, YT - 0.03, YT, z0, z0 + 1.6, 'plafonnier')
    for z0 in (-2.0, 2.4):
        m.boite(B, -0.40, 0.40, YT + 0.06, YT + 0.10, z0, z0 + 0.60, {'*': 'plastique_gris', 'yp': 'grille_fine'})
    m.boite(B, -0.90, 0.90, YT + 0.06, YT + 0.36, -0.80, 1.40, {'*': C, 'yp': CD, 'xp': 'grille_fine', 'xn': 'grille_fine'})
    # face avant : grand pare-brise, girouette (éteinte, sans texte), calandre, pare-chocs
    m.boite(B, -W + 0.04, W - 0.04, YB, 0.95, ZF - 0.06, ZF, C)
    m.boite('window_avant', -W + 0.06, W - 0.06, 0.95, 2.22, ZF - 0.04, ZF + 0.005, '@verre', sauf=('xp', 'xn', 'yp', 'yn'))
    m.boite(B, -W + 0.04, W - 0.04, 2.22, YT, ZF - 0.06, ZF, {'*': C, 'zn': 'ciel'})
    m.boite(B, -1.00, 1.00, 2.26, 2.46, ZF, ZF + 0.01, 'noir')                       # girouette
    m.boite(B, -0.02, 0.02, 0.95, 2.22, ZF, ZF + 0.02, 'noir')
    m.boite(B, -0.50, 0.50, 0.56, 0.80, ZF, ZF + 0.015, 'grille_fine')
    m.boite(B, -W - 0.01, W + 0.01, 0.05, 0.28, ZF - 0.02, ZF + 0.10, {'*': 'plastique', 'yp': 'noir'})
    m.boite(B, -0.26, 0.26, 0.10, 0.22, ZF + 0.10, ZF + 0.11, 'plaque')
    for x in (-0.05, -0.85, 0.75):
        m.boite(B, x - 0.0, x + 0.10, 0.98, 1.00, ZF + 0.005, ZF + 0.02, 'noir')
        m.boite(B, x + 0.04, x + 0.06, 1.00, 1.70, ZF + 0.006, ZF + 0.016, 'noir')    # essuie-glaces
    # face arrière : lunette, capot moteur, grilles, plaque, pare-chocs
    m.boite(B, -W + 0.04, W - 0.04, YB, 1.40, ZR, ZR + 0.06, C)
    m.boite('window_arriere', -0.85, 0.85, 1.40, 2.10, ZR - 0.005, ZR + 0.04, '@verre', sauf=('xp', 'xn', 'yp', 'yn'))
    m.boite(B, -W + 0.04, -0.85, 1.40, YT, ZR, ZR + 0.06, C); m.boite(B, 0.85, W - 0.04, 1.40, YT, ZR, ZR + 0.06, C)
    m.boite(B, -0.85, 0.85, 2.10, YT, ZR, ZR + 0.06, C)
    m.boite(B, -0.70, 0.70, 0.40, 1.20, ZR - 0.008, ZR, J)
    m.boite(B, -0.60, 0.60, 0.50, 1.10, ZR - 0.012, ZR - 0.008, 'grille_fine')
    m.boite(B, -W - 0.01, W + 0.01, 0.05, 0.30, ZR - 0.10, ZR + 0.02, {'*': 'plastique', 'yp': 'noir'})
    m.boite(B, -0.26, 0.26, 1.24, 1.36, ZR - 0.012, ZR, 'plaque')
    m.boite(B, 1.28, 1.285, 0.60, 1.00, -5.60, -4.40, 'grille_fine')
    # intérieur : banquette arrière surélevée (moteur), cloison et poste du chauffeur, valideur
    m.boite(I, -W + 0.06, W - 0.06, YS, 0.90, ZR + 0.08, -4.50, {'*': 'plastique_gris', 'yp': 'lino'})
    m.boite(I, -W + 0.08, W - 0.08, 0.90, 1.12, -5.70, -4.80, 'siege_bus')
    m.boite(I, -W + 0.08, W - 0.08, 1.12, 1.80, -5.84, -5.70, 'siege_bus')
    m.boite(I, -W + 0.06, W - 0.06, 0.90, 0.94, -4.52, -4.48, 'barre')
    m.boite(I, 0.30, 1.20, 0.40, 0.44, 4.40, 5.90, {'*': 'plastique', 'yp': 'tapis'})       # estrade chauffeur
    m.boite(I, 0.28, 0.32, 0.44, 1.60, 4.40, 4.50, 'barre')
    m.boite(I, 0.30, 1.22, 0.44, 1.40, 4.40, 4.46, {'*': 'plastique_gris', 'zn': 'portiere'})
    m.boite(I, 0.08, 0.26, 0.44, 1.26, 4.46, 4.60, {'*': 'plastique', 'zn': 'compteurs'})   # valideur
    poste(m, (0.7, 1.09, 5.46), (0.0, -2.457, 1.721), W - 0.06, 0.44, ZF - 0.06, tunnel=False, passager=False, rayon=0.22, zmax=ZF - 0.08)
    m.boite(I, -W + 0.06, 0.20, YS, 0.95, 5.50, ZF - 0.06, {'*': 'tableau', 'yp': 'tableau_haut'})   # planche côté porte
    return m, a


if __name__ == '__main__':
    import sys, os
    from peint import peindre
    out = sys.argv[1]
    m, a = construire()
    os.makedirs(f'{out}/objmodels/vehicles', exist_ok=True); os.makedirs(f'{out}/textures/vehicles', exist_ok=True)
    n = m.ecrire(f'{out}/objmodels/vehicles/bus.obj')
    for v in VARIANTES:
        peindre(a, v, f'{out}/textures/vehicles/bus{v}.png')
    print('faces', n, 'tuiles', len(a.pos))
