#!/usr/bin/env python3
"""Les 3 images de lumière du rallye (projecteur de l'hélicoptère), écrites comme des caractères d'une police.

Un texte affiché dans le monde (text_display) est le seul moyen, sans mod, de montrer une image translucide à pleine
lumière, tournée vers chaque joueur : le faisceau, la tache au sol et l'éclat de la lampe sont donc 3 caractères de
la police atheria:rallye. Le jeu efface tout ce qui est à moins de 10 % d'opacité : les dégradés s'arrêtent là.
Usage : python3 lumieres.py (écrit dans kubejs/assets/atheria)
"""
import json, os
from PIL import Image

ICI = os.path.dirname(os.path.abspath(__file__))
A = os.path.join(ICI, '..', '..', 'kubejs', 'assets', 'atheria')
CHAUD = (255, 240, 205)


def faisceau(l=128, h=256):
    im = Image.new('RGBA', (l, h), CHAUD + (0,)); px = im.load()
    for y in range(h):
        v = (y + 0.5) / h                              # 0 = la lampe, 1 = le sol
        demi = 4 + (l / 2 - 5) * v                     # demi-largeur du cône
        for x in range(l):
            u = abs(x + 0.5 - l / 2) / demi
            if u >= 1: continue
            fort = 0.50 * (1 - v) ** 1.5 + 0.17        # vif sous la lampe, léger en bas
            coeur = 1 - 0.45 * u ** 2.4                # plus clair au milieu, bord net mais doux
            a = fort * coeur * (1 if v < 0.9 else 1 - (v - 0.9) * 4)
            px[x, y] = CHAUD + (max(0, min(255, round(255 * a))),)
    return im


def tache(c=128):
    im = Image.new('RGBA', (c, c), CHAUD + (0,)); px = im.load()
    for y in range(c):
        for x in range(c):
            r = (((x + 0.5 - c / 2) ** 2 + (y + 0.5 - c / 2) ** 2) ** 0.5) / (c / 2 - 1)
            if r >= 1: continue
            a = 0.46 * (1 - r ** 3) if r < 0.86 else 0.46 * (1 - 0.86 ** 3) * (1 - r) / 0.14 + 0.05
            px[x, y] = CHAUD + (round(255 * a),)
    return im


def eclat(c=64):
    im = Image.new('RGBA', (c, c), (255, 252, 240, 0)); px = im.load()
    for y in range(c):
        for x in range(c):
            dx, dy = (x + 0.5 - c / 2) / (c / 2), (y + 0.5 - c / 2) / (c / 2)
            r = (dx * dx + dy * dy) ** 0.5
            a = 1.0 if r < 0.16 else 0.75 * max(0, 1 - (r - 0.16) / 0.62) ** 2.2
            raie = max(0, 1 - abs(dy) * 26) * max(0, 1 - abs(dx)) * 0.7   # une raie horizontale, comme dans un objectif
            px[x, y] = (255, 252, 240, round(255 * min(1, max(a, raie))))
    return im


def main():
    os.makedirs(os.path.join(A, 'textures', 'font'), exist_ok=True); os.makedirs(os.path.join(A, 'font'), exist_ok=True)
    # hauteur et ligne de base en points de texte (1 point = 0,025 bloc). Le haut du faisceau est au point d'attache, il
    # pend de 5 blocs ; la tache (2 blocs) et l'éclat (1 bloc) sont centrés dessus.
    glyphes = [('faisceau', faisceau(), 200, -3, '\ue901'), ('tache', tache(), 80, 37, '\ue902'), ('eclat', eclat(), 40, 17, '\ue903')]
    fournisseurs = []
    for nom, im, haut, base, car in glyphes:
        im.save(os.path.join(A, 'textures', 'font', 'rallye_%s.png' % nom), optimize=True)
        fournisseurs.append({'type': 'bitmap', 'file': 'atheria:font/rallye_%s.png' % nom, 'height': haut, 'ascent': base, 'chars': [car]})
    with open(os.path.join(A, 'font', 'rallye.json'), 'w') as f:
        json.dump({'providers': fournisseurs}, f, indent=2, ensure_ascii=True); f.write('\n')
    print('3 images et la police atheria:rallye écrites')


if __name__ == '__main__':
    main()
