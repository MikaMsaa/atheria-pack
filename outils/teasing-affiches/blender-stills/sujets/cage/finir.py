# finir.py <rendu16.png> <sortie.png> [bas=0.22] : retouche legere facon film (brun/gris chaud, halo, grain, bas sombre pour le nom)
import sys, numpy as np
from PIL import Image, ImageFilter
src, dst = sys.argv[1], sys.argv[2]
BAS = float(sys.argv[3]) if len(sys.argv) > 3 else 0.30
im = Image.open(src); a = np.asarray(im).astype(np.float32)
a = a[..., :3] / (65535.0 if a.max() > 255 else 255.0)
H, W = a.shape[:2]
# halo des hautes lumieres (lanternes, yeux)
hl = np.clip((a - 0.55) / 0.45, 0, 1) ** 1.5
hi = Image.fromarray((hl * 255).astype(np.uint8))
gl = np.zeros_like(a)
for r, k in ((W / 160, 0.5), (W / 55, 0.35), (W / 20, 0.25)):
    gl += k * np.asarray(hi.filter(ImageFilter.GaussianBlur(r))).astype(np.float32) / 255
a = a + gl * np.array([1.0, 0.72, 0.45]) * 0.55
# couleur : desature un peu, tire vers brun/gris chaud
lum = a @ np.array([0.2126, 0.7152, 0.0722])
a = lum[..., None] + (a - lum[..., None]) * 0.6
a = a * np.array([1.04, 0.98, 0.88]) + np.array([0.012, 0.008, 0.004])
a = np.clip((a - 0.035) / 0.965, 0, None) ** 1.12
# courbe douce (contraste) en gardant les noirs denses
a = np.clip(a, 0, 1.4)
a = a / (1 + 0.15 * a)
a = np.clip(a, 0, 1); a = a * a * (3 - 2 * a) * 0.25 + a * 0.75
# vignette + bas sombre pour le nom
yy, xx = np.mgrid[0:H, 0:W]
r = np.sqrt(((xx - W * 0.55) / (W * 0.62)) ** 2 + ((yy - H * 0.42) / (H * 0.7)) ** 2)
a *= np.clip(1 - 0.4 * np.clip(r - 0.55, 0, 1) ** 1.4, 0, 1)[..., None]
t = np.clip((yy / H - (1 - BAS)) / BAS, 0, 1)
a *= (1 - 0.9 * t ** 0.9)[..., None]
# nettete (masque flou) puis grain
o = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))
o = o.filter(ImageFilter.UnsharpMask(radius=max(1, W // 960), percent=45, threshold=2))
a = np.asarray(o).astype(np.float32) / 255
rng = np.random.default_rng(3)
g = rng.normal(0, 1, (H, W)).astype(np.float32)
g = np.asarray(Image.fromarray(((g * 0.25 + 0.5).clip(0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6 * W / 1920))).astype(np.float32) / 255 - 0.5
a = a + g[..., None] * 0.07 * (0.35 + 0.65 * (1 - a))
Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)).save(dst)
print('fini', dst)
