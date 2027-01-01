# peint le skin neutre (survivant invente, 64x64 classique) et les textures des calques (yeux, bouche)
import numpy as np, os, sys
from PIL import Image
D = os.path.dirname(os.path.abspath(__file__))
rng = np.random.default_rng(7)
S = np.zeros((64, 64, 4), np.uint8)

def rect(x0, y0, x1, y1, col, var=10, a=255):
    h, w = y1 - y0, x1 - x0
    c = np.array(col, float)[None, None, :] + rng.normal(0, var, (h, w, 1)) + rng.normal(0, var * 0.35, (h, w, 3))
    S[y0:y1, x0:x1, :3] = np.clip(c, 0, 255); S[y0:y1, x0:x1, 3] = a

def px(x, y, col): S[y, x, :3] = col; S[y, x, 3] = 255

PEAU = (176, 128, 98); CHEV = (58, 40, 28); VESTE = (84, 88, 58); PANT = (62, 58, 52); T = (70, 64, 58)
# ---- tete (base) : dessus cheveux, cotes peau + cheveux en haut
rect(8, 0, 16, 8, CHEV, 9)          # dessus
rect(16, 0, 24, 8, PEAU, 6)         # dessous
for x0 in (0, 8, 16, 24):           # 4 cotes
    rect(x0, 8, x0 + 8, 16, PEAU, 7)
    rect(x0, 8, x0 + 8, 10, CHEV, 9)
rect(24, 8, 32, 14, CHEV, 9)        # arriere presque tout cheveux
rect(0, 8, 2, 13, CHEV, 8); rect(30, 8, 32, 13, CHEV, 8)
rect(22, 8, 24, 12, CHEV, 8); rect(16, 8, 18, 12, CHEV, 8)
# visage (front 8..16, 8..16) : meche, sourcils releves, yeux grands ouverts, bouche ouverte, barbe de 3 jours
px(9, 10, CHEV); px(14, 10, CHEV)
for x, y in [(9, 11), (10, 10), (13, 10), (14, 11)]: px(x, y, (52, 36, 26))     # sourcils inquiets
for x in (9, 10, 13, 14): px(x, 12, (236, 232, 222))                             # blancs
px(10, 12, (30, 26, 24)); px(13, 12, (30, 26, 24))                               # pupilles vers le centre
for x in (9, 10, 13, 14): px(x, 13, (150, 104, 80))                              # cernes
px(11, 13, (160, 112, 86)); px(12, 13, (160, 112, 86))                           # nez
for x in (10, 11, 12, 13): px(x, 14, (60, 24, 22))                               # bouche ouverte
px(11, 15, (40, 14, 14)); px(12, 15, (40, 14, 14)); px(10, 15, (120, 84, 66)); px(13, 15, (120, 84, 66))
for x in (9, 14): px(x, 15, (128, 92, 72))
# ---- chapeau (couche ext) : meches qui depassent en haut et sur les cotes, rien sur le visage
rect(40, 0, 48, 8, CHEV, 10)
S[0:8, 40:48, 3] = np.where(rng.random((8, 8)) < 0.75, 255, 0)
for x0 in (32, 40, 48, 56):
    rect(x0, 8, x0 + 8, 10, CHEV, 10)
    S[9, x0:x0 + 8, 3] = np.where(rng.random(8) < 0.5, 255, 0)
S[8:10, 41:47, 3] = 0; S[8, 41:44, 3] = 255; S[8, 45, 3] = 255               # frange irreguliere
rect(56, 10, 64, 13, CHEV, 10); S[12, 56:64, 3] = np.where(rng.random(8) < 0.5, 255, 0)
# ---- corps : t-shirt sombre (base), veste usee ouverte + col + sangle de sac (ext)
rect(20, 16, 28, 20, T); rect(28, 16, 36, 20, T)
rect(16, 20, 40, 32, T, 8)
rect(16, 32, 40, 48, (0, 0, 0), 0, 0)
rect(20, 32, 28, 36, VESTE, 8); rect(28, 32, 36, 36, VESTE, 8)
rect(16, 36, 20, 48, VESTE, 9); rect(28, 36, 40, 48, VESTE, 9)                 # cotes + dos
rect(20, 36, 23, 48, VESTE, 9); rect(25, 36, 28, 48, VESTE, 9)                 # pans avant, t-shirt visible au milieu
for y in range(36, 48):
    S[y, 23:25, 3] = 0
rect(20, 36, 28, 37, (68, 70, 46), 5)                                          # col
px(22, 37, (58, 60, 40)); px(25, 37, (58, 60, 40))
for y in range(37, 46): px(21 + (y - 37) // 4, y, (64, 46, 32))               # sangle
for y in range(39, 48, 3): px(26, y, (40, 40, 30))                             # boutons
# salissures
m = rng.random((64, 64)) < 0.08
S[..., :3] = np.where(m[..., None] & (S[..., 3:] > 0), (S[..., :3] * 0.8).astype(np.uint8), S[..., :3])
# ---- bras : peau base, manches de veste (ext) sur tout le bras sauf la main
rect(40, 16, 56, 32, PEAU, 7); rect(32, 48, 48, 64, PEAU, 7)
rect(40, 32, 56, 46, VESTE, 9); rect(44, 32, 52, 36, VESTE, 9)
rect(48, 48, 64, 62, VESTE, 9)
rect(40, 46, 56, 48, (0, 0, 0), 0, 0); rect(48, 62, 64, 64, (0, 0, 0), 0, 0)
rect(44, 32, 48, 36, VESTE, 9); rect(52, 48, 56, 52, VESTE, 9)
# ---- jambes
rect(0, 16, 16, 32, PANT, 7); rect(16, 48, 32, 64, PANT, 7)
rect(4, 16, 8, 20, (40, 34, 30)); rect(20, 48, 24, 52, (40, 34, 30))
Image.fromarray(S, 'RGBA').save(os.path.join(D, 'skin_neutre.png'))

# ---- calque yeux (12x12) : globe rond, iris ambre, pupille
E = np.zeros((12, 12, 4), np.uint8)
yy, xx = np.mgrid[0:12, 0:12]; rr = np.hypot(xx - 5.5, yy - 5.5)
E[rr < 6.2] = (188, 180, 166, 255); E[(rr < 6.2) & (rr > 5.1)] = (138, 122, 108, 255)
E[rr < 3.0] = (74, 40, 14, 255); E[rr < 2.3] = (128, 74, 22, 255); E[rr < 1.5] = (2, 2, 2, 255)
E[3, 4] = E[3, 3] = E[4, 3] = (255, 255, 255, 255)
Image.fromarray(E, 'RGBA').save(os.path.join(D, 'calque_oeil.png'))
# ---- calque bouche (12x5) : grande ouverte, coins tombants, levre pale
K = (22, 7, 7, 255); R = (74, 24, 22, 255); L = (150, 88, 76, 255); _ = (0, 0, 0, 0)
B = [[_, _, _, L, L, L, L, L, L, _, _, _],
     [_, L, L, K, K, K, K, K, K, L, L, _],
     [L, K, K, K, K, K, K, K, K, K, K, L],
     [L, K, K, R, R, R, R, R, R, K, K, L],
     [L, L, _, L, L, L, L, L, L, _, L, L]]
Image.fromarray(np.array(B, np.uint8), 'RGBA').save(os.path.join(D, 'calque_bouche.png'))
print('ok')
