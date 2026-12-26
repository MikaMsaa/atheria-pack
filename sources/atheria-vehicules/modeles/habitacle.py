# Poste de conduite commun à tous les véhicules Atheria : planche de bord, compteurs, console, volant, pédalier.
# Tout est placé depuis le centre du volant (cp) et son axe (ax), pris dans le JSON du véhicule.
import math

I = 'interieur'


def poste(m, cp, ax, demi, y_sol, z_tablier, tunnel=True, profond=0.30, passager=True, rayon=0.17, zmax=None):
    """demi : demi-largeur intérieure ; y_sol : dessus du plancher ; z_tablier : cloison moteur."""
    l = math.sqrt(sum(v * v for v in ax)); ax = tuple(v / l for v in ax)
    cx, cy, cz = cp
    zd = cz + 0.34            # face de la planche côté conducteur
    zf = max(z_tablier, zd + profond)
    yh = cy - 0.19            # dessus de planche
    yb = cy - 0.59            # bas de la partie haute
    sx = 1 if cx > 0 else -1  # côté conducteur
    X = lambda v: sx * v
    # planche : partie haute inclinée + bandeau, partie basse
    zt = zf if zmax is None else min(zf, zmax)   # avant du dessus de planche (sous le pare-brise)
    m.hexa(I, [(-demi, yb, zd), (demi, yb, zd), (demi, yb, zf), (-demi, yb, zf),
               (-demi, yh, zd), (demi, yh, zd), (demi, yh, zt), (-demi, yh, zt)], {'*': 'tableau', 'yp': 'tableau_haut'})
    m.boite(I, -demi, demi, yh - 0.04, yh, zd - 0.01, zd, 'tableau_haut')
    m.boite(I, -demi, demi, y_sol + 0.12, yb, zd + 0.10, zf, 'tableau')
    # compteurs sous casquette
    m.boite(I, X(cx - 0.22), X(cx + 0.22), yh - 0.16, yh - 0.01, zd - 0.02, zd, {'*': 'tableau', 'zn': 'compteurs'})
    m.boite('&compteurs', X(cx - 0.215), X(cx + 0.215), yh - 0.155, yh - 0.015, zd - 0.022, zd - 0.021, {'zn': 'compteurs'})   # éclairé avec les phares
    m.pente(I, X(cx - 0.24), X(cx + 0.24), yh - 0.01, yh + 0.02, zd - 0.06, yh - 0.01, yh + 0.05, zd + 0.08, 'tableau_haut')
    for x in (cx - 0.24, cx + 0.22):
        m.boite(I, X(x), X(x + 0.02), yh - 0.16, yh + 0.02, zd - 0.06, zd, 'tableau')
    # console : aérateurs, autoradio, molettes de chauffage
    m.boite(I, -0.13, 0.13, yh - 0.16, yh - 0.06, zd - 0.015, zd, {'*': 'tableau', 'zn': 'bouches'})
    m.boite(I, -0.13, 0.13, yh - 0.30, yh - 0.18, zd - 0.015, zd, {'*': 'tableau', 'zn': 'radio'})
    if tunnel:
        m.pente(I, -0.13, 0.13, y_sol + 0.20, yh - 0.30, zd, y_sol + 0.20, yh - 0.30, zd + 0.04, 'plastique')
        for x in (-0.07, 0.0, 0.07):
            m.prisme(I, (x, yh - 0.38, zd - 0.005), (0, 0, 1), 0.025, 0.02, 8, 'plastique_gris', 'chrome')
    for x0 in (demi - 0.20, -demi + 0.06):
        m.boite(I, x0, x0 + 0.14, yh - 0.14, yh - 0.06, zd - 0.015, zd, {'*': 'tableau', 'zn': 'bouches'})
    if passager:
        m.boite(I, X(-demi + 0.14), X(-0.20), yh - 0.34, yh - 0.18, zd - 0.015, zd, {'*': 'tableau', 'zn': 'boite_gants'})
    # tunnel, levier de vitesses, frein à main
    if tunnel:
        m.boite(I, -0.13, 0.13, y_sol, y_sol + 0.20, cz - 0.90, zd + 0.05, {'*': 'moquette', 'zn': 'plastique'})
        t = y_sol + 0.20
        m.boite(I, -0.06, 0.06, t, t + 0.04, cz - 0.08, cz + 0.04, 'caoutchouc')
        m.boite(I, -0.012, 0.012, t + 0.04, t + 0.20, cz - 0.03, cz - 0.01, 'chrome')
        m.boite(I, -0.03, 0.03, t + 0.20, t + 0.25, cz - 0.05, cz + 0.01, 'noir')
        m.pente(I, -0.02, 0.02, t, t + 0.03, cz - 0.48, t + 0.09, t + 0.12, cz - 0.26, 'plastique')
        m.boite(I, -0.08, 0.08, t, t + 0.02, cz - 0.73, cz - 0.53, {'*': 'plastique', 'yp': 'noir'})
    # pédalier
    for x0, x1 in ((cx + 0.14, cx + 0.22), (cx - 0.02, cx + 0.06), (cx - 0.16, cx - 0.08)):
        a, b = X(x0), X(x1)
        m.pente(I, a, b, y_sol + 0.08, y_sol + 0.10, zd + 0.04, y_sol + 0.26, y_sol + 0.28, zd + 0.12, 'pedale')
        m.boite(I, (a + b) / 2 - 0.01, (a + b) / 2 + 0.01, y_sol + 0.22, y_sol + 0.44, zd + 0.12, zd + 0.15, 'metal_sombre')
    m.pente(I, X(cx + 0.26), X(cx + 0.34), y_sol + 0.02, y_sol + 0.04, zd - 0.12, y_sol + 0.20, y_sol + 0.22, zd + 0.10, 'tapis')
    # tapis de sol
    m.boite(I, X(cx - 0.18), X(cx + 0.34), y_sol + 0.005, y_sol + 0.02, cz - 0.18, zd + 0.02, 'tapis')
    if passager:
        m.boite(I, X(-cx - 0.34), X(-cx + 0.18), y_sol + 0.005, y_sol + 0.02, cz - 0.18, zd + 0.02, 'tapis')
    # volant : couronne, trois branches, moyeu ; colonne, cache, commodos
    m.tore('volant', cp, ax, rayon, 0.035, 14, 'caoutchouc')
    m.prisme('volant', cp, ax, 0.042, 0.05, 8, 'plastique', 'noir')
    e2 = (0, ax[2], -ax[1])
    for ang in (90, 210, 330):
        t = math.radians(ang)
        d = (math.cos(t), e2[1] * math.sin(t), e2[2] * math.sin(t))
        p = tuple(cp[i] + d[i] * rayon * 0.62 for i in range(3))
        m.prisme('volant', p, d, 0.012, rayon * 0.78, 4, 'plastique')
    col = tuple(cp[i] + ax[i] * 0.16 for i in range(3))
    m.prisme(I, col, ax, 0.035, 0.30, 8, 'plastique')
    m.boite(I, X(cx - 0.06), X(cx + 0.06), cy - 0.19, cy - 0.13, cz + 0.20, cz + 0.32, 'plastique')
    m.boite(I, X(cx + 0.07), X(cx + 0.16), cy - 0.16, cy - 0.145, cz + 0.22, cz + 0.24, 'noir')
    m.boite(I, X(cx - 0.16), X(cx - 0.07), cy - 0.16, cy - 0.145, cz + 0.22, cz + 0.24, 'noir')
    return zd, zf, yh


def contre_porte(m, s, xi, y0, yc, z0, z1, haut_parleur=True):
    """Garniture intérieure d'une porte côté s (xi = face intérieure de la tôle)."""
    X = lambda v: s * v
    m.boite(I, X(xi - 0.05), X(xi), y0, y0 + 0.26, z0 + 0.02, z1 - 0.02, 'portiere')
    m.boite(I, X(xi - 0.03), X(xi - 0.005), y0 + 0.26, yc - 0.02, z0 + 0.02, z1 - 0.02, 'tissu')
    m.boite(I, X(xi - 0.11), X(xi - 0.03), y0 + 0.28, y0 + 0.33, z0 + 0.06, z0 + 0.55 * (z1 - z0), 'plastique')
    m.boite(I, X(xi - 0.07), X(xi - 0.02), y0 + 0.40, y0 + 0.45, z1 - 0.20, z1 - 0.10, 'chrome')
    if haut_parleur:
        m.boite(I, X(xi - 0.06), X(xi - 0.045), y0 + 0.03, y0 + 0.21, z0 + 0.06, z0 + 0.24, 'haut_parleur')
    m.boite(I, X(xi - 0.07), X(xi - 0.05), y0 + 0.34, y0 + 0.37, z1 - 0.36, z1 - 0.30, 'plastique')
    m.boite(I, X(xi - 0.03), X(xi), yc - 0.02, yc + 0.04, z0 + 0.02, z1 - 0.02, 'plastique')


def plafond(m, xs, yt, zr, zf, retro_z=None):
    """Plafonnier, pare-soleil, rétroviseur intérieur sous un pavillon à yt."""
    m.boite(I, -0.08, 0.08, yt - 0.02, yt, (zr + zf) / 2 - 0.05, (zr + zf) / 2 + 0.05, 'plafonnier')
    for s in (1, -1):
        m.pente(I, s * 0.16, s * (xs - 0.26), yt - 0.016, yt - 0.004, zf + 0.01, yt - 0.016, yt - 0.004, zf - 0.09, {'*': 'ciel', 'yn': 'plastique_gris'})
    if retro_z is not None:
        m.boite(I, -0.012, 0.012, yt - 0.03, yt, retro_z, retro_z + 0.02, 'noir')   # rétro mesuré en jeu : plus grand, il cache la route
        m.boite(I, -0.09, 0.09, yt - 0.075, yt - 0.03, retro_z, retro_z + 0.02, {'*': 'noir', 'zn': 'retro'})
