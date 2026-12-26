# Peint l'atlas d'un véhicule (une image par variante de couleur). Tuiles 32 px, style pixel, usure post-apo.
import random, zlib
from PIL import Image, ImageDraw
from fab import T, ATLAS

TEINTES = {
    '_rouge': (150, 34, 30), '_bleu': (38, 64, 120), '_blanc': (214, 212, 202), '_vert': (52, 88, 58),
    '_jaune': (206, 162, 40), '_gris': (118, 120, 122), '_noir': (30, 31, 34), '_beige': (196, 176, 136),
    '_sable': (176, 156, 112), '_rouille': (122, 70, 40), '_brulee': (48, 44, 42),
}


def rnd(*k):
    return random.Random(zlib.crc32(repr(k).encode()))


def bruit(img, r, amp, x0=0, y0=0, w=T, h=T):
    px = img.load()
    for y in range(y0, y0 + h):
        for x in range(x0, x0 + w):
            c = px[x, y]
            d = int(r.uniform(-amp, amp))
            px[x, y] = tuple(max(0, min(255, v + d)) for v in c[:3]) + (c[3] if len(c) > 3 else 255,)


def melange(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def sombre(c, k):
    return tuple(max(0, min(255, int(v * k))) for v in c)


class Peintre:
    def __init__(self, var, base=None):
        self.var = var
        self.base = base or TEINTES[var]
        self.rouille = var == '_rouille'
        self.brule = var == '_brulee'

    def tache_usure(self, d, r, n, coul):
        for _ in range(n):
            x, y = r.randrange(T), r.randrange(T)
            s = r.choice((1, 1, 2, 2, 3))
            d.rectangle([x, y, x + s - 1, y + r.choice((1, 2))], fill=coul)

    def plat(self, coul, amp=5, seed='x', usure=0):
        im = Image.new('RGBA', (T, T), coul + (255,))
        r = rnd(seed, self.var)
        bruit(im, r, amp)
        if usure:
            d = ImageDraw.Draw(im)
            self.tache_usure(d, r, usure, sombre(coul, 0.8))
        return im

    def caisse(self, nom):
        """Peinture carrosserie (rouille et brûlé compris)."""
        r = rnd(nom, self.var)
        c = self.base
        if nom == 'carrosserie_bas': c = sombre(c, 0.82)
        if nom == 'joint': c = sombre(c, 0.38)
        im = Image.new('RGBA', (T, T), c + (255,))
        bruit(im, r, 4)
        d = ImageDraw.Draw(im)
        if self.rouille:
            for _ in range(40):
                x, y, s = r.randrange(T), r.randrange(T), r.randrange(1, 5)
                d.ellipse([x, y, x + s, y + s], fill=r.choice([(150, 78, 36), (98, 52, 30), (170, 96, 50), (80, 44, 28)]))
            bruit(im, r, 8)
        elif self.brule:
            for _ in range(50):
                x, y, s = r.randrange(T), r.randrange(T), r.randrange(1, 4)
                d.rectangle([x, y, x + s, y + s], fill=r.choice([(30, 28, 27), (70, 60, 52), (96, 62, 40), (20, 20, 20)]))
            bruit(im, r, 10)
        else:
            # peinture passée : éclats, poussière, quelques points de rouille
            self.tache_usure(d, r, 3, sombre(c, 0.93))
            for _ in range(2):
                x, y = r.randrange(T), r.randrange(T)
                d.point((x, y), fill=(118, 70, 40))
            if nom in ('carrosserie_bas',):
                for y in range(T // 2, T):
                    t = (y - T // 2) / (T // 2) * 0.45
                    for x in range(T):
                        p = im.getpixel((x, y))
                        im.putpixel((x, y), melange(p, (112, 98, 78), t * r.uniform(0.6, 1.0)) + (255,))
            if nom == 'carrosserie_dessus':
                for _ in range(22):
                    x, y = r.randrange(T), r.randrange(T)
                    im.putpixel((x, y), melange(im.getpixel((x, y)), (150, 138, 116), 0.25) + (255,))
        return im

    def tuile(self, nom):
        r = rnd(nom, self.var)
        if nom.startswith('carrosserie') or nom == 'joint':
            return self.caisse(nom)
        f = getattr(self, 't_' + nom, None)
        im = f(r) if f else self.plat((255, 0, 255))
        if self.brule and nom not in ('phare', 'feu_rouge', 'clignotant', 'recul', 'gyro_bleu', 'gyro_rouge', 'gyro_orange'):
            # tout l'habitacle a brûlé : on noircit
            px = im.load()
            for y in range(T):
                for x in range(T):
                    p = px[x, y]
                    g = sum(p[:3]) // 3
                    k = r.uniform(0.25, 0.45)
                    px[x, y] = (int(g * k + 18), int(g * k + 15), int(g * k + 13), 255)
        elif self.rouille and nom in ('tissu', 'moquette', 'ciel', 'portiere', 'tableau'):
            d = ImageDraw.Draw(im)
            self.tache_usure(d, r, 14, (96, 86, 70))
        return im

    # ---- tuiles neutres ----
    def t_noir(self, r): return self.plat((26, 26, 28), 3, 'noir')
    def t_plastique(self, r): return self.plat((48, 48, 50), 3, 'plastique')
    def t_plastique_gris(self, r): return self.plat((78, 78, 80), 3, 'plastique_gris')
    def t_caoutchouc(self, r): return self.plat((20, 20, 20), 2, 'caout')
    def t_metal(self, r): return self.plat((128, 130, 132), 6, 'metal', 8)
    def t_metal_sombre(self, r): return self.plat((70, 70, 72), 6, 'metal_s', 6)
    def t_rouille_brute(self, r): return self.plat((112, 62, 36), 14, 'rb', 20)

    def t_chrome(self, r):
        im = Image.new('RGBA', (T, T)); d = ImageDraw.Draw(im)
        for y in range(T):
            t = abs(y - 11) / 20
            d.line([(0, y), (T, y)], fill=melange((220, 222, 226), (110, 112, 118), t) + (255,))
        return im

    def t_phare(self, r):
        im = Image.new('RGBA', (T, T), (180, 186, 190, 255)); d = ImageDraw.Draw(im)
        d.rectangle([0, 0, T - 1, T - 1], outline=(90, 92, 96))
        for x in range(3, T - 3, 4): d.line([(x, 2), (x, T - 3)], fill=(205, 212, 216))
        for y in range(4, T - 3, 6): d.line([(2, y), (T - 3, y)], fill=(150, 156, 162))
        d.ellipse([9, 8, 22, 23], fill=(232, 236, 238))
        return im

    def _feu(self, coul, r, nom):
        im = Image.new('RGBA', (T, T), coul + (255,)); d = ImageDraw.Draw(im)
        d.rectangle([0, 0, T - 1, T - 1], outline=sombre(coul, 0.5))
        for x in range(2, T - 1, 4): d.line([(x, 1), (x, T - 2)], fill=sombre(coul, 0.78))
        for y in range(2, T - 1, 4): d.line([(1, y), (T - 2, y)], fill=sombre(coul, 0.86))
        bruit(im, r, 4)
        return im

    def t_feu_rouge(self, r): return self._feu((178, 24, 22), r, 'fr')
    def t_clignotant(self, r): return self._feu((222, 128, 28), r, 'cl')
    def t_recul(self, r): return self._feu((222, 222, 214), r, 're')
    def t_gyro_bleu(self, r): return self._feu((40, 80, 230), r, 'gb')
    def t_gyro_rouge(self, r): return self._feu((210, 30, 30), r, 'gr')
    def t_gyro_orange(self, r): return self._feu((236, 140, 20), r, 'go')

    def t_calandre(self, r):
        im = Image.new('RGBA', (T, T), (16, 16, 17, 255)); d = ImageDraw.Draw(im)
        for y in range(2, T, 5): d.rectangle([1, y, T - 2, y + 2], fill=(52, 52, 55))
        d.rectangle([0, 0, T - 1, 1], fill=(150, 152, 156))
        return im

    def t_grille_fine(self, r):
        im = Image.new('RGBA', (T, T), (20, 20, 22, 255)); d = ImageDraw.Draw(im)
        for y in range(0, T, 3):
            for x in range((y // 3) % 2 * 2, T, 4): d.rectangle([x, y, x + 1, y + 1], fill=(58, 58, 62))
        return im

    def t_plaque(self, r):
        im = Image.new('RGBA', (T, T), (226, 224, 214, 255)); d = ImageDraw.Draw(im)
        d.rectangle([0, 0, T - 1, T - 1], outline=(30, 30, 30))
        d.rectangle([1, 1, 5, T - 2], fill=(30, 60, 160))  # bande bleue, sans lettres
        bruit(im, r, 6)
        self.tache_usure(d, r, 8, (150, 140, 118))
        return im

    def t_tableau(self, r):
        im = self.plat((44, 42, 40), 3, 'tab')
        d = ImageDraw.Draw(im)
        for y in range(0, T, 8): d.line([(0, y), (T, y)], fill=(38, 36, 35))
        return im

    def t_tableau_haut(self, r): return self.plat((56, 54, 50), 3, 'tabh')

    def t_compteurs(self, r):
        im = Image.new('RGBA', (T, T), (12, 12, 13, 255)); d = ImageDraw.Draw(im)
        for cx in (8, 23):
            d.ellipse([cx - 7, 6, cx + 7, 20], fill=(24, 24, 26), outline=(170, 170, 160))
            for k in range(0, 9):
                import math
                a = math.radians(210 - k * 30)
                x, y = cx + 6 * math.cos(a), 13 - 6 * math.sin(a)
                d.point((round(x), round(y)), fill=(230, 230, 220))
            d.line([(cx, 13), (cx - 4, 10)], fill=(230, 60, 40))
        for i, c in enumerate([(40, 200, 60), (230, 170, 30), (220, 40, 40), (40, 120, 230)]):
            d.rectangle([5 + i * 6, 24, 7 + i * 6, 26], fill=sombre(c, 0.55))
        return im

    def t_bouches(self, r):
        im = Image.new('RGBA', (T, T), (34, 34, 36, 255)); d = ImageDraw.Draw(im)
        d.rectangle([0, 0, T - 1, T - 1], outline=(70, 70, 72))
        for y in range(3, T - 2, 4): d.rectangle([2, y, T - 3, y + 1], fill=(12, 12, 12))
        return im

    def t_radio(self, r):
        im = Image.new('RGBA', (T, T), (30, 30, 32, 255)); d = ImageDraw.Draw(im)
        d.rectangle([0, 0, T - 1, T - 1], outline=(90, 90, 92))
        d.rectangle([9, 6, 22, 12], fill=(16, 40, 20)); d.rectangle([10, 8, 16, 10], fill=(70, 160, 80))
        d.rectangle([4, 16, 27, 20], fill=(12, 12, 12))  # fente cassette
        for i in range(5): d.rectangle([4 + i * 5, 24, 7 + i * 5, 27], fill=(120, 120, 118))
        d.ellipse([2, 6, 7, 11], fill=(140, 140, 138)); d.ellipse([24, 6, 29, 11], fill=(140, 140, 138))
        return im

    def t_moquette(self, r):
        im = self.plat((50, 48, 46), 9, 'moq')
        d = ImageDraw.Draw(im); self.tache_usure(d, r, 10, (88, 78, 62))
        return im

    def t_tapis(self, r):
        im = Image.new('RGBA', (T, T), (24, 24, 24, 255)); d = ImageDraw.Draw(im)
        for x in range(2, T, 4): d.line([(x, 1), (x, T - 2)], fill=(40, 40, 40))
        d.rectangle([0, 0, T - 1, T - 1], outline=(14, 14, 14))
        return im

    def t_tissu(self, r):
        im = self.plat((88, 86, 84), 6, 'tissu'); d = ImageDraw.Draw(im)
        for x in range(0, T, 4): d.line([(x, 0), (x, T)], fill=(74, 72, 70))
        return im

    def t_portiere(self, r):
        im = self.plat((70, 68, 64), 3, 'port'); d = ImageDraw.Draw(im)
        d.line([(0, 20), (T, 20)], fill=(52, 50, 48)); d.line([(0, 21), (T, 21)], fill=(88, 86, 82))
        return im

    def t_ciel(self, r):
        im = self.plat((156, 150, 138), 4, 'ciel'); d = ImageDraw.Draw(im)
        for y in range(1, T, 4):
            for x in range((y // 4) % 2 * 2 + 1, T, 4): d.point((x, y), fill=(138, 132, 120))
        return im

    def t_haut_parleur(self, r):
        im = Image.new('RGBA', (T, T), (40, 40, 42, 255)); d = ImageDraw.Draw(im)
        d.ellipse([2, 2, T - 3, T - 3], fill=(22, 22, 24), outline=(70, 70, 72))
        for y in range(5, T - 4, 3):
            for x in range(5, T - 4, 3):
                if (x - 16) ** 2 + (y - 16) ** 2 < 120: d.point((x, y), fill=(60, 60, 62))
        return im

    def t_boite_gants(self, r):
        im = self.plat((50, 48, 46), 3, 'bg'); d = ImageDraw.Draw(im)
        d.rectangle([1, 1, T - 2, T - 2], outline=(30, 30, 30)); d.rectangle([13, 6, 18, 9], fill=(110, 110, 108))
        return im

    def t_retro(self, r):
        im = Image.new('RGBA', (T, T)); d = ImageDraw.Draw(im)
        for y in range(T): d.line([(0, y), (T, y)], fill=melange((170, 190, 205), (90, 104, 118), y / T) + (255,))
        return im

    def t_plafonnier(self, r):
        im = self.plat((214, 210, 196), 2, 'pl'); d = ImageDraw.Draw(im)
        d.rectangle([0, 0, T - 1, T - 1], outline=(120, 118, 110))
        return im

    def t_pedale(self, r):
        im = Image.new('RGBA', (T, T), (30, 30, 30, 255)); d = ImageDraw.Draw(im)
        for y in range(2, T, 4): d.rectangle([2, y, T - 3, y + 1], fill=(64, 64, 64))
        return im

    def t_ceinture(self, r): return self.plat((36, 36, 40), 3, 'ceint')

    def t_bois(self, r):
        im = self.plat((112, 82, 54), 6, 'bois'); d = ImageDraw.Draw(im)
        for x in range(0, T, 8): d.line([(x, 0), (x, T)], fill=(72, 52, 34))
        return im

    def t_bache(self, r):
        c = {'_vert': (82, 90, 60), '_sable': (148, 134, 98), '_gris': (98, 100, 94), '_bleu': (52, 74, 118)}.get(self.var, (96, 100, 72))
        im = self.plat(c, 5, 'bache'); d = ImageDraw.Draw(im)
        for x in range(3, T, 7):  # plis verticaux de la toile
            d.line([(x, 0), (x + r.choice((-1, 0, 1)), T)], fill=sombre(c, 0.84))
            d.line([(x + 1, 0), (x + 1, T)], fill=sombre(c, 1.08))
        if not self.brule: self.tache_usure(d, r, 8, sombre(c, 0.8))
        return im

    def t_croix(self, r):
        im = Image.new('RGBA', (T, T), (220, 220, 214, 255)); d = ImageDraw.Draw(im)
        d.rectangle([12, 4, 19, 27], fill=(200, 30, 30)); d.rectangle([4, 12, 27, 19], fill=(200, 30, 30))
        bruit(im, r, 4)
        return im

    def t_damier(self, r):
        im = Image.new('RGBA', (T, T)); d = ImageDraw.Draw(im)
        for i in range(4):
            for j in range(2):
                d.rectangle([i * 8, j * 16, i * 8 + 7, j * 16 + 15], fill=(220, 190, 20) if (i + j) % 2 else (200, 40, 30))
        bruit(im, r, 5)
        return im

    def t_bande_ambulance(self, r):
        im = Image.new('RGBA', (T, T), (30, 120, 60, 255))
        bruit(im, r, 4); return im

    def t_siege_bus(self, r):
        im = self.plat((44, 64, 104), 6, 'sb'); d = ImageDraw.Draw(im)
        for x in range(0, T, 6): d.line([(x, 0), (x, T)], fill=(36, 52, 86))
        return im

    def t_lino(self, r):
        im = self.plat((78, 80, 76), 4, 'lino'); d = ImageDraw.Draw(im)
        for y in range(0, T, 3):
            for x in range((y // 3) % 2, T, 3): d.point((x, y), fill=(66, 68, 64))
        return im

    def t_barre(self, r): return self.t_chrome(r)

    def t_tole_int(self, r): return self.plat((150, 150, 146), 4, 'ti', 6)

    # ---------- deux-roues ----------
    def t_selle(self, r):
        im = self.plat((40, 38, 38), 4, 'selle'); d = ImageDraw.Draw(im)
        for y in range(3, T, 7): d.line([(0, y), (T, y)], fill=(28, 27, 27))
        d.line([(3, 0), (3, T)], fill=(86, 80, 72)); d.line([(T - 4, 0), (T - 4, T)], fill=(86, 80, 72))
        return im

    def t_pneu(self, r):
        im = self.plat((34, 33, 32), 4, 'pneu'); d = ImageDraw.Draw(im)
        for y in range(0, T, 4): d.line([(0, y), (T, y)], fill=(22, 22, 22))
        for _ in range(26): d.point((r.randrange(T), r.randrange(T)), fill=(92, 76, 56))
        return im

    def t_chaine(self, r):
        im = self.plat((66, 62, 58), 5, 'chaine'); d = ImageDraw.Draw(im)
        for x in range(0, T, 4): d.rectangle([x, 8, x + 1, T - 9], fill=(28, 27, 26))
        return im

    def t_ressort(self, r):
        im = self.plat((30, 30, 32), 3, 'ressort'); d = ImageDraw.Draw(im)
        for y in range(0, T, 6): d.rectangle([0, y, T, y + 2], fill=(168, 60, 40))
        return im

    def t_alu(self, r):
        im = self.plat((146, 146, 142), 6, 'alu', 8); d = ImageDraw.Draw(im)
        for _ in range(4): d.point((r.randrange(T), r.randrange(T)), fill=(92, 84, 74))
        return im

    def t_ailettes(self, r):
        im = self.plat((112, 112, 110), 4, 'ail'); d = ImageDraw.Draw(im)
        for y in range(1, T, 4): d.rectangle([0, y, T, y + 1], fill=(40, 40, 40))
        return im

    def t_medical(self, r):
        im = self.plat((200, 202, 198), 3, 'med'); d = ImageDraw.Draw(im)
        d.rectangle([0, 0, T - 1, T - 1], outline=(150, 150, 146))
        for x in range(0, T, 8): d.line([(x, 0), (x, T)], fill=(170, 172, 168))
        return im


def peindre(atlas, var, chemin, base=None):
    p = Peintre(var, base)
    im = Image.new('RGBA', (ATLAS, ATLAS), (0, 0, 0, 0))
    for nom, (cx, cy) in atlas.pos.items():
        if nom.startswith('@'): continue
        im.paste(p.tuile(nom), (cx * T, cy * T))
    im.save(chemin, optimize=True)
