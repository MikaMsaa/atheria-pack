# 30/11 vertical 9:16 copy of assets/titre/carton_titre.py (logo 84 % of the width, date scale 4, ash counts x3 for the taller frame)
# Title card C50 (Mika 29/11 13:43, track 7): Mika's logo cut in on the last hit, over falling ash, the date under it
# in the Minecraft 1.21.1 font, then black. Ash = the game's own ash particle (minecraft:ash uses textures/particle/generic_0,
# a single texel -> a small square drawn with nearest neighbour), light grey like white_ash, three depth layers.
# python carton_titre.py <out_dir> [W H] [n_frames]   -> out_dir/f_0000.png ... + carton.mp4 (24 fps)
# Timing (frames from the start of C50 = 191.00 s on the music): 0 logo cut in on the hit, 36-60 date fades in (24 f),
# 168-192 everything fades out (24 f), then black. Only fades of 6 or 24 frames (track 3).
import os, sys, subprocess
import numpy as np
from PIL import Image
sys.path.insert(0, r'C:/Users/El-Afdal/Desktop/Atheria Zombie Edition/trailer/assets/titre')
import police_mc as PM

ICI = r'C:/Users/El-Afdal/Desktop/Atheria Zombie Edition/trailer/assets/titre'
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ICI, 'carton')
W = int(sys.argv[2]) if len(sys.argv) > 2 else 1280
H = int(sys.argv[3]) if len(sys.argv) > 3 else 536
N = int(sys.argv[4]) if len(sys.argv) > 4 else 225
FF = os.path.join(ICI, '..', '..', '..', 'outils', 'ffmpeg', 'bin', 'ffmpeg.exe')
DATE = '26 DÉCEMBRE · 21H (HEURE DE PARIS)'          # 09/12 Mika 22:22Z : sortie reportée d'une semaine
LOGO_A, LOGO_B, DATE_A, DATE_B, FIN_A, FIN_B = 0, 12, 12, 22, 86.4, 96

os.makedirs(OUT, exist_ok=True)
logo = Image.open(os.path.join(ICI, 'logo_atheria_ze.png')).convert('RGBA')
lw = int(W * 0.84); lh = int(round(logo.height * lw / logo.width))
logo = np.asarray(logo.resize((lw, lh), Image.LANCZOS)).astype(np.float32) / 255
G = PM.charger()
u = 4          # date about 36-43 % of the width, integer scale (nearest)
date = np.asarray(PM.rendre(DATE, G, u)).astype(np.float32) / 255
ly = int(H * 0.42 - lh / 2); lx = (W - lw) // 2
dy = ly + lh + int(H * 0.05); dx = (W - date.shape[1]) // 2

rng = np.random.default_rng(1912)
COUCHES = []            # (count, size px, speed px/f, grey, alpha, in front of the logo)
for n, taille, v, gris, a, devant in ((330, max(1, W // 640), 0.45, 0.30, 0.6, False),    # far: small, dark, slow
                                       (165, max(2, W // 400), 0.8, 0.45, 0.8, False),
                                       (30, max(4, W // 180), 1.6, 0.55, 0.9, True)):     # near: big flakes over the logo
    COUCHES.append(dict(x=rng.uniform(0, W, n), y=rng.uniform(-H * 0.1, H, n), s=taille, v=v * H / 536 * rng.uniform(0.7, 1.3, n),
                        ph=rng.uniform(0, 2 * np.pi, n), w=rng.uniform(0.02, 0.06, n), amp=rng.uniform(0.3, 1.2, n) * W / 1280,
                        g=gris * rng.uniform(0.7, 1.2, n), a=a, devant=devant))


def cendres(img, f, devant):
    for c in COUCHES:
        if c['devant'] != devant:
            continue
        y = (c['y'] + c['v'] * f) % (H * 1.1) - H * 0.05
        x = (c['x'] + c['amp'] * np.sin(c['ph'] + c['w'] * f) * 6 + 0.25 * f) % W
        s = c['s']
        for xi, yi, g in zip(x.astype(int), y.astype(int), c['g']):
            if 0 <= yi < H:
                img[yi:yi + s, xi:xi + s] = img[yi:yi + s, xi:xi + s] * (1 - c['a']) + min(g, 1.0) * c['a']


def poser(img, el, x0, y0, k):
    h, w = el.shape[:2]; a = el[..., 3:4] * k
    img[y0:y0 + h, x0:x0 + w] = img[y0:y0 + h, x0:x0 + w] * (1 - a) + el[..., :3] * a


def env(f, a, b, montee=True):
    t = min(1.0, max(0.0, (f - a) / (b - a)))
    return t if montee else 1 - t


for q in range(N):
    f = q * 24 / 60
    img = np.zeros((H, W, 3), np.float32)
    k = env(f, LOGO_A, LOGO_B) if f < LOGO_B else (1.0 if f < FIN_A else env(f, FIN_A, FIN_B, False))          # Mika 17:51: the logo fades in
    if f < FIN_B:
        cendres(img, f, False)
        poser(img, logo, lx, ly, k)
        if f >= DATE_A:
            poser(img, date, dx, dy, min(env(f, DATE_A, DATE_B), k))
        cendres(img, f, True)
        if f >= FIN_A:   # the ash fades with the logo
            img *= env(f, FIN_A, FIN_B, False)
    Image.fromarray((np.clip(img, 0, 1) * 255 + 0.5).astype(np.uint8)).save(os.path.join(OUT, 'f_%04d.png' % q))
subprocess.run([FF, '-v', 'error', '-y', '-framerate', '60', '-i', os.path.join(OUT, 'f_%04d.png'), '-c:v', 'libx264', '-crf', '14',
                '-pix_fmt', 'yuv420p', os.path.join(OUT, 'carton.mp4')], check=True)
print('carton', W, H, N, 'logo', lw, lh, 'date', date.shape[1], date.shape[0], 'echelle', u)
