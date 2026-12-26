# Ambulance Atheria : cabine de porteur + cellule sanitaire (capucine), cellule aménagée en détail.
from fab import Modele, Atlas
from habitacle import poste, contre_porte, plafond

C, CB, CD, J = 'carrosserie', 'carrosserie_bas', 'carrosserie_dessus', 'joint'
VARIANTES = ('_blanc',)


def construire():
    a = Atlas(); m = Modele(a)
    B, I = 'body', 'interieur'
    W, WC = 1.02, 1.22          # demi-largeurs cabine / cellule
    ZF, ZR = 3.10, -3.22
    YB = 0.05
    YS = 0.30                   # plancher de cabine
    YH, YC, YT = 1.06, 1.12, 1.90
    ZCF, ZTF = 2.18, 1.78       # pare-brise bas / haut
    ZP = 0.70                   # face avant de la cellule (dos de cabine)
    ZK = 1.12                   # avant de la capucine
    YF, YK = 0.66, 2.70         # plancher et toit de cellule
    RF, RR, RA, YA = 2.10, -1.60, 0.58, 0.62
    zA = lambda y: ZCF + (ZTF - ZCF) * (y - YH) / (YT - YH)
    for s in (1, -1):
        X = lambda v: s * v
        tin = 'xn' if s > 0 else 'xp'
        # --- cabine ---
        m.boite(B, X(W - 0.05), X(W), YB + 0.06, YC, ZP, RF - RA, {'*': C, 'yn': CB, tin: 'portiere'})
        m.boite(B, X(W - 0.05), X(W), YA, YC, RF - RA, zA(YC), {'*': C, 'yn': 'noir', tin: 'portiere'})
        m.boite(B, X(W - 0.05), X(W), YA, YH, zA(YC), RF + RA, {'*': C, 'yn': 'noir'})
        m.boite(B, X(W - 0.05), X(W), YB + 0.08, YH, RF + RA, ZF - 0.06, {'*': C, 'yn': CB})
        m.boite(B, X(W - 0.05), X(W), YC, YT, ZP, ZP + 0.10, C)
        m.hexa(B, [(X(W - 0.05), YT - 0.10, ZP + 0.10), (X(W), YT - 0.10, ZP + 0.10), (X(W), YT - 0.10, zA(YT - 0.10)), (X(W - 0.05), YT - 0.10, zA(YT - 0.10)),
                   (X(W - 0.05), YT, ZP + 0.10), (X(W), YT, ZP + 0.10), (X(W), YT, ZTF), (X(W - 0.05), YT, ZTF)], C)
        m.pente(B, X(W - 0.06), X(W), YH, YH + 0.04, ZCF, YT - 0.04, YT, ZTF, {'*': C, tin: 'plastique_gris'})
        m.hexa('window_cote', [(X(W - 0.03), YC, ZP + 0.10), (X(W - 0.02), YC, ZP + 0.10), (X(W - 0.02), YC, zA(YC)), (X(W - 0.03), YC, zA(YC)),
                               (X(W - 0.03), YT - 0.10, ZP + 0.10), (X(W - 0.02), YT - 0.10, ZP + 0.10), (X(W - 0.02), YT - 0.10, zA(YT - 0.10)), (X(W - 0.03), YT - 0.10, zA(YT - 0.10))], '@verre')
        m.boite(B, X(W - 0.01), X(W + 0.012), YC - 0.03, YC, ZP + 0.10, zA(YC), 'noir')
        m.boite(B, X(W - 0.002), X(W + 0.008), YS, YC, ZP + 0.10, ZP + 0.115, J)
        m.boite(B, X(W - 0.002), X(W + 0.008), YS, YC, RF - RA - 0.03, RF - RA - 0.015, J)
        m.boite(B, X(W), X(W + 0.022), 0.95, 0.985, ZP + 0.20, ZP + 0.34, 'plastique')
        m.boite(B, X(W - 0.02), X(W + 0.12), 1.30, 1.34, zA(1.3) - 0.10, zA(1.3) - 0.04, 'noir')
        m.boite(B, X(W + 0.10), X(W + 0.16), 1.12, 1.62, zA(1.3) - 0.12, zA(1.3) - 0.04, {'*': 'noir', 'zn': 'retro'})
        m.boite(B, X(W - 0.20), X(W + 0.02), 0.20, 0.25, ZP + 0.12, RF - RA - 0.06, {'*': 'noir', 'yp': 'tapis'})
        m.boite(B, X(W), X(W + 0.008), 0.62, 0.70, ZP + 0.10, ZF - 0.12, 'damier')
        contre_porte(m, s, W - 0.05, YS + 0.05, YC, ZP + 0.10, ZCF - 0.15)
        m.boite(I, X(0.94), X(0.97), YS + 0.40, YT - 0.20, ZP + 0.12, ZP + 0.18, 'ceinture')
        # passages de roue (cabine)
        m.boite(B, X(W - 0.01), X(W + 0.04), YA - 0.02, YA + 0.06, RF - RA + 0.10, RF + RA - 0.10, 'plastique')
        m.pente(B, X(W - 0.01), X(W + 0.04), YA - 0.02, YA + 0.06, RF - RA + 0.10, 0.20, 0.28, RF - RA - 0.01, 'plastique')
        m.pente(B, X(W - 0.01), X(W + 0.04), YA - 0.02, YA + 0.06, RF + RA - 0.10, 0.20, 0.28, RF + RA + 0.01, 'plastique')
        m.boite(B, X(0.62), X(0.65), 0.0, YA, RF - RA, RF + RA, 'noir')
        m.boite(B, X(0.62), X(W - 0.05), YA - 0.02, YA, RF - RA, RF + RA, 'noir')
        # phares, clignotants
        m.boite('&headlights', X(0.62), X(0.94), 0.66, 0.88, ZF - 0.02, ZF + 0.03, 'phare')
        m.boite(B, X(0.94), X(W + 0.005), 0.66, 0.88, ZF - 0.10, ZF + 0.02, 'clignotant')
        # --- cellule ---
        m.boite(B, X(WC - 0.05), X(WC), YF, YK, ZR, ZP, {'*': C, tin: 'medical'})
        m.boite(B, X(WC), X(WC + 0.008), 1.22, 1.46, ZR + 0.02, ZP - 0.02, 'damier')            # bande à damier
        m.boite(B, X(WC), X(WC + 0.008), 2.40, 2.46, ZR + 0.02, ZP - 0.02, 'gyro_rouge')         # liseré rouge
        m.boite(B, X(WC), X(WC + 0.01), 1.62, 2.18, -2.30, -1.74, 'croix')
        m.boite(B, X(WC - 0.06), X(WC), YF - 0.04, YF + 0.02, ZR, ZP, 'noir')                     # longrine
        # coffres latéraux (jupes) entre les roues
        m.boite(B, X(WC - 0.25), X(WC - 0.02), 0.18, YF - 0.04, RR + RA + 0.04, ZP - 0.04, {'*': C, 'yn': CB})
        for z0 in (RR + RA + 0.10, (RR + RA + ZP) / 2 + 0.02):
            m.boite(B, X(WC - 0.02), X(WC + 0.005), 0.24, YF - 0.10, z0, z0 + (ZP - RR - RA) / 2 - 0.16, J)
            m.boite(B, X(WC - 0.01), X(WC + 0.02), 0.44, 0.48, z0 + 0.20, z0 + 0.34, 'chrome')
        m.boite(B, X(WC - 0.25), X(WC - 0.02), 0.18, YF - 0.04, ZR + 0.06, RR - RA - 0.04, {'*': C, 'yn': CB})
        m.boite(B, X(0.62), X(0.66), 0.0, YF, RR - RA, RR + RA, 'noir')
        m.boite(B, X(0.62), X(WC - 0.02), YF - 0.04, YF, RR - RA, RR + RA, 'noir')
        m.boite(B, X(WC - 0.02), X(WC + 0.04), YF - 0.06, YF + 0.02, RR - RA, RR + RA, 'plastique')
        # feux arrière hauts et bas, feux de gabarit latéraux
        m.boite('&brakelights', X(WC - 0.22), X(WC + 0.005), 0.72, 1.10, ZR - 0.02, ZR + 0.02, 'feu_rouge')
        m.boite(B, X(WC - 0.22), X(WC + 0.005), 1.10, 1.20, ZR - 0.02, ZR + 0.02, 'clignotant')
        for z in (-2.8, -1.0, 0.3):
            m.boite(B, X(WC), X(WC + 0.012), 2.55, 2.62, z, z + 0.10, 'clignotant')
        # gyrophares d'angle de cellule
        m.boite('&gyro_bleu' if s > 0 else '&gyro_rouge', X(WC - 0.22), X(WC - 0.04), YK, YK + 0.14, ZK - 0.22, ZK - 0.04, 'gyro_bleu' if s > 0 else 'gyro_rouge')
        m.boite('&gyro_rouge' if s > 0 else '&gyro_bleu', X(WC - 0.22), X(WC - 0.04), YK, YK + 0.14, ZR + 0.04, ZR + 0.22, 'gyro_rouge' if s > 0 else 'gyro_bleu')
        # cellule intérieure : placards hauts, ceinture d'oxygène, rangements
        m.boite(I, X(WC - 0.40), X(WC - 0.05), 2.05, YK - 0.04, -2.90, 0.40, {'*': 'medical', tin: 'medical'})
        for z in (-2.90, -2.10, -1.30, -0.50):
            m.boite(I, X(WC - 0.41), X(WC - 0.40), 2.10, YK - 0.09, z + 0.04, z + 0.76, J)
            m.boite(I, X(WC - 0.43), X(WC - 0.40), 2.12, 2.16, z + 0.30, z + 0.48, 'chrome')
        m.boite(I, X(WC - 0.10), X(WC - 0.05), 1.10, 1.14, -3.10, 0.60, 'metal')                 # main courante
    # cabine : plancher, cloison, compartiment moteur, capot, face avant
    m.boite(B, -W + 0.05, W - 0.05, YB + 0.06, YS, ZP, ZCF, {'*': CB, 'yp': 'moquette'})
    m.boite(B, -0.95, 0.95, 0.20, YH - 0.12, ZCF, ZF - 0.06, 'noir')
    m.pente(B, -W + 0.06, W - 0.06, YH - 0.02, YH + 0.03, ZCF + 0.02, YH - 0.10, YH - 0.05, ZF - 0.04, {'*': C, 'yp': CD})
    m.boite(B, -W + 0.06, W - 0.06, YH - 0.02, YH + 0.04, ZCF - 0.04, ZCF + 0.02, J)
    m.boite(B, -W + 0.04, W - 0.04, YB + 0.10, YH - 0.10, ZF - 0.08, ZF - 0.04, C)
    m.boite(B, -0.58, 0.58, 0.62, 0.94, ZF - 0.04, ZF + 0.01, 'calandre')
    m.boite(B, -W - 0.02, W + 0.02, 0.26, 0.50, ZF - 0.03, ZF + 0.12, {'*': 'plastique', 'yp': 'noir'})
    m.boite(B, -0.26, 0.26, 0.32, 0.44, ZF + 0.12, ZF + 0.13, 'plaque')
    m.boite(B, -0.30, 0.30, 0.52, 0.58, ZF + 0.01, ZF + 0.02, 'damier')
    m.pente('window_avant', -0.96, 0.96, YH + 0.03, YH + 0.04, ZCF, YT - 0.01, YT, ZTF, '@verre', sauf=('xp', 'xn'))
    for x in (-0.05, -0.55):
        m.boite(B, x, x + 0.55, YH + 0.06, YH + 0.08, ZCF - 0.04, ZCF - 0.02, 'noir')
    m.boite(B, -W, W, YT, YT + 0.05, ZP, ZTF, {'*': C, 'yn': 'ciel'})
    # rampe de gyrophares sur le toit de cabine, sirène
    m.boite(B, -0.70, 0.70, YT + 0.05, YT + 0.08, ZK + 0.06, ZK + 0.26, 'noir')
    m.boite('&gyro_bleu', -0.70, -0.06, YT + 0.08, YT + 0.20, ZK + 0.08, ZK + 0.24, 'gyro_bleu')
    m.boite('&gyro_rouge', 0.06, 0.70, YT + 0.08, YT + 0.20, ZK + 0.08, ZK + 0.24, 'gyro_rouge')
    m.boite(B, -0.06, 0.06, YT + 0.08, YT + 0.16, ZK + 0.10, ZK + 0.22, 'metal_sombre')
    # cellule : plancher, toit, capucine au-dessus de la cabine, face arrière
    m.boite(B, -WC + 0.05, WC - 0.05, YF - 0.06, YF, ZR, ZP, {'*': 'noir', 'yp': 'lino'})
    m.boite(B, -WC, WC, YK, YK + 0.06, ZR, ZK, {'*': C, 'yp': CD, 'yn': 'ciel'})
    m.boite(B, -WC, WC, YT + 0.05, YK, ZP, ZK, {'*': C, 'zp': C})                       # capucine
    m.boite(B, -WC + 0.04, WC - 0.04, YF, YK, ZP - 0.06, ZP, {'*': 'medical', 'zp': C})  # cloison de cellule
    m.boite('window_cellule', -0.35, 0.35, 1.35, 1.70, ZP - 0.065, ZP + 0.005, '@verre', sauf=('xp', 'xn', 'yp', 'yn'))
    m.boite(B, -0.80, 0.80, YK + 0.06, YK + 0.24, -1.70, -0.90, {'*': 'plastique_gris', 'zp': 'grille_fine', 'zn': 'grille_fine'})  # climatiseur
    m.boite(B, -0.90, 0.90, YB + 0.06, YF - 0.06, -1.0, ZP, 'noir')                     # châssis
    # face arrière : deux portes vitrées, croix, marchepied, poignées, plaque
    m.boite(B, -WC + 0.05, WC - 0.05, YF, YK, ZR, ZR + 0.05, {'*': C, 'zp': 'medical'})
    m.boite(B, -0.008, 0.008, YF + 0.04, YK - 0.04, ZR - 0.008, ZR, J)
    for x0 in (-0.92, 0.12):
        m.boite('window_cellule', x0, x0 + 0.80, 1.80, 2.30, ZR - 0.005, ZR + 0.055, '@verre', sauf=('xp', 'xn', 'yp', 'yn'))
    m.boite(B, 0.20, 0.70, 1.22, 1.46, ZR - 0.008, ZR, 'damier'); m.boite(B, -0.70, -0.20, 1.22, 1.46, ZR - 0.008, ZR, 'damier')
    m.boite(B, -0.18, 0.18, 1.50, 1.74, ZR - 0.01, ZR, 'croix')
    m.boite(B, 0.04, 0.18, 1.08, 1.12, ZR - 0.02, ZR, 'chrome')
    m.boite(B, -WC, WC, 0.28, 0.52, ZR - 0.28, ZR, {'*': 'plastique', 'yp': 'tapis'})
    m.boite(B, -0.26, 0.26, 0.54, 0.64, ZR - 0.012, ZR, 'plaque')
    for x in (-WC + 0.06, WC - 0.10):
        for y in (0.90, 1.70, 2.40):
            m.boite(B, x, x + 0.04, y, y + 0.10, ZR - 0.02, ZR, 'metal_sombre')
    m.prisme(B, (-0.70, 0.18, ZR + 0.20), (0, 0, 1), 0.045, 0.30, 8, 'metal_sombre', 'noir')
    # porte latérale de cellule (droite) avec vitre et poignée
    m.boite(B, -WC - 0.008, -WC + 0.002, YF + 0.04, YK - 0.20, -0.60, -0.585, J)
    m.boite(B, -WC - 0.008, -WC + 0.002, YF + 0.04, YK - 0.20, 0.40, 0.415, J)
    m.boite('window_cellule', -WC - 0.006, -WC + 0.004, 1.80, 2.30, -0.50, 0.30, '@verre', sauf=('yp', 'yn', 'zn', 'zp'))
    m.boite(B, -WC - 0.022, -WC, 1.10, 1.14, 0.18, 0.32, 'chrome')
    # cellule intérieure : brancard, banquette, bouteilles d'oxygène, meuble avant, plafonniers, potence
    m.boite(I, 0.05, 0.70, 0.98, 1.06, -2.90, -0.90, {'*': 'metal', 'yp': 'medical'})        # matelas
    m.boite(I, 0.10, 0.65, 1.06, 1.14, -1.15, -0.92, 'tissu')                                 # oreiller
    m.boite(I, 0.05, 0.70, 0.84, 0.88, -2.90, -0.90, 'metal')
    for z in (-2.80, -1.05):
        for x in (0.08, 0.62):
            m.boite(I, x, x + 0.04, YF, 0.98, z, z + 0.04, 'metal')
        m.prisme(I, (0.375, YF + 0.06, z + 0.02), (1, 0, 0), 0.05, 0.62, 8, 'caoutchouc', 'metal_sombre')
    for z in (-2.10, -1.60):
        m.boite(I, 0.02, 0.73, 1.06, 1.07, z, z + 0.06, 'ceinture')
    m.boite(I, -WC + 0.06, -0.70, YF, 1.06, -2.70, -0.95, {'*': 'medical', 'yp': 'siege_bus'})  # banquette
    m.boite(I, -WC + 0.06, -WC + 0.16, 1.06, 1.60, -2.70, -0.95, 'siege_bus')
    for z in (-2.60, -1.75):
        m.prisme(I, (-0.95, 1.30, z), (0, 1, 0), 0.10, 0.60, 8, 'bande_ambulance', 'metal')   # bouteilles d'O2
    m.boite(I, -WC + 0.06, WC - 0.06, YF, 1.40, ZP - 0.50, ZP - 0.06, {'*': 'medical', 'yp': 'metal'})  # meuble avant
    for y in (0.75, 0.95, 1.15):
        m.boite(I, -WC + 0.12, WC - 0.12, y, y + 0.16, ZP - 0.51, ZP - 0.50, J)
        m.boite(I, -0.12, 0.12, y + 0.06, y + 0.10, ZP - 0.53, ZP - 0.50, 'chrome')
    m.boite(I, 0.30, 0.70, 1.40, 1.66, ZP - 0.40, ZP - 0.12, {'*': 'plastique_gris', 'zn': 'compteurs'})  # moniteur
    m.boite(I, -0.70, -0.30, 1.40, 1.60, ZP - 0.36, ZP - 0.10, {'*': 'plastique', 'yp': 'croix'})       # défibrillateur
    for z0 in (-2.70, -1.30):
        m.boite(I, -0.16, 0.16, YK - 0.02, YK, z0, z0 + 0.80, 'plafonnier')
    m.boite(I, 0.36, 0.40, YK - 0.30, YK, -1.40, -1.36, 'metal'); m.boite(I, 0.30, 0.46, YK - 0.32, YK - 0.30, -1.44, -1.32, 'metal')
    # cabine : poste de conduite, plafond, traversée vers la cellule
    poste(m, (0.45, 1.04, 1.66), (0.0, -1.721, 2.457), 0.95, YS, ZCF + 0.10)
    plafond(m, 0.96, YT - 0.01, ZP + 0.10, ZTF, ZTF - 0.02)
    m.boite(I, -0.90, 0.90, YS, YS + 0.12, ZP + 0.04, ZP + 0.40, {'*': 'moquette', 'yp': 'plastique'})
    return m, a


if __name__ == '__main__':
    import sys, os
    from peint import peindre
    out = sys.argv[1]
    m, a = construire()
    os.makedirs(f'{out}/objmodels/vehicles', exist_ok=True); os.makedirs(f'{out}/textures/vehicles', exist_ok=True)
    n = m.ecrire(f'{out}/objmodels/vehicles/ambulance.obj')
    for v in VARIANTES:
        peindre(a, v, f'{out}/textures/vehicles/ambulance{v}.png')
    print('faces', n, 'tuiles', len(a.pos))
